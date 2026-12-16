/**
 * /narkh/ — live prices of precious metals.
 * The server sends the first prices with the page; after that they are asked
 * again every minute while the page is open and visible.
 */
import { initI18n, onLangChange, t } from "./modules/i18n.js";
import { initUI, reducedMotion } from "./modules/ui.js";

window.__saidgoldReady = true;

const OUNCE = 31.1034768;
const SYMBOLS = ["XAU", "XAG", "XPT", "XPD"];
const REFRESH = 60 * 1000;
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const page = JSON.parse($("#price-data").textContent);
const state = { now: page.now, days: [], metal: "XAU", unit: "som", period: 30 };
try { if (localStorage.getItem("saidgold-price-unit") === "usd") state.unit = "usd"; } catch { /* private mode */ }

/* ---------- Numbers ---------- */
const number = (value, digits) => new Intl.NumberFormat("ru-RU", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
const money = (value) => (state.unit === "som"
  ? `${number(value, value >= 100 ? 0 : 2)} ${t("unit.som")}`
  : `$${number(value, 2)}`);
/** Dollars per ounce -> the unit the visitor chose. */
const convert = (usd, dollar) => (state.unit === "som" ? (usd / OUNCE) * dollar : usd);
const dateText = (iso, withYear = false) => {
  const [y, m, d] = iso.split("-");
  return withYear ? `${d}.${m}.${y}` : `${d}.${m}`;
};

function current(symbol) {
  const { metals, dollar, dollar_before: dollarBefore } = state.now;
  const row = metals[symbol];
  if (!row || (state.unit === "som" && !dollar)) return null;
  const value = convert(row.usd, dollar);
  const before = row.before ? convert(row.before, dollarBefore || dollar) : null;
  return { value, change: before ? value - before : null, percent: before ? ((value - before) / before) * 100 : null };
}

/** Direction is never shown by colour alone: there is an arrow and a sign too. */
function fillChange(node, change, percent, withAmount = false) {
  node.className = "change";
  if (percent == null) { node.textContent = ""; return; }
  const flat = Math.abs(percent) < 0.005;
  const up = change > 0;
  node.classList.add(flat ? "flat" : up ? "up" : "down");
  const sign = flat ? "" : up ? "+" : "−";
  const amount = withAmount && !flat ? `${sign}${money(Math.abs(change))} · ` : "";
  node.textContent = `${flat ? "•" : up ? "▲" : "▼"} ${amount}${sign}${number(Math.abs(percent), 2)}%`;
}

/* ---------- Data for the chart ---------- */
function series(symbol, days) {
  const index = SYMBOLS.indexOf(symbol) + 1;
  const from = new Date(Date.now() - (days + 1) * 864e5).toISOString().slice(0, 10);
  const points = state.days.filter((row) => row[0] >= from)
    .map((row) => ({ time: Date.parse(row[0]), day: row[0], value: convert(row[index], row[5]) }));
  const now = current(symbol);
  if (now && now.percent != null) points.push({ time: Date.now(), day: null, value: now.value });
  return points;
}

/* ---------- List of metals ---------- */
const SVG = "http://www.w3.org/2000/svg";
function svgNode(name, attributes, parent) {
  const node = document.createElementNS(SVG, name);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
  parent?.append(node);
  return node;
}
const pathOf = (points) => points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

function renderSpark(box, points) {
  box.replaceChildren();
  if (points.length < 3) return;
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const t0 = points[0].time;
  const width = points[points.length - 1].time - t0 || 1;
  const svg = svgNode("svg", { viewBox: "0 0 90 30", "aria-hidden": "true" }, box);
  svgNode("path", { class: "spark", d: pathOf(points.map((p) => [2 + ((p.time - t0) / width) * 86, 27 - ((p.value - min) / span) * 24])) }, svg);
}

function renderList() {
  $$("[data-metal]").forEach((button) => {
    const symbol = button.dataset.metal;
    const now = current(symbol);
    button.setAttribute("aria-pressed", String(symbol === state.metal));
    $(".metal-name", button).textContent = t(`metal.${symbol}`);
    const price = $(".metal-price", button);
    const text = now ? money(now.value) : "—";
    const isUpdate = price.dataset.unit === state.unit && price.textContent !== "—" && price.textContent !== text;
    price.textContent = text;
    price.dataset.unit = state.unit;
    if (isUpdate) { price.classList.remove("pop"); void price.offsetWidth; price.classList.add("pop"); }
    fillChange($(".change", button), now?.change, now?.percent);
    renderSpark($(".metal-spark", button), series(symbol, 30));
  });
}

/* ---------- Big chart ---------- */
const chart = $("#chart");
const tooltip = $("#chartTip");
let plot = null;

function niceTicks(min, max, count = 4) {
  const raw = (max - min) / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= raw * 0.999);
  const ticks = [];
  for (let value = Math.ceil(min / step) * step; value <= max + step / 1e6; value += step) ticks.push(value);
  const digits = [0, 1, 2].find((d) => Math.abs(Number(step.toFixed(d)) - step) < step / 1e6) ?? 2;
  return { ticks, digits };
}

