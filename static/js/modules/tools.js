/**
 * Innovation block: gold price calculator and ring-size finder.
 */
import { onLangChange, t } from "./i18n.js";

const fmt = (value, digits = 0) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: digits }).format(value);

function initGoldCalculator(rates) {
  const form = document.getElementById("goldCalc");
  if (!form) return;
  const { purity, weight, rate } = form.elements;
  const total = document.getElementById("calcTotal");
  const pure = document.getElementById("calcPure");
  const hint = document.getElementById("rateHint");
  let rateTouched = false;

  function syncRate() {
    const shopRate = rates[purity.value];
    if (shopRate != null && !rateTouched) rate.value = String(shopRate);
    hint.textContent = shopRate != null ? `${t("calc.rateFrom", { p: purity.value })}: ${fmt(shopRate)} ${t("unit.som")}` : t("calc.rateNone");
  }

  function calculate() {
    const grams = Math.max(Number(weight.value) || 0, 0);
    const perGram = Math.max(Number(rate.value) || 0, 0);
    const fineness = Number(purity.value) / 1000;
    pure.textContent = grams ? t("calc.pure", { g: fmt(grams * fineness, 2) }) : "";
    total.textContent = grams && perGram ? `${fmt(grams * perGram)} ${t("unit.som")}` : "—";
  }

  purity.addEventListener("change", () => { rateTouched = false; syncRate(); calculate(); });
  rate.addEventListener("input", () => { rateTouched = true; calculate(); });
  weight.addEventListener("input", calculate);
  form.addEventListener("submit", (event) => event.preventDefault());
  onLangChange(() => { syncRate(); calculate(); });
  syncRate();
  calculate();
}

function initRingSize() {
  const box = document.getElementById("ringSize");
  if (!box) return;
  const input = document.getElementById("ringInput");
  const label = document.getElementById("ringLabel");
  const circle = document.getElementById("ringCircle");
  const result = document.getElementById("ringResult");
  const intl = document.getElementById("ringIntl");
  const tabs = box.querySelectorAll("[data-mode]");
  const modes = {
    diameter: { min: 14, max: 24, step: 0.1, value: 17 },
    circumference: { min: 44, max: 75, step: 0.5, value: 53.5 },
  };
  let mode = "diameter";

  function update() {
    const raw = Number(input.value);
    const diameter = mode === "diameter" ? raw : raw / Math.PI;
    // CIS size = inner diameter in mm, in half sizes.
    const size = Math.round(diameter * 2) / 2;
    const us = Math.max(Math.round(((diameter - 11.63) / 0.8128) * 2) / 2, 0);
    const eu = Math.round(diameter * Math.PI);
    result.textContent = fmt(size, 1);
    intl.textContent = `US ${fmt(us, 1)} · EU ${eu} · Ø ${fmt(diameter, 1)} мм`;
    circle.style.setProperty("--d", diameter.toFixed(2));
    const fill = ((raw - input.min) / (input.max - input.min)) * 100;
    input.style.setProperty("--fill", `${fill}%`);
    input.setAttribute("aria-valuetext", `${fmt(raw, 1)} мм`);
  }

  function setMode(next) {
    const current = Number(input.value);
    const diameter = mode === "diameter" ? current : current / Math.PI;
    mode = next;
    const cfg = modes[mode];
    Object.assign(input, { min: cfg.min, max: cfg.max, step: cfg.step });
    input.value = String(mode === "diameter" ? diameter : diameter * Math.PI);
    label.textContent = t(mode === "diameter" ? "ring.diameter" : "ring.circumference");
    tabs.forEach((tab) => {
      const active = tab.dataset.mode === mode;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    update();
  }

  tabs.forEach((tab) => tab.addEventListener("click", () => setMode(tab.dataset.mode)));
  input.addEventListener("input", update);
  // The label is switched here, so keep it out of the static i18n pass.
  label.removeAttribute("data-i18n");
  onLangChange(() => { label.textContent = t(mode === "diameter" ? "ring.diameter" : "ring.circumference"); });
  update();
}

export function initTools() {
  let rates = {};
  try { rates = JSON.parse(document.getElementById("store-data")?.textContent || "{}").rates || {}; } catch { /* no data */ }
  initGoldCalculator(rates);
  initRingSize();
}
