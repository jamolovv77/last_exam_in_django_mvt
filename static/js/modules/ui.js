/**
 * Page-wide interface behaviour: loader, header, mobile menu, scroll-spy,
 * reveal-on-scroll, animated counters, parallax, back-to-top, toast, FAQ, map.
 */

export const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

/* ---------- Body scroll lock (shared by menu, modal, drawer) ---------- */
const locks = new Set();
export function lockScroll(owner, locked) {
  if (locked) locks.add(owner); else locks.delete(owner);
  document.body.classList.toggle("is-locked", locks.size > 0);
}

/* ---------- Toast ---------- */
let toastTimer = 0;
export function toast(message) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2600);
}

/* ---------- Loader: never blocks longer than 1.2 s ---------- */
function initLoader() {
  const loader = $("#loader");
  if (!loader) return;
  const hide = () => {
    loader.classList.add("is-done");
    setTimeout(() => loader.remove(), 700);
  };
  if (document.readyState === "complete") setTimeout(hide, 200);
  else window.addEventListener("load", hide, { once: true });
  setTimeout(hide, 1200);
}

/* ---------- Header state + progress bar + back-to-top (one rAF loop) ---------- */
function initScrollEffects() {
  const header = $("#siteHeader");
  const progress = $("#scrollProgress");
  const toTop = $("#toTop");
  const parallax = reducedMotion ? [] : $$("[data-parallax]");
  let ticking = false;

  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    header?.classList.toggle("is-scrolled", y > 24);
    if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    toTop?.classList.toggle("is-visible", y > window.innerHeight);

    parallax.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const speed = Number(el.dataset.parallax) || 0.1;
      const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * -speed;
      el.style.setProperty("--parallax", `${offset.toFixed(1)}px`);
    });
  };

  const request = () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  };
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request, { passive: true });
  update();

  toTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" }));
}

/* ---------- Mobile menu ---------- */
function initMobileMenu() {
  const button = $("#menuToggle");
  const panel = $("#mobileNav");
  if (!button || !panel) return;

  $$("a", panel).forEach((link, index) => link.style.setProperty("--i", index));

  const setOpen = (open) => {
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    lockScroll("menu", open);
    if (open) $("a", panel)?.focus();
  };

  button.addEventListener("click", () => setOpen(panel.hidden));
  panel.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) { setOpen(false); button.focus(); }
  });
  window.matchMedia("(min-width: 1181px)").addEventListener("change", (event) => {
    if (event.matches) setOpen(false);
  });
}

/* ---------- Scroll-spy: highlight the nav link of the visible section ---------- */
function initScrollSpy() {
  const links = $$(".main-nav a[data-nav]");
  if (!links.length || !("IntersectionObserver" in window)) return;
  const byId = new Map(links.map((link) => [link.hash.slice(1), link]));
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const link = byId.get(entry.target.id);
      if (!link) return;
      links.forEach((l) => { l.classList.toggle("is-active", l === link); l.removeAttribute("aria-current"); });
      link.setAttribute("aria-current", "true");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  byId.forEach((_, id) => { const section = document.getElementById(id); if (section) observer.observe(section); });
}

/* ---------- Reveal on scroll ---------- */
let revealObserver = null;
export function observeReveal(root = document) {
  const targets = $$("[data-reveal]:not(.is-visible)", root);
  if (!revealObserver) { targets.forEach((el) => el.classList.add("is-visible")); return; }
  targets.forEach((el) => {
    // Stagger siblings that enter together.
    const siblings = el.parentElement ? Array.from(el.parentElement.children).filter((c) => c.hasAttribute("data-reveal")) : [];
    el.style.setProperty("--rd", `${Math.min(siblings.indexOf(el), 6) * 80}ms`);
    revealObserver.observe(el);
  });
}

function initReveal() {
  if (reducedMotion || !("IntersectionObserver" in window)) {
    $$("[data-reveal]").forEach((el) => el.classList.add("is-visible"));
    return;
  }
  revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  observeReveal();
}

/* ---------- Product cards: mark with .is-seen when they scroll into view (phone motion) ---------- */
let seenObserver = null;
export function observeSeen(grid) {
  if (reducedMotion || !("IntersectionObserver" in window)) return;
  grid.classList.add("seen-motion");
  seenObserver?.disconnect(); // the previous cards were replaced
  seenObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-seen");
      seenObserver.unobserve(entry.target);
    });
  }, { threshold: 0.15 });
  Array.from(grid.children).forEach((card) => seenObserver.observe(card));
}

/* ---------- Bottom sheet: swipe down to close (phones) ---------- */
export const isPhone = () => window.matchMedia("(max-width: 720px)").matches;
let closingSheet = null; // the running slide-away animation