function renderChart(animate = true) {
  const points = series(state.metal, state.period);
  chart.replaceChildren();
  tooltip.hidden = true;
  plot = null;
  const enough = points.length > 2;
  $("#chartEmpty").hidden = enough;
  $("#chartRange").hidden = !enough;
  if (!enough) return;

  const width = chart.clientWidth;
  const height = chart.clientHeight;
  const values = points.map((p) => p.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const pad = (high - low) * 0.08 || high * 0.01;
  const { ticks, digits } = niceTicks(low - pad, high + pad);
  const labels = ticks.map((value) => number(value, digits));
  const labelWidth = 16 + Math.max(...labels.map((label) => label.length)) * 7;
  const area = { left: 6, right: width - labelWidth, top: 10, bottom: height - 28 };
  const t0 = points[0].time;
  const spanTime = points[points.length - 1].time - t0;
  const x = (time) => area.left + ((time - t0) / spanTime) * (area.right - area.left);
  const y = (value) => area.bottom - ((value - (low - pad)) / (high - low + 2 * pad)) * (area.bottom - area.top);

  const svg = svgNode("svg", { viewBox: `0 0 ${width} ${height}`, "aria-hidden": "true" }, chart);
  ticks.forEach((value, i) => {
    svgNode("line", { class: "grid", x1: area.left, x2: area.right, y1: y(value), y2: y(value) }, svg);
    svgNode("text", { class: "axis", x: area.right + 10, y: y(value) + 4 }, svg).textContent = labels[i];
  });
  [["start", 0], ["middle", 0.5], ["end", 1]].forEach(([anchor, share]) => {
    const label = svgNode("text", { class: "axis", x: area.left + (area.right - area.left) * share, y: height - 6, "text-anchor": anchor }, svg);
    const day = new Date(t0 + spanTime * share).toISOString().slice(0, 10);
    label.textContent = share === 1 ? t("price.now") : dateText(day, state.period > 100);
  });
  const line = points.map((p) => [x(p.time), y(p.value)]);
  svgNode("path", { class: "area", d: `${pathOf(line)}L${area.right} ${area.bottom}L${area.left} ${area.bottom}Z` }, svg);
  const path = svgNode("path", { class: "line", d: pathOf(line) }, svg);
  const cross = svgNode("line", { class: "cross", y1: area.top, y2: area.bottom, visibility: "hidden" }, svg);
  const [endX, endY] = line[line.length - 1];
  const dot = svgNode("circle", { class: "dot", r: 5, cx: endX, cy: endY }, svg);
  if (animate && !reducedMotion) {
    const length = path.getTotalLength();
    path.animate([{ strokeDasharray: length, strokeDashoffset: length }, { strokeDasharray: length, strokeDashoffset: 0 }], { duration: 700, easing: "ease-out" });
  }
  plot = { points, line, cross, dot, width, index: points.length - 1 };

  $("#rangeLow").textContent = money(low);
  $("#rangeHigh").textContent = money(high);
  chart.setAttribute("aria-label", t("price.chartAria", {
    name: t(`metal.${state.metal}`), low: money(low), high: money(high), now: money(values[values.length - 1]) }));
}

function showPoint(index) {
  if (!plot) return;
  plot.index = Math.max(0, Math.min(plot.points.length - 1, index));
  const [px, py] = plot.line[plot.index];
  const point = plot.points[plot.index];
  plot.cross.setAttribute("x1", px);
  plot.cross.setAttribute("x2", px);
  plot.cross.setAttribute("visibility", "visible");
  plot.dot.setAttribute("cx", px);
  plot.dot.setAttribute("cy", py);
  $("strong", tooltip).textContent = money(point.value);
  $("span", tooltip).textContent = point.day ? dateText(point.day, true) : t("price.now");
  tooltip.hidden = false;
  const half = tooltip.offsetWidth / 2;
  tooltip.style.left = `${Math.max(half, Math.min(plot.width - half, px))}px`;
}
function hidePoint() {
  if (!plot) return;
  plot.index = plot.points.length - 1;
  const [px, py] = plot.line[plot.index];
  plot.cross.setAttribute("visibility", "hidden");
  plot.dot.setAttribute("cx", px);
  plot.dot.setAttribute("cy", py);
  tooltip.hidden = true;
}
function showNearest(event) {
  if (!plot) return;
  const px = event.clientX - chart.getBoundingClientRect().left;
  let best = 0;
  plot.line.forEach(([lx], i) => { if (Math.abs(lx - px) < Math.abs(plot.line[best][0] - px)) best = i; });
  showPoint(best);
}
["pointermove", "pointerdown"].forEach((name) => chart.addEventListener(name, showNearest));
["pointerleave", "pointercancel", "blur"].forEach((name) => chart.addEventListener(name, hidePoint));
chart.addEventListener("keydown", (event) => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!step || !plot) return;
  event.preventDefault();
  showPoint(plot.index + step);
});

