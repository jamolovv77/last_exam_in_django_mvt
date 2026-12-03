"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const store = {
    currency: "tg-TJ",
    favoritesKey: "saidgold-favorites",
    themeKey: "saidgold-mode",
  };

  setupRegistrationValidation();

  function setupRegistrationValidation() {
    const form = document.querySelector("[data-registration-form]");
    if (!form) return;

    const username = form.querySelector('[name="username"]');
    const email = form.querySelector('[name="email"]');
    const password = form.querySelector('[name="password"]');
    const errorBox = form.querySelector("#registrationError");

    if (!username || !email || !password || !errorBox) return;

    function validationError() {
      if (!username.value.trim()) {
        return { field: username, message: "Номро ворид кунед." };
      }
      if (!password.value) {
        return { field: password, message: "Рамзро ворид кунед." };
      }
      if (!email.value.trim() || !email.checkValidity()) {
        return { field: email, message: "Email-ро дуруст ворид кунед." };
      }
      return null;
    }

    form.addEventListener("submit", (event) => {
      username.value = username.value.trim();
      const error = validationError();
      if (!error) {
        errorBox.hidden = true;
        errorBox.textContent = "";
        return;
      }

      event.preventDefault();
      errorBox.textContent = error.message;
      errorBox.hidden = false;
      form.querySelectorAll("[aria-invalid='true']").forEach((field) => {
        field.removeAttribute("aria-invalid");
      });
      error.field.setAttribute("aria-invalid", "true");
      error.field.focus();
    });

    form.addEventListener("input", (event) => {
      if (event.target.matches("[aria-invalid='true']")) {
        event.target.removeAttribute("aria-invalid");
      }
      const error = validationError();
      if (!error) {
        errorBox.hidden = true;
        errorBox.textContent = "";
      } else if (!errorBox.hidden) {
        errorBox.textContent = error.message;
      }
    });
  }

  const sampleCategories = [
    {
      id: "necklace",
      name: "Гарданбанд",
      english: "NECKLACES",
      image: "photo-1599643478518-a784e5dc4c8f",
      productImages: [
        "photo-1599643478518-a784e5dc4c8f",
        "photo-1611085583191-a3b181a88401",
        "photo-1617038220319-276d3cfab638",
        "photo-1611652022419-a9419f74343d",
        "photo-1611591437281-460bfbe1220a",
        "photo-1515562141207-7a88fb7ce338",
        "photo-1617038260897-41a1f14a8ca0",
      ],
      baseWeight: 3.2,
      basePrice: 2800,
      products: [
        "Нури саҳар", "Моҳи тиллоӣ", "Нақши зебо", "Занҷири нозук",
        "Дурахши Душанбе", "Офтоби заррин", "Қатраи нур",
      ],
    },
    {
      id: "ring",
      name: "Ангуштарин",
      english: "RINGS",
      image: "photo-1605100804763-247f67b3557e",
      productImages: [
        "photo-1605100804763-247f67b3557e",
        "photo-1603561596112-0a132b757442",
        "photo-1605100804763-247f67b3557e",
        "photo-1598560917802-1dce8c7b8f9a",
        "photo-1603561596112-0a132b757442",
        "photo-1605100804763-247f67b3557e",
        "photo-1598560917802-1dce8c7b8f9a",
      ],
      baseWeight: 2.1,
      basePrice: 1900,
      products: [
        "Моҳи нав", "Ситораи заррин", "Гули нозук", "Нақши классикӣ",
        "Дурахши сафед", "Ҳалқаи муҳаббат", "Шамъи тилло",
      ],
    },
    {
      id: "bracelet",
      name: "Дастпона",
      english: "BRACELETS",
      image: "photo-1611652022419-a9419f74343d",
      productImages: [
        "photo-1611652022419-a9419f74343d",
        "photo-1611591437281-460bfbe1220a",
        "photo-1617038220319-276d3cfab638",
        "photo-1515562141207-7a88fb7ce338",
        "photo-1611085583191-a3b181a88401",
        "photo-1611652022419-a9419f74343d",
        "photo-1617038260897-41a1f14a8ca0",
      ],
      baseWeight: 3.8,
      basePrice: 3200,
      products: [
        "Занҷири зар", "Донаи тилло", "Банди нозук", "Нури даст",
        "Мавҷи заррин", "Гули дастӣ", "Дурахши классикӣ",
      ],
    },
    {
      id: "earrings",
      name: "Гӯшвора",
      english: "EARRINGS",
      image: "photo-1535632066927-ab7c9ab60908",
      productImages: [
        "photo-1535632066927-ab7c9ab60908",
        "photo-1617038220319-276d3cfab638",
        "photo-1611591437281-460bfbe1220a",
        "photo-1611085583191-a3b181a88401",
        "photo-1515562141207-7a88fb7ce338",
        "photo-1535632066927-ab7c9ab60908",
        "photo-1617038260897-41a1f14a8ca0",
      ],
      baseWeight: 1.7,
      basePrice: 1600,
      products: [
        "Ситораи хурд", "Қатраи тилло", "Гули баҳор", "Дурахши шаб",
        "Моҳи нуқрагун", "Нури саҳар", "Шакли классикӣ",
      ],
    },
    {
      id: "sets",
      name: "Гарнитур",
      english: "JEWELRY SETS",
      image: "photo-1617038220319-276d3cfab638",
      productImages: [
        "photo-1617038220319-276d3cfab638",
        "photo-1599643478518-a784e5dc4c8f",
        "photo-1535632066927-ab7c9ab60908",
        "photo-1611652022419-a9419f74343d",
        "photo-1515562141207-7a88fb7ce338",
        "photo-1611591437281-460bfbe1220a",
        "photo-1611085583191-a3b181a88401",
      ],
      baseWeight: 8.2,
      basePrice: 9800,
      products: [
        "Маҷмӯи Нур", "Маҷмӯи Моҳ", "Гули заррин", "Ситораи саҳар",
        "Шукӯҳи тилло", "Душанбе", "Маҷмӯи классикӣ",
      ],
    },
    {
      id: "pendants",
      name: "Овеза",
      english: "PENDANTS",
      image: "photo-1611591437281-460bfbe1220a",
      productImages: [
        "photo-1611591437281-460bfbe1220a",
        "photo-1599643478518-a784e5dc4c8f",
        "photo-1617038220319-276d3cfab638",
        "photo-1515562141207-7a88fb7ce338",
        "photo-1611085583191-a3b181a88401",
        "photo-1611652022419-a9419f74343d",
        "photo-1617038260897-41a1f14a8ca0",
      ],
      baseWeight: 1.4,
      basePrice: 1200,
      products: [
        "Офтоби хурд", "Моҳи заррин", "Қалби тилло", "Гули овеза",
        "Нишони нур", "Қатраи зар", "Ситораи роҳ",
      ],
    },
    {
      id: "chains",
      name: "Занҷир",
      english: "CHAINS",
      image: "photo-1611652022419-a9419f74343d",
      productImages: [
        "photo-1611652022419-a9419f74343d",
        "photo-1599643478518-a784e5dc4c8f",
        "photo-1611085583191-a3b181a88401",
        "photo-1515562141207-7a88fb7ce338",
        "photo-1617038220319-276d3cfab638",
        "photo-1611591437281-460bfbe1220a",
        "photo-1617038260897-41a1f14a8ca0",
      ],
      baseWeight: 2.8,
      basePrice: 2400,
      products: [
        "Занҷири нозук", "Бофтаи классикӣ", "Донаи зар", "Занҷири Моҳ",
        "Нури тилло", "Бофтаи устувор", "Риштаи заррин",
      ],
    },
    {
      id: "watches",
      name: "Соат ва ороиш",
      english: "WATCHES & ACCESSORIES",
      image: "photo-1523170335258-f5ed11844a49",
      productImages: [
        "photo-1523170335258-f5ed11844a49",
        "photo-1612817288484-6f916006741a",
        "photo-1524592094714-0f0654e20314",
        "photo-1523170335258-f5ed11844a49",
        "photo-1612817288484-6f916006741a",
        "photo-1524592094714-0f0654e20314",
        "photo-1523170335258-f5ed11844a49",
      ],
      baseWeight: 12,
      basePrice: 12500,
      products: [
        "Соати заррин", "Соати классикӣ", "Нақши зар", "Дурахши вақт",
        "Соати нозук", "Шукӯҳи вақт", "Ороиши тиллоӣ",
      ],
    },
  ];

  const fallbackCategoryNames = [
    ["rings", "Ангуштарин"], ["bracelets", "Дастпона"],
    ["earrings", "Гӯшвора"], ["sets", "Гарнитур"],
    ["pendants", "Овеза"], ["chains", "Занҷир"],
    ["watches", "Соат ва ороиш"],
  ];

  const databaseCategories = Array.from(document.querySelectorAll("[data-category-source]"))
    .map((item, index) => ({
      ...sampleCategories[index % sampleCategories.length],
      id: item.dataset.slug,
      name: item.dataset.name,
      english: item.dataset.name.toUpperCase(),
    }));

  const categoryMap = new Map(databaseCategories.map((category) => [category.id, category]));
  sampleCategories.forEach((sample) => {
    if (!categoryMap.has(sample.id)) categoryMap.set(sample.id, sample);
  });
  let categories = Array.from(categoryMap.values());
  const elements = {
    categories: document.querySelector("#categoryGrid"),
    products: document.querySelector("#productGrid"),
    search: document.querySelector("#search"),
    filters: document.querySelector("#filters"),
    title: document.querySelector("#catalogTitle"),
    count: document.querySelector("#resultCount"),
    modal: document.querySelector("#productModal"),
    modalContent: document.querySelector("#modalContent"),
    toast: document.querySelector("#toast"),
    theme: document.querySelector("#themeToggle"),
  };

  if (Object.values(elements).some((element) => !element)) {
    console.error("SAIDGOLD: Баъзе қисмҳои зарурии HTML ёфт нашуданд.");
    return;
  }

  let selectedCategory = "all";
  let favorites = readStorage(store.favoritesKey, []);
  let toastTimer;
  let revealObserver;
  let revealInitialized = false;

  const databaseProducts = Array.from(document.querySelectorAll("[data-product-source]")).map((item) => {
    const category = categories.find(({ id }) => id === item.dataset.categoryId);
    const originalPrice = Number(item.dataset.price || 0);
    const discount = Number(item.dataset.discountPercent || 0);

    return {
      id: item.dataset.id,
      pk: item.dataset.id,
      name: item.dataset.name,
      slug: item.dataset.slug,
      category: {
        id: item.dataset.categoryId,
        slug: item.dataset.categorySlug,
        name: item.dataset.categoryName,
      },
      categoryId: item.dataset.categoryId,
      categoryName: item.dataset.categoryName,
      seller: item.dataset.seller,
      description: item.dataset.description,
      price: originalPrice,
      weight_grams: item.dataset.weight || "",
      purity: item.dataset.purity,
      size: item.dataset.size,
      image: item.dataset.image || makeImageUrl((category || sampleCategories[0]).image, 640),
      is_discounted: item.dataset.discounted === "true",
      discount_percent: discount,
      is_published: true,
      is_available: true,
      views_count: Number(item.dataset.views || 0),
      created_at: item.dataset.created,
      updated_at: item.dataset.updated,
      price: item.dataset.discounted === "true" && discount
        ? originalPrice * (100 - discount) / 100
        : originalPrice,
      image: item.dataset.image || makeImageUrl((category || sampleCategories[0]).image, 640),
      description: item.dataset.description || `Маҳсулоти категорияи «${item.dataset.categoryName}».`,
      isSample: false,
    };
  });

  const sampleProducts = categories.flatMap((category) =>
    category.products.map((name, index) => ({
      id: `${category.id}-${index + 1}`,
      name,
      slug: `${category.id}-${index + 1}`,
      category: { id: category.id, name: category.name },
      seller: "SAIDGOLD",
      description: `Маҳсулоти намунавии «${name}» аз категорияи «${category.name}».`,
      price: category.basePrice + index * 375,
      weight_grams: (category.baseWeight + index * 0.37).toFixed(2),
      purity: "585",
      size: "",
      image: makeImageUrl(category.productImages[index % category.productImages.length], 640),
      is_discounted: false,
      discount_percent: 0,
      is_published: true,
      is_available: true,
      views_count: 0,
      created_at: "",
      updated_at: "",
      final_price: category.basePrice + index * 375,
      isSample: true,
    })),
  );

  const productsFromModels = databaseProducts.length ? databaseProducts : sampleProducts;
  let products = productsFromModels.map((item) => ({
    ...item,
    categoryId: item.categoryId || item.category.id,
    categoryName: item.categoryName || item.category.name,
    purity: item.purity,
    weight: item.weight || item.weight_grams || "—",
    price: item.final_price || item.price,
    image: item.image || makeImageUrl(sampleCategories[0].image, 640),
    isSample: Boolean(item.isSample),
  }));
  function readStorage(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return Array.isArray(fallback) && !Array.isArray(value)
        ? fallback
        : value ?? fallback;
    } catch {
      return fallback;
    }
  }

  function makeImageUrl(photoId, width) {
    return `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=${width}&q=85`;
  }

  function formatPrice(value) {
    return `${new Intl.NumberFormat(store.currency).format(value)} сомонӣ`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };
      return entities[character];
    });
  }

  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      elements.toast.classList.remove("show");
    }, 2300);
  }

  function renderCategories() {
    elements.categories.innerHTML = categories
      .map((category, index) => {
        const itemCount = products.filter((product) => product.categoryId === category.id).length;
        return `
        <button class="category-card" data-category="${category.id}"
          style="--delay:${index * 55}ms" aria-label="Категорияи ${escapeHtml(category.name)}, ${itemCount} мол">
          <span class="category-count">${String(itemCount).padStart(2, "0")} МОЛ</span>
          <img src="${makeImageUrl(category.image, 700)}" alt="${escapeHtml(category.name)}" loading="lazy">
          <span class="category-title">
            <small>${escapeHtml(category.english)}</small>
            <strong>${escapeHtml(category.name)}</strong>
            <i aria-hidden="true">↗</i>
          </span>
        </button>`;
      })
      .join("");

    observeRevealTargets(elements.categories);
  }

  function renderFilters() {
    const filters = [
      { id: "all", name: "Ҳама" },
      ...categories.map(({ id, name }) => ({ id, name })),
    ];

    elements.filters.innerHTML = filters
      .map(({ id, name }, index) => `
        <button class="filter-chip ${index === 0 ? "active" : ""}"
          data-filter="${id}" aria-pressed="${index === 0}">
          ${escapeHtml(name)}
        </button>`)
      .join("");
  }

  function productCard(product, index) {
    const saved = favorites.includes(product.id);
    const safeName = escapeHtml(product.name);

    return `
      <article class="product" style="--delay:${Math.min(index, 11) * 45}ms">
        <button class="product-image" data-open="${product.id}"
          aria-label="${safeName} — маълумоти мол">
          <img src="${product.image}" alt="${safeName}" loading="lazy">
          ${product.isSample ? '<span class="product-tag">НАМУНА</span>' : ""}
        </button>
        <div class="product-info">
          <small>${escapeHtml(product.categoryName)} · ${escapeHtml(product.purity)}</small>
          <h3>${safeName}</h3>
          <div class="product-data">
            <span>Вазн <b>${product.weight} г</b></span>
            <strong>${formatPrice(product.price)}</strong>
          </div>
          <div class="product-actions">
            <button class="detail-button" data-open="${product.id}">
              Тафсилот <span aria-hidden="true">↗</span>
            </button>
            <button class="favorite-button ${saved ? "saved" : ""}"
              data-favorite="${product.id}" aria-label="${saved ? "Аз дӯстдоштаҳо хориҷ кардан" : "Ба дӯстдоштаҳо илова кардан"}"
              aria-pressed="${saved}">${saved ? "♥" : "♡"}</button>
          </div>
        </div>
      </article>`;
  }

  function renderProducts() {
    const query = elements.search.value.trim().toLocaleLowerCase("tg");
    const visibleProducts = products.filter((product) => {
      const matchesCategory =
        selectedCategory === "all" || product.categoryId === selectedCategory;
      const searchableText =
        `${product.name} ${product.categoryName} ${product.weight}`.toLocaleLowerCase("tg");
      return matchesCategory && searchableText.includes(query);
    });

    elements.products.innerHTML = visibleProducts.length
      ? visibleProducts.map(productCard).join("")
      : '<div class="no-results">Мол ёфт нашуд. Калимаи дигарро ҷустуҷӯ кунед.</div>';

    elements.count.textContent = `${visibleProducts.length} мол`;
    const category = categories.find(({ id }) => id === selectedCategory);
    elements.title.innerHTML = category
      ? `${escapeHtml(category.name)} <em>SAIDGOLD.</em>`
      : "Коллексияи <em>мо.</em>";
  }

  function selectCategory(categoryId) {
    selectedCategory = categoryId;

    elements.filters.querySelectorAll("[data-filter]").forEach((button) => {
      const selected = button.dataset.filter === categoryId;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });

    renderProducts();
    document.querySelector("#products").scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }

  function toggleFavorite(productId) {
    favorites = favorites.includes(productId)
      ? favorites.filter((id) => id !== productId)
      : [...favorites, productId];

    try {
      localStorage.setItem(store.favoritesKey, JSON.stringify(favorites));
    } catch {
      showToast("Дар ин браузер нигоҳ доштани дӯстдоштаҳо дастрас нест.");
    }

    renderProducts();
    showToast(
      favorites.includes(productId)
        ? "Ба дӯстдоштаҳо илова шуд"
        : "Аз дӯстдоштаҳо хориҷ шуд",
    );
  }

  function openProduct(productId) {
    const product = products.find(({ id }) => id === productId);
    if (!product) return;

    elements.modalContent.innerHTML = `
      <div class="detail-layout">
        <img src="${product.image}" alt="${escapeHtml(product.name)}">
        <div>
          <small class="eyebrow">${escapeHtml(product.categoryName)}${product.isSample ? " · НАМУНАИ САЙТ" : ""}</small>
          <h2 id="modalTitle">${escapeHtml(product.name)}</h2>
          <p>${escapeHtml(product.description)}</p>
          <div class="detail-spec">
            <span>Намуна<b>${escapeHtml(product.purity)}</b></span>
            <span>${product.isSample ? "Вазни намунавӣ" : "Вазн"}<b>${product.weight} г</b></span>
            <span>${product.isSample ? "Нархи намунавӣ" : "Нарх"}<b>${formatPrice(product.price)}</b></span>
          </div>
          <p class="detail-disclaimer">Нарх ва вазни воқеиро дар мағоза тасдиқ кунед.</p>
          <p class="detail-view-only">Ин сомона барои тамошои коллексия аст; фармоиши онлайн дастрас нест.</p>
        </div>
      </div>`;

    elements.modal.classList.add("open");
    elements.modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("locked");
    elements.modal.querySelector(".modal-close")?.focus();
  }

  function closeModal() {
    elements.modal.classList.remove("open");
    elements.modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("locked");
  }

  function setupTheme() {
    let isDark = readStorage(store.themeKey, "light") === "dark";

    function applyTheme() {
      document.body.classList.toggle("dark-mode", isDark);
      elements.theme.textContent = isDark ? "☀" : "☾";
      elements.theme.setAttribute(
        "aria-label",
        isDark ? "Гузаштан ба режими рӯз" : "Гузаштан ба режими шаб",
      );
    }

    applyTheme();
    elements.theme.addEventListener("click", () => {
      isDark = !isDark;
      applyTheme();
      try {
        localStorage.setItem(store.themeKey, isDark ? "dark" : "light");
      } catch {
        showToast("Интихоби режим дар браузер нигоҳ дошта нашуд.");
      }
    });
  }

  function setupMobileMenu() {
    const menuButton = document.querySelector("#mobileMenu");
    const navigation = document.querySelector(".topbar nav");
    if (!menuButton || !navigation) return;

    menuButton.addEventListener("click", () => {
      const isOpen = navigation.classList.toggle("open");
      menuButton.setAttribute("aria-expanded", String(isOpen));
    });

    navigation.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        navigation.classList.remove("open");
        menuButton.setAttribute("aria-expanded", "false");
      }
    });
  }

  function setupRevealAnimations() {
    if (!("IntersectionObserver" in window)) {
      revealInitialized = true;
      observeRevealTargets(document);
      return;
    }

    revealObserver = new IntersectionObserver(
      (entries, currentObserver) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("revealed");
          currentObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12 },
    );

    revealInitialized = true;
    observeRevealTargets(document);
  }

  function observeRevealTargets(root) {
    if (!revealInitialized) return;
    const selector = [
      ".hero-copy", ".hero-visual", ".category-card", ".section-heading",
      ".benefits > div", ".story-photo", ".story > div:not(.story-photo)",
      ".address-card", ".contact-inner > div", ".catalog-tools", ".sample-note",
    ].join(",");
    const targets = root.matches?.(selector)
      ? [root, ...root.querySelectorAll(selector)]
      : root.querySelectorAll(selector);

    targets.forEach((element, index) => {
      if (element.classList.contains("revealed")) return;
      element.style.setProperty("--reveal-delay", `${Math.min(index % 8, 7) * 45}ms`);
      if (revealObserver) revealObserver.observe(element);
      else element.classList.add("revealed");
    });
  }

  function setupMotionEffects() {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let scrollFrame = 0;

    function updateScrollProgress() {
      scrollFrame = 0;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const progress = maxScroll > 0 ? window.scrollY / maxScroll : 0;
      document.body.style.setProperty("--scroll-progress", String(progress));
    }

    function requestProgressUpdate() {
      if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateScrollProgress);
    }

    if (!reduceMotion.matches) {
      window.addEventListener("scroll", requestProgressUpdate, { passive: true });
      window.addEventListener("resize", requestProgressUpdate, { passive: true });
      updateScrollProgress();
    }

    if (reduceMotion.matches || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      return;
    }

    const hero = document.querySelector(".hero-visual");
    hero?.addEventListener("pointermove", (event) => {
      const bounds = hero.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      hero.style.setProperty("--tilt-x", `${x * 5}deg`);
      hero.style.setProperty("--tilt-y", `${y * -5}deg`);
      hero.classList.add("is-tilting");
    });
    hero?.addEventListener("pointerleave", () => hero.classList.remove("is-tilting"));

    elements.products.addEventListener("pointermove", (event) => {
      const image = event.target.closest(".product-image");
      if (!image) return;
      const bounds = image.getBoundingClientRect();
      image.style.setProperty("--shine-x", `${event.clientX - bounds.left}px`);
      image.style.setProperty("--shine-y", `${event.clientY - bounds.top}px`);
    });
  }

  elements.categories.addEventListener("click", (event) => {
    const card = event.target.closest("[data-category]");
    if (card) selectCategory(card.dataset.category);
  });

  elements.filters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (button) selectCategory(button.dataset.filter);
  });

  elements.products.addEventListener("click", (event) => {
    const detailButton = event.target.closest("[data-open]");
    if (detailButton) {
      openProduct(detailButton.dataset.open);
      return;
    }

    const favoriteButton = event.target.closest("[data-favorite]");
    if (favoriteButton) toggleFavorite(favoriteButton.dataset.favorite);
  });

  elements.search.addEventListener("input", renderProducts);
  elements.modal.addEventListener("click", (event) => {
    if (event.target.matches("[data-close]")) closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModal();
  });

  document.querySelector("#year").textContent = new Date().getFullYear();
  renderCategories();
  renderFilters();
  renderProducts();
  setupTheme();
  setupMobileMenu();
  setupRevealAnimations();
  setupMotionEffects();
});