/** Stop the slide-away and put the sheet back in place (also when reopened mid-way). */
export function resetSheet(card) {
  closingSheet?.cancel(); // a cancelled animation never calls onfinish
  closingSheet = null;
  card.style.transform = "";
}

/** Slide the sheet away, then call onClose. Closes at once on desktop. */
export function dismissSheet(card, onClose) {
  if (!isPhone() || reducedMotion || !card.animate) { onClose(); card.style.transform = ""; return; }
  if (closingSheet) return;
  closingSheet = card.animate([{ transform: card.style.transform || "none" }, { transform: "translateY(100%)" }],
    { duration: 240, easing: "ease-in", fill: "forwards" });
  closingSheet.onfinish = () => { onClose(); resetSheet(card); };
}

export function initSheetSwipe(card, onClose) {
  let startY = 0;
  let startX = 0;
  let startTime = 0;
  let offset = 0;
  let mode = ""; // "" = undecided, "drag" = moving the sheet, "scroll" = normal scrolling

  card.addEventListener("touchstart", (event) => {
    mode = event.touches.length === 1 && isPhone() && card.scrollTop <= 0 ? "" : "scroll";
    startY = event.touches[0].clientY;
    startX = event.touches[0].clientX;
    startTime = event.timeStamp;
    offset = 0;
  }, { passive: true });

  card.addEventListener("touchmove", (event) => {
    if (mode === "scroll") return;
    const dy = event.touches[0].clientY - startY;
    const dx = event.touches[0].clientX - startX;
    if (!mode) {
      if (Math.hypot(dx, dy) < 6) return;
      mode = dy > Math.abs(dx) ? "drag" : "scroll";
      if (mode === "scroll") return;
    }
    if (event.cancelable) event.preventDefault();
    offset = Math.max(dy, 0);
    card.style.transform = `translateY(${offset}px)`;
  }, { passive: false });

  const end = (event) => {
    if (mode !== "drag") return;
    mode = "scroll";
    const speed = offset / Math.max(event.timeStamp - startTime, 1); // px per ms
    if (event.type === "touchend" && (offset > 110 || (offset > 30 && speed > 0.5))) { dismissSheet(card, onClose); return; }
    const from = card.style.transform;
    card.style.transform = "";
    if (!reducedMotion) card.animate([{ transform: from }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.75,.25,1)" });
  };
  card.addEventListener("touchend", end);
  card.addEventListener("touchcancel", end);
}

/* ---------- Animated counters ---------- */
function animateCount(el) {
  const target = Number(el.dataset.count) || 0;
  if (reducedMotion || target === 0) { el.textContent = target.toLocaleString("ru-RU"); return; }
  const duration = 1600;
  const start = performance.now();
  const step = (now) => {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - (1 - p) ** 4;
    el.textContent = Math.round(target * eased).toLocaleString("ru-RU");
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function initCounters() {
  const counters = $$("[data-count]");
  if (!("IntersectionObserver" in window)) { counters.forEach(animateCount); return; }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      animateCount(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.6 });
  counters.forEach((el) => observer.observe(el));
}

/* ---------- FAQ: smooth open/close for <details> ---------- */
function initFaq() {
  $$(".faq-list details").forEach((details) => {
    const summary = $("summary", details);
    const body = $(".faq-body", details);
    if (!summary || !body || reducedMotion) return;
    summary.addEventListener("click", (event) => {
      event.preventDefault();
      if (details.open) {
        const anim = body.animate([{ height: `${body.offsetHeight}px` }, { height: "0px" }], { duration: 300, easing: "ease-out" });
        anim.onfinish = () => { details.open = false; };
      } else {
        details.open = true;
        body.animate([{ height: "0px", opacity: 0 }, { height: `${body.offsetHeight}px`, opacity: 1 }], { duration: 380, easing: "cubic-bezier(.2,.75,.25,1)" });
      }
    });
  });
}

/* ---------- Lazy map iframe: load only when contact section is near ---------- */
function initLazyMap() {
  const frame = $("iframe[data-src]");
  if (!frame) return;
  const load = () => { frame.src = frame.dataset.src; frame.removeAttribute("data-src"); };
  if (!("IntersectionObserver" in window)) { load(); return; }
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { load(); observer.disconnect(); }
  }, { rootMargin: "400px" });
  observer.observe(frame);
}

export function initUI() {
  document.documentElement.classList.add("js");
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
  initLoader();
  initScrollEffects();
  initMobileMenu();
  initScrollSpy();
  initReveal();
  initCounters();
  initFaq();
  initLazyMap();
}
