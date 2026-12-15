/**
 * Catalog: category cards, filters, search, sorting, favourites,
 * product modal, favourites drawer and pre-filled WhatsApp messages.
 * Data comes from the server as JSON (<script id="store-data">).
 */
import { getLang, onLangChange, t } from "./i18n.js";
import { dismissSheet, initSheetSwipe, lockScroll, observeReveal, observeSeen, reducedMotion, resetSheet, toast } from "./ui.js";

const FAV_KEY = "saidgold-favorites";
const $ = (selector, root = document) => root.querySelector(selector);

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

const numberFormat = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
const formatPrice = (value) => `${numberFormat.format(Math.round(value))} ${t("unit.som")}`;

function readFavorites() {
  try {
    const value = JSON.parse(localStorage.getItem(FAV_KEY));
    return Array.isArray(value) ? value.map(String) : [];
  } catch { return []; }
}

export function whatsappLink(text) {
  const number = document.body.dataset.whatsapp || "";
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function initCatalog() {
  const dataNode = document.getElementById("store-data");
  const grid = $("#productGrid");
  if (!dataNode || !grid) return;

  const data = JSON.parse(dataNode.textContent);
  const categories = data.categories || [];
  const products = data.products || [];
  const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));

  const el = {
    categories: $("#categoryGrid"),
    filters: $("#filterList"),
    search: $("#searchInput"),
    sort: $("#sortSelect"),
    favOnly: $("#favOnly"),
    count: $("#resultCount"),
    title: $("#catalogTitle"),
    empty: $("#emptyState"),
    reset: $("#resetFilters"),
    modal: $("#productModal"),
    modalBody: $("#modalBody"),
    drawer: $("#favDrawer"),
    favList: $("#favList"),
    favToggle: $("#favToggle"),
    favCount: $("#favCount"),
    favSend: $("#favSend"),
  };

  // The catalog title is managed here, not by the static i18n pass.
  const defaultTitle = el.title.innerHTML;
  el.title.removeAttribute("data-i18n-html");

  const state = {
    category: "all",
    query: "",
    sort: "new",
    favOnly: false,
    favorites: readFavorites().filter((id) => products.some((p) => p.id === id)),
  };

  const categoryName = (slug) => {
    const category = categoryBySlug.get(slug);
    if (!category) return "";
    return getLang() === "ru" ? category.name_ru || category.name : category.name;
  };
  const productImage = (product) => product.image || categoryBySlug.get(product.category)?.image || "";

  /* ---------- Rendering ---------- */
  function renderCategories() {
    if (!el.categories) return;
    el.categories.innerHTML = categories.map((category) => {
      const count = products.filter((p) => p.category === category.slug).length;
      return `
        <button class="category-card" type="button" data-category="${escapeHtml(category.slug)}" data-reveal>
          <img src="${escapeHtml(category.image)}" alt="" loading="lazy" decoding="async" width="480" height="640">
          <span class="cat-body">
            <span><strong>${escapeHtml(categoryName(category.slug))}</strong>
            <small>${t("cat.items", { n: count })}</small></span>
            <span class="cat-arrow" aria-hidden="true"><svg><use href="#i-arrow"></use></svg></span>
          </span>
        </button>`;
    }).join("");
    observeReveal(el.categories);
  }

  function renderFilters() {
    const chips = [{ slug: "all", label: t("cat.all") },
      ...categories.map((c) => ({ slug: c.slug, label: categoryName(c.slug) }))];
    el.filters.innerHTML = chips.map(({ slug, label }) => `
      <button class="filter-chip" type="button" data-filter="${escapeHtml(slug)}"
        aria-pressed="${slug === state.category}">${escapeHtml(label)}</button>`).join("");
  }

  function visibleProducts() {
    const query = state.query.toLocaleLowerCase();
    const list = products.filter((p) => {
      if (state.category !== "all" && p.category !== state.category) return false;
      if (state.favOnly && !state.favorites.includes(p.id)) return false;
      if (!query) return true;
      const haystack = `${p.name} ${categoryName(p.category)} ${p.purity} ${p.description}`.toLocaleLowerCase();
      return haystack.includes(query);
    });
    if (state.sort !== "new") {
      const dir = state.sort === "price-asc" ? 1 : -1;
      // Items without a price ("ask price") always go last.
      list.sort((a, b) => (a.price == null) - (b.price == null) || dir * ((a.price ?? 0) - (b.price ?? 0)));
    }
    return list;
  }

  function productCard(product, index) {
    const saved = state.favorites.includes(product.id);
    const name = escapeHtml(product.name);
    const price = product.price != null
      ? `<span class="price">${product.old_price ? `<del>${formatPrice(product.old_price)}</del>` : ""}${formatPrice(product.price)}</span>`
      : `<span class="price price-ask">${t("card.ask")}</span>`;
    return `
      <article class="product" style="--d:${Math.min(index, 8) * 55}ms">
        <button class="product-media" type="button" data-open="${escapeHtml(product.id)}" aria-label="${name} — ${t("card.more")}">
          <img src="${escapeHtml(productImage(product))}" alt="${name}" loading="lazy" decoding="async" width="500" height="500">
          ${product.sample ? `<span class="tag">${t("cat.sample")}</span>` : ""}
          ${product.discount ? `<span class="tag tag-sale">${t("card.sale", { n: product.discount })}</span>` : ""}
        </button>
        <button class="fav-btn" type="button" data-fav="${escapeHtml(product.id)}" aria-pressed="${saved}"
          aria-label="${saved ? t("fav.removeAria") : t("fav.addAria")}"><svg aria-hidden="true"><use href="#i-heart"></use></svg></button>
        <div class="product-body">
          <span class="product-meta">${escapeHtml(categoryName(product.category))}</span>
          <h3>${name}</h3>
          <div class="product-specs">
            <span>${t("card.purity")} <b>${escapeHtml(product.purity)}</b></span>
            ${product.weight ? `<span>${t("card.weight")} <b>${numberFormat.format(product.weight)} ${t("unit.g")}</b></span>` : ""}
          </div>
          <div class="product-foot">
            ${price}
            <button class="link-more" type="button" data-open="${escapeHtml(product.id)}">${t("card.more")}<svg aria-hidden="true"><use href="#i-arrow"></use></svg></button>
          </div>
        </div>
      </article>`;
  }

  function renderProducts() {
    const list = visibleProducts();
    grid.innerHTML = list.map(productCard).join("");
    observeSeen(grid);
    el.empty.hidden = list.length > 0;
    el.count.textContent = t("cat.count", { n: list.length });
    el.title.innerHTML = state.category === "all"
      ? (getLang() === "ru" ? "Наша <em>коллекция</em>" : defaultTitle)
      : t("cat.titleOf", { name: escapeHtml(categoryName(state.category)) });
    el.filters.querySelectorAll("[data-filter]").forEach((chip) => {
      chip.setAttribute("aria-pressed", String(chip.dataset.filter === state.category));
    });
  }

  /* ---------- Favourites ---------- */
  function saveFavorites() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(state.favorites)); } catch { /* private mode */ }
    const n = state.favorites.length;
    el.favCount.hidden = n === 0;
    el.favCount.textContent = String(n);
    el.favCount.classList.remove("bump");
    void el.favCount.offsetWidth; // restart animation
    el.favCount.classList.add("bump");
  }

  function toggleFavorite(id, button) {
    const isSaved = state.favorites.includes(id);
    state.favorites = isSaved ? state.favorites.filter((f) => f !== id) : [...state.favorites, id];
    saveFavorites();
    toast(isSaved ? t("fav.remove") : t("fav.add"));
    if (button) {
      button.setAttribute("aria-pressed", String(!isSaved));
      button.setAttribute("aria-label", isSaved ? t("fav.addAria") : t("fav.removeAria"));
      button.classList.remove("pop"); void button.offsetWidth; button.classList.add("pop");
    }
    if (state.favOnly) renderProducts();
    if (!el.drawer.hidden) renderDrawer();
  }

  function renderDrawer() {
    const items = state.favorites.map((id) => products.find((p) => p.id === id)).filter(Boolean);
    el.favList.innerHTML = items.length ? items.map((p) => `
      <div class="fav-item">
        <img src="${escapeHtml(productImage(p))}" alt="" loading="lazy">
        <div><strong>${escapeHtml(p.name)}</strong><small>${escapeHtml(categoryName(p.category))} · ${p.price != null ? formatPrice(p.price) : t("card.ask")}</small></div>
        <button type="button" data-fav="${escapeHtml(p.id)}" aria-label="${t("fav.removeAria")}"><svg aria-hidden="true"><use href="#i-close"></use></svg></button>
      </div>`).join("") : `<p class="drawer-empty">${t("fav.empty")}</p>`;
    const lines = items.map((p, i) => `${i + 1}. ${p.name} (${categoryName(p.category)})${p.url ? ` — ${location.origin}${p.url}` : ""}`);
    el.favSend.href = whatsappLink([t("wa.list"), ...lines].join("\n"));
    el.favSend.hidden = items.length === 0;
  }

  /* ---------- Dialogs (modal + drawer) with focus handling ---------- */
  let lastFocus = null;
  function openDialog(container, owner) {
    lastFocus = document.activeElement;
    container.hidden = false;
    lockScroll(owner, true);
    container.querySelector("[data-close].icon-btn, .icon-btn[data-close]")?.focus();
  }
  function closeDialog(container, owner) {
    if (container.hidden) return;
    container.hidden = true;
    lockScroll(owner, false);
    lastFocus?.focus?.();
  }
  const modalCard = $(".modal-card", el.modal);
  const closeModal = () => closeDialog(el.modal, "modal");
  initSheetSwipe(modalCard, closeModal);

  function trapFocus(event, container) {
    if (event.key !== "Tab" || container.hidden) return;
    const focusables = container.querySelectorAll("a[href], button:not([disabled]), input, select, textarea");
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }

  function openProduct(id) {
    const product = products.find((p) => p.id === id);
    if (!product) return;
    const name = escapeHtml(product.name);
    const cat = categoryName(product.category);
    const description = product.description || (product.sample ? t("detail.sampleDesc") : "");
    const saved = state.favorites.includes(product.id);
    el.modalBody.innerHTML = `
      <div class="detail">
        <div class="detail-media"><img src="${escapeHtml(productImage(product))}" alt="${name}"></div>
        <div class="detail-body">
          <p class="eyebrow">${escapeHtml(cat)}${product.sample ? ` · ${t("cat.sample")}` : ""}</p>
          <h2 id="modalTitle">${name}</h2>
          ${description ? `<p>${escapeHtml(description)}</p>` : ""}
          <div class="detail-specs">
            <div><span>${t("card.purity")}</span><b>${escapeHtml(product.purity)}</b></div>
            <div><span>${t("card.weight")}</span><b>${product.weight ? `${numberFormat.format(product.weight)} ${t("unit.g")}` : "—"}</b></div>
            <div><span>${t("detail.price")}</span><b>${product.price != null ? formatPrice(product.price) : t("card.ask")}</b></div>
            ${product.size ? `<div><span>${t("detail.size")}</span><b>${escapeHtml(product.size)}</b></div>` : ""}
          </div>
          <div class="detail-actions">
            <a class="btn btn-gold btn-block" href="${whatsappLink(t("wa.product", { name: product.name, cat }) + (product.url ? `\n${location.origin}${product.url}` : ""))}" target="_blank" rel="noopener">
              <svg aria-hidden="true"><use href="#i-whatsapp"></use></svg>${t("detail.ask")}</a>
            <div class="row">
              <button class="btn btn-ghost" type="button" data-callback="${escapeHtml(product.id)}">${t("detail.callback")}</button>
              <button class="btn btn-ghost" type="button" data-fav="${escapeHtml(product.id)}" aria-pressed="${saved}">
                <svg aria-hidden="true"><use href="#i-heart"></use></svg>${t("fav.label")}</button>
            </div>
            ${product.url ? `<button class="btn btn-ghost btn-sm" type="button" data-share="${escapeHtml(product.url)}"><svg aria-hidden="true"><use href="#i-arrow"></use></svg>${t("detail.share")}</button>` : ""}
          </div>
          <p class="detail-note">${t("detail.note")}</p>
        </div>
      </div>`;
    resetSheet(modalCard);
    openDialog(el.modal, "modal");
    modalCard.scrollTop = 0;
  }

  /* ---------- Events ---------- */
  function selectCategory(slug, scroll = true) {
    state.category = categoryBySlug.has(slug) ? slug : "all";
    renderProducts();
    if (scroll) document.getElementById("catalog")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  }

  el.categories?.addEventListener("click", (event) => {
    const card = event.target.closest("[data-category]");
    if (card) selectCategory(card.dataset.category);
  });
  el.filters.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-filter]");
    if (!chip) return;
    selectCategory(chip.dataset.filter, false);
    // Phones: the chip row scrolls sideways; bring the chosen one to the middle.
    el.filters.scrollTo({
      left: chip.offsetLeft - el.filters.offsetLeft - (el.filters.clientWidth - chip.offsetWidth) / 2,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  });

  let searchTimer = 0;
  el.search.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { state.query = el.search.value.trim(); renderProducts(); }, 120);
  });
  el.sort.addEventListener("change", () => { state.sort = el.sort.value; renderProducts(); });
  el.favOnly.addEventListener("click", () => {
    state.favOnly = !state.favOnly;
    el.favOnly.setAttribute("aria-pressed", String(state.favOnly));
    renderProducts();
  });
  el.reset.addEventListener("click", () => {
    Object.assign(state, { category: "all", query: "", favOnly: false });
    el.search.value = "";
    el.favOnly.setAttribute("aria-pressed", "false");
    renderProducts();
  });

  // Shine that follows the pointer on product photos (desktop only).
  if (window.matchMedia("(hover: hover)").matches && !reducedMotion) {
    grid.addEventListener("pointermove", (event) => {
      const media = event.target.closest(".product-media");
      if (!media) return;
      const rect = media.getBoundingClientRect();
      media.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      media.style.setProperty("--my", `${event.clientY - rect.top}px`);
    }, { passive: true });
  }

  document.addEventListener("click", (event) => {
    const open = event.target.closest("[data-open]");
    if (open) { openProduct(open.dataset.open); return; }

    const fav = event.target.closest("[data-fav]");
    if (fav) {
      toggleFavorite(fav.dataset.fav, fav.classList.contains("fav-btn") ? fav : null);
      // keep card heart in sync when toggled from modal/drawer
      grid.querySelectorAll(`.fav-btn[data-fav="${CSS.escape(fav.dataset.fav)}"]`).forEach((btn) => {
        const on = state.favorites.includes(fav.dataset.fav);
        btn.setAttribute("aria-pressed", String(on));
        btn.setAttribute("aria-label", on ? t("fav.removeAria") : t("fav.addAria"));
      });
      if (!fav.classList.contains("fav-btn")) fav.setAttribute("aria-pressed", String(state.favorites.includes(fav.dataset.fav)));
      return;
    }

    const callback = event.target.closest("[data-callback]");
    if (callback) {
      const product = products.find((p) => p.id === callback.dataset.callback);
      const field = document.getElementById("contactProduct");
      if (field && product) field.value = `${product.name} (${categoryName(product.category)})`;
      closeDialog(el.modal, "modal");
      document.getElementById("contact")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
      setTimeout(() => document.querySelector("#contactForm [name=name]")?.focus({ preventScroll: true }), 600);
      return;
    }

    const share = event.target.closest("[data-share]");
    if (share) {
      const url = location.origin + share.dataset.share;
      if (navigator.share) navigator.share({ url }).catch(() => {});
      else navigator.clipboard?.writeText(url).then(() => toast(t("detail.copied")));
      return;
    }

    if (event.target.closest("#productModal [data-close]")) dismissSheet(modalCard, closeModal);
    if (event.target.closest("#favDrawer [data-close]")) closeDialog(el.drawer, "drawer");
  });

  el.favToggle.addEventListener("click", () => { renderDrawer(); openDialog(el.drawer, "drawer"); });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { closeDialog(el.modal, "modal"); closeDialog(el.drawer, "drawer"); }
    trapFocus(event, el.modal);
    trapFocus(event, el.drawer);
  });

  onLangChange(() => {
    renderCategories();
    renderFilters();
    renderProducts();
    if (!el.drawer.hidden) renderDrawer();
  });

  /* ---------- Initial state from URL (/catalog/?q=&category=, /product/<id>/) ---------- */
  const initial = data.initial || {};
  if (initial.category && categoryBySlug.has(initial.category)) state.category = initial.category;
  if (initial.query) { state.query = initial.query; el.search.value = initial.query; }

  renderCategories();
  renderFilters();
  renderProducts();
  el.favCount.hidden = state.favorites.length === 0;
  el.favCount.textContent = String(state.favorites.length);

  if (initial.open) {
    openProduct(initial.open);
  } else if (initial.category || initial.query) {
    setTimeout(() => selectCategory(state.category), 300);
  }
}
