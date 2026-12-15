/**
 * Gold price calculator.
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
    const text = grams && perGram ? `${fmt(grams * perGram)} ${t("unit.som")}` : "—";
    if (text === total.textContent) return;
    total.textContent = text;
    total.classList.remove("pop"); void total.offsetWidth; total.classList.add("pop"); // restart animation
  }

  purity.addEventListener("change", () => { rateTouched = false; syncRate(); calculate(); });
  rate.addEventListener("input", () => { rateTouched = true; calculate(); });
  weight.addEventListener("input", calculate);
  form.addEventListener("submit", (event) => event.preventDefault());
  onLangChange(() => { syncRate(); calculate(); });
  syncRate();
  calculate();
}

export function initTools() {
  let rates = {};
  try { rates = JSON.parse(document.getElementById("store-data")?.textContent || "{}").rates || {}; } catch { /* no data */ }
  initGoldCalculator(rates);
}
