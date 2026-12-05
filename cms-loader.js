(async function () {
  const repo = "kiswahsofficial-hub/Kiswah";
  const box = document.getElementById("cms-products");
  let allProducts = [];
  let settings = {
    announcement: "",
    hero_title: "KISWAH",
    hero_subtitle: "",
    hero_image: "",
    whatsapp: "",
    jazzcash: "",
    easypaisa: "",
    bank_account: "",
    footer_note: "KISWAH"
  };

  function parseSimpleYaml(text) {
    const obj = {};
    text.split("\n").forEach((line) => {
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

  // 1. Load Store Settings & Payment Details
  try {
    const sRes = await fetch(`https://api.github.com/repos/${repo}/contents/content/settings.yml`);
    if (sRes.ok) {
      const sJson = await sRes.json();
      const sText = await (await fetch(sJson.download_url)).text();
      settings = { ...settings, ...parseSimpleYaml(sText) };
    }
  } catch (e) {}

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

  if (settings.jazzcash) document.getElementById("pay-jazzcash").textContent = settings.jazzcash;
  if (settings.easypaisa) document.getElementById("pay-easypaisa").textContent = settings.easypaisa;
  if (settings.bank_account) document.getElementById("pay-bank").textContent = settings.bank_account;
  if (settings.footer_note) document.getElementById("cms-footer").textContent = settings.footer_note;

  // 2. Load CMS Products
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/contents/products`);
    if (res.ok) {
      const files = await res.json();
      for (const file of files) {
        if (!file.name.endsWith(".md")) continue;
        const raw = await (await fetch(file.download_url)).text();
        allProducts.push(parseSimpleYaml(raw));
      }
    }
  } catch (e) {
    console.error("Failed to load products", e);
  }

  function renderProducts(category) {
    if (!box) return;
    box.innerHTML = "";
    const filtered = category === "All"
      ? allProducts
      : allProducts.filter((p) => (p.category || "").toLowerCase() === category.toLowerCase());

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

      card.querySelector(".btn-order").addEventListener("click", () => openOrderModal(item));
      box.appendChild(card);
    });
  }

  // 3. Category Filter Buttons
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderProducts(btn.dataset.cat);
    });
  });

  // 4. Online Website Order Modal + Payment Details Preview
  const modal = document.getElementById("order-modal");
  const paySelect = document.getElementById("cust-payment");
  const payPreview = document.getElementById("modal-pay-info");
  let selectedItem = null;

  function updatePayPreview() {
    const method = paySelect.value;
    if (method === "JazzCash") {
      payPreview.textContent = settings.jazzcash ? `Send payment to JazzCash: ${settings.jazzcash}` : "JazzCash details not set in CMS yet.";
    } else if (method === "EasyPaisa") {
      payPreview.textContent = settings.easypaisa ? `Send payment to EasyPaisa: ${settings.easypaisa}` : "EasyPaisa details not set in CMS yet.";
    } else if (method === "Bank Transfer") {
      payPreview.textContent = settings.bank_account ? `Transfer to Bank Account: ${settings.bank_account}` : "Bank details not set in CMS yet.";
    } else {
      payPreview.textContent = "Pay in cash upon delivery.";
    }
  }

  function openOrderModal(item) {
    selectedItem = item;
    document.getElementById("modal-item-title").textContent = item.title || "Place Order";
    document.getElementById("modal-item-price").textContent = item.price ? `Price: PKR ${item.price}` : "";
    updatePayPreview();
    modal.classList.add("open");
  }

  paySelect.addEventListener("change", updatePayPreview);
  document.getElementById("close-modal").addEventListener("click", () => modal.classList.remove("open"));

  document.getElementById("website-order-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("cust-name").value.trim();
    const phone = document.getElementById("cust-phone").value.trim();
    const address = document.getElementById("cust-address").value.trim();
    const payment = paySelect.value;
    const itemTitle = selectedItem ? selectedItem.title : "";
    const itemPrice = selectedItem && selectedItem.price ? `PKR ${selectedItem.price}` : "";

    const summary = `New Website Order - KISWAH\nOutfit: ${itemTitle} (${itemPrice})\nName: ${name}\nPhone: ${phone}\nAddress: ${address}\nPayment: ${payment}`;
    const waPhone = (settings.whatsapp || "").replace(/\D/g, "");

    if (waPhone) {
      window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(summary)}`, "_blank");
    } else {
      alert("Order recorded:\n\n" + summary);
    }
    modal.classList.remove("open");
    e.target.reset();
  });

  renderProducts("All");
})();