/* ---------- The rest of the page ---------- */
function renderMain() {
  const now = current(state.metal);
  $("#mainName").textContent = t(`metal.${state.metal}`);
  $("#mainPrice").textContent = now ? money(now.value) : "—";
  $("#mainUnit").textContent = t(state.unit === "som" ? "price.perGram" : "price.perOunce");
  fillChange($("#mainChange"), now?.change, now?.percent, true);
  $("#sinceYesterday").hidden = now?.percent == null;
}

function renderDays() {
  const rows = series(state.metal, 9).filter((point) => point.day).slice(-7).reverse();
  $("#daysBox").hidden = rows.length === 0;
  $("#daysMetal").textContent = t(`metal.${state.metal}`);
  $("#days").replaceChildren(...rows.map((point) => {
    const row = document.createElement("tr");
    const day = document.createElement("th");
    const value = document.createElement("td");
    day.scope = "row";
    day.textContent = dateText(point.day, true);
    value.textContent = money(point.value);
    row.append(day, value);
    return row;
  }));
}

function renderPurities() {
  const { metals, dollar } = state.now;
  const isLive = page.shop.auto && metals.XAU && dollar;
  const gram = isLive ? (metals.XAU.usd / OUNCE) * dollar * (1 + page.shop.markup / 100) : null;
  $$("[data-purity]").forEach((node) => {
    const { purity } = node.dataset;
    const value = gram ? (gram * Number(purity)) / 1000 : page.shop.rates[purity];
    $("b", node).textContent = value ? `${number(Math.round(value), 0)} ${t("unit.som")}` : "—";
    node.hidden = !value && !page.shop.auto;
  });
}

function renderCurrencies() {
  const rates = state.now.currencies;
  $("#currencies").hidden = Object.keys(rates).length === 0;
  $$("[data-currency]").forEach((node) => {
    const [value, before] = rates[node.dataset.currency] || [];
    node.hidden = !value;
    if (!value) return;
    $("b", node).textContent = `${number(value, value < 1 ? 4 : 2)} ${t("unit.som")}`;
    fillChange($(".change", node), before ? value - before : null, before ? ((value - before) / before) * 100 : null);
  });
}

function renderUpdated() {
  const { updated } = state.now;
  const date = updated ? new Date(updated) : null;
  const old = !date || Date.now() - date > 20 * 60 * 1000;
  $("#live").classList.toggle("is-old", old);
  if (!date) { $("#updated").textContent = t("price.waiting"); return; }
  const format = { hour: "2-digit", minute: "2-digit", ...(old ? { day: "2-digit", month: "2-digit" } : {}) };
  $("#updated").textContent = t(old ? "price.updated" : "price.live", { time: new Intl.DateTimeFormat("ru-RU", format).format(date) });
}

function renderAll(chartMode = "animate") {
  renderUpdated();
  renderList();
  renderMain();
  renderPurities();
  renderCurrencies();
  renderDays();
  if (chartMode !== "keep") renderChart(chartMode === "animate");
}

/* ---------- Choices ---------- */
const markPressed = (selector, isActive) => $$(selector).forEach((button) => button.setAttribute("aria-pressed", String(isActive(button))));

$$("[data-metal]").forEach((button) => button.addEventListener("click", () => {
  state.metal = button.dataset.metal;
  renderAll();
  // On phones the chart is above the list: show it.
  const card = $("#chartCard");
  const { top } = card.getBoundingClientRect();
  if (top < 0) card.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
}));
$$("button[data-unit]").forEach((button) => button.addEventListener("click", () => {
  state.unit = button.dataset.unit;
  try { localStorage.setItem("saidgold-price-unit", state.unit); } catch { /* private mode */ }
  markPressed("button[data-unit]", (b) => b === button);
  renderAll();
}));
$$("[data-period]").forEach((button) => button.addEventListener("click", () => {
  state.period = Number(button.dataset.period);
  markPressed("[data-period]", (b) => b === button);
  renderChart();
}));

/* ---------- Loading ---------- */
async function getJson(url) {
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}
async function loadHistory() {
  try {
    const { days } = await getJson(page.historyUrl);
    if (days.length > state.days.length) { state.days = days; renderAll(); }
  } catch { /* the prices still work without the chart */ }
}
async function refresh() {
  if (document.hidden) return;
  try {
    state.now = await getJson(page.nowUrl);
    renderAll(tooltip.hidden ? "still" : "keep");
  } catch { renderUpdated(); }
  // Just after a server restart the history is still being collected.
  if (state.days.length < 60) loadHistory();
}

initUI();
initI18n();
markPressed("button[data-unit]", (b) => b.dataset.unit === state.unit);
renderAll("still");
onLangChange(() => renderAll("still"));
loadHistory();
if (!state.now.updated) setTimeout(refresh, 6000);
setInterval(refresh, REFRESH);
document.addEventListener("visibilitychange", refresh);

let chartWidth = chart.clientWidth;
new ResizeObserver(() => {
  if (Math.abs(chart.clientWidth - chartWidth) < 2) return;
  chartWidth = chart.clientWidth;
  renderChart(false);
}).observe(chart);
