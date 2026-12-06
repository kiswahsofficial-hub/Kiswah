(async function () {
  const repo = "kiswahsofficial-hub/Kiswah";
  const branch = "main";
  const rawBase = `https://raw.githubusercontent.com/${repo}/${branch}`;
  const box = document.getElementById("cms-products");
  const filtersContainer = document.getElementById("category-filters");
  let allProducts = [];
  let activeCategory = "All";

  let settings = {
    announcement: "",
    hero_title: "KISWAH",
    hero_subtitle: "",
    hero_image: "",
    whatsapp: "",
    phone: "",
    facebook: "",
    instagram: "",
    tiktok: "",
    youtube: "",
    footer_note: ""
  };

  function parseSimpleYaml(text) {
    const obj = {};
    text.split(/\r?\n/).forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed === "---" || trimmed.startsWith("#")) return;
      const idx = trimmed.indexOf(":");
      if (idx > -1) {
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
        obj[key] = val;
      }
    });
    return obj;
  }

  async function listGitHubFolder(folderPath) {
    const cacheKey = `kiswah_dir_${folderPath}`;
    try {
      const res = await fetch(`https://api.github.com/repos/${repo}/contents/${folderPath}?ref=${branch}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const names = data.map((f) => f.name);
          try { localStorage.setItem(cacheKey, JSON.stringify(names)); } catch (_) {}
          return names;
        }
      }
    } catch (_) {}
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) return JSON.parse(cached);
    } catch (_) {}
    return [];
  }

  function applySettingsToDom() {
    const annEl = document.getElementById("cms-announcement");
    if (annEl) annEl.textContent = settings.announcement || "Welcome to KISWAH";

    const hTitle = document.getElementById("cms-hero-title");
    if (hTitle && settings.hero_title) hTitle.textContent = settings.hero_title;

    const hSub = document.getElementById("cms-hero-subtitle");
    if (hSub) hSub.textContent = settings.hero_subtitle || "";

    const heroEl = document.getElementById("cms-hero");
    if (heroEl && settings.hero_image) {
      heroEl.style.backgroundImage = `url('${settings.hero_image}')`;
    }

    const footerNoteEl = document.getElementById("cms-footer-note");
    if (footerNoteEl && settings.footer_note) {
      footerNoteEl.textContent = settings.footer_note;
    }

    const phoneEl = document.getElementById("cms-phone");
    if (phoneEl && settings.phone) {
      phoneEl.textContent = settings.phone;
    }

    const waDigits = (settings.whatsapp || "").replace(/\D/g, "");
    if (waDigits) {
      const waUrl = `https://wa.me/${waDigits}`;
      const waFloat = document.getElementById("cms-wa-float");
      if (waFloat) waFloat.href = waUrl;

      const waText = document.getElementById("cms-wa-text");
      if (waText) {
        waText.href = waUrl;
        waText.textContent = `WhatsApp +${waDigits}`;
      }

      const trackOrder = document.getElementById("cms-track-order");
      if (trackOrder) {
        trackOrder.href = `${waUrl}?text=${encodeURIComponent("Hi KISWAH, I would like to track my order")}`;
      }
    }

    const socialMap = {
      "cms-facebook": settings.facebook,
      "cms-instagram": settings.instagram,
      "cms-tiktok": settings.tiktok,
      "cms-youtube": settings.youtube
    };
    Object.entries(socialMap).forEach(([id, url]) => {
      const el = document.getElementById(id);
      if (el && url) el.href = url;
    });
  }

  // 1. Load Store Settings directly from raw GitHub (no API rate limit)
  try {
    const sRes = await fetch(`${rawBase}/content/settings.yml?t=${Date.now()}`);
    if (sRes.ok) {
      const sText = await sRes.text();
      settings = { ...settings, ...parseSimpleYaml(sText) };
    }
  } catch (e) {
    console.error("Failed to load settings", e);
  }
  applySettingsToDom();

  function addCategoryFilterButton(categoryName) {
    if (!filtersContainer || !categoryName) return;
    const cleanName = String(categoryName).trim();
    if (!cleanName) return;

    const existing = Array.from(filtersContainer.querySelectorAll(".filter-btn")).find(
      (btn) => (btn.dataset.cat || "").toLowerCase() === cleanName.toLowerCase()
    );
    if (existing) return existing;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "filter-btn";
    btn.dataset.cat = cleanName;
    btn.textContent = cleanName;
    btn.addEventListener("click", () => selectCategory(cleanName));
    filtersContainer.appendChild(btn);
    return btn;
  }

  function selectCategory(category) {
    activeCategory = category || "All";
    document.querySelectorAll(".filter-btn").forEach((b) => {
      b.classList.toggle("active", (b.dataset.cat || "").toLowerCase() === activeCategory.toLowerCase());
    });
    renderProducts(activeCategory);
  }

  // 2. Load CMS Categories
  const catNames = await listGitHubFolder("content/categories");
  for (const fileName of catNames) {
    if (!/\.(md|yml|yaml|json)$/i.test(fileName)) continue;
    try {
      const res = await fetch(`${rawBase}/content/categories/${encodeURIComponent(fileName)}?t=${Date.now()}`);
      if (!res.ok) continue;
      const raw = await res.text();
      const catData = fileName.endsWith(".json") ? JSON.parse(raw) : parseSimpleYaml(raw);
      if (catData.name) addCategoryFilterButton(catData.name);
    } catch (_) {}
  }

  // 3. Load CMS Products
  const productNames = await listGitHubFolder("products");
  for (const fileName of productNames) {
    if (!fileName.endsWith(".md")) continue;
    try {
      const res = await fetch(`${rawBase}/products/${encodeURIComponent(fileName)}?t=${Date.now()}`);
      if (!res.ok) continue;
      const raw = await res.text();
      const parsed = parseSimpleYaml(raw);
      if (parsed.title || parsed.price || parsed.image) {
        allProducts.push(parsed);
        if (parsed.category) addCategoryFilterButton(parsed.category);
      }
    } catch (_) {}
  }

  function renderProducts(category) {
    if (!box) return;
    box.innerHTML = "";
    const targetCat = category || "All";
    const filtered = targetCat.toLowerCase() === "all"
      ? allProducts
      : allProducts.filter((p) => (p.category || "").trim().toLowerCase() === targetCat.trim().toLowerCase());

    if (!filtered.length) {
      box.innerHTML = `<div class="empty-state">No outfits added in this category yet. Add items in Pages CMS.</div>`;
      return;
    }

    filtered.forEach((item) => {
      const title = item.title || "Untitled";
      const price = item.price ? `PKR ${item.price}` : "";
      const waPhone = (settings.whatsapp || "").replace(/\D/g, "");
      const waMsg = encodeURIComponent(`Assalam-o-Alaikum KISWAH, I would like to order: ${title} (${price})`);
      const waLink = waPhone ? `https://wa.me/${waPhone}?text=${waMsg}` : `#`;

      const card = document.createElement("article");
      card.className = "product-card";
      card.dataset.cat = item.category || "";
      card.innerHTML = `
        <div class="product-media">
          ${item.badge ? `<span class="badge">${item.badge}</span>` : ""}
          ${item.image ? `<img src="${item.image}" alt="${title}">` : ""}
        </div>
        <div class="product-info">
          <div class="product-title">${title}</div>
          <div class="product-cat">${item.category || ""}</div>
          <div class="product-price">${price}</div>
          <div class="card-actions">
            <button type="button" class="btn-order">Order Now</button>
            <a class="btn-wa" href="${waLink}" target="_blank" rel="noopener">WhatsApp</a>
          </div>
        </div>
      `;

      const orderBtn = card.querySelector(".btn-order");
      if (orderBtn) {
        orderBtn.addEventListener("click", () => openOrderModal(item));
      }
      box.appendChild(card);
    });
  }

  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => selectCategory(btn.dataset.cat || "All"));
  });

  const modal = document.getElementById("order-modal");
  const paySelect = document.getElementById("cust-payment");
  const payPreview = document.getElementById("modal-pay-info");
  const closeModalBtn = document.getElementById("close-modal");
  const orderForm = document.getElementById("website-order-form");
  let selectedItem = null;

  function updatePayPreview() {
    if (!payPreview) return;
    payPreview.textContent = "Pay in cash upon delivery.";
  }

  function openOrderModal(item) {
    if (!modal) return;
    selectedItem = item;
    const mTitle = document.getElementById("modal-item-title");
    const mPrice = document.getElementById("modal-item-price");
    if (mTitle) mTitle.textContent = item.title || "Place Order";
    if (mPrice) mPrice.textContent = item.price ? `Price: PKR ${item.price}` : "";
    updatePayPreview();
    modal.classList.add("open");
  }

  if (paySelect) paySelect.addEventListener("change", updatePayPreview);
  if (closeModalBtn && modal) {
    closeModalBtn.addEventListener("click", () => modal.classList.remove("open"));
  }

  if (orderForm) {
    orderForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const nameEl = document.getElementById("cust-name");
      const phoneEl = document.getElementById("cust-phone");
      const addrEl = document.getElementById("cust-address");
      const name = nameEl ? nameEl.value.trim() : "";
      const phone = phoneEl ? phoneEl.value.trim() : "";
      const address = addrEl ? addrEl.value.trim() : "";
      const payment = paySelect ? paySelect.value : "Cash on Delivery";
      const itemTitle = selectedItem && selectedItem.title ? selectedItem.title : "";
      const itemPrice = selectedItem && selectedItem.price ? `PKR ${selectedItem.price}` : "";

      const summary = `New Website Order - KISWAH\nOutfit: ${itemTitle} (${itemPrice})\nName: ${name}\nPhone: ${phone}\nAddress: ${address}\nPayment: ${payment}`;
      const waPhone = (settings.whatsapp || "").replace(/\D/g, "");

      if (waPhone) {
        window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(summary)}`, "_blank");
      } else {
        alert("Order recorded:\n\n" + summary);
      }
      if (modal) modal.classList.remove("open");
      e.target.reset();
    });
  }

  renderProducts("All");
})();
