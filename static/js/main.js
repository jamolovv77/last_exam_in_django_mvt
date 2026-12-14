/**
 * SAIDGOLD storefront entry point.
 * Each feature lives in its own module; a failure in one does not stop the others.
 */
import { initI18n } from "./modules/i18n.js";
import { initUI, reducedMotion } from "./modules/ui.js";
import { initCatalog } from "./modules/catalog.js";
import { initTools } from "./modules/tools.js";
import { initContactForm } from "./modules/contact.js";
import { initHero3D } from "./modules/hero3d.js";

window.__saidgoldReady = true;

const features = [
  ["ui", initUI],
  ["catalog", initCatalog],
  ["tools", initTools],
  ["contact", initContactForm],
  ["i18n", initI18n], // last: translates everything rendered above
];

// Heavy 3D starts only after the page has loaded, so it never delays content.
function startHero() {
  const run = () => {
    try { initHero3D({ reducedMotion }); } catch (error) { console.error("SAIDGOLD: hero3d failed", error); }
  };
  if ("requestIdleCallback" in window) requestIdleCallback(run, { timeout: 1500 });
  else setTimeout(run, 300);
}
let heroStarted = false;
const startHeroOnce = () => { if (!heroStarted) { heroStarted = true; startHero(); } };
if (document.readyState === "complete") startHeroOnce();
else {
  window.addEventListener("load", startHeroOnce, { once: true });
  setTimeout(startHeroOnce, 2500); // slow images must not hold the hero back
}

for (const [name, init] of features) {
  try {
    init();
  } catch (error) {
    console.error(`SAIDGOLD: "${name}" failed to start`, error);
  }
}
