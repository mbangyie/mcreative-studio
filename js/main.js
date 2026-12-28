// =========================================================================
// M. CREATIVE OFFICIAL WEBSITE — INTERACTIVE & OWNER MANAGEMENT ENGINE
// =========================================================================

const DRAFT_STORAGE_KEY = "mc_web_owner_draft_v2";
const OWNER_SESSION_KEY = "mc_owner_unlocked_v1";

const DEFAULT_CONFIG = Object.assign({}, window.MCREATIVE_CONFIG || {});
const DEFAULT_CATALOG = Array.isArray(window.MCREATIVE_CATALOG)
  ? window.MCREATIVE_CATALOG.map((item) => Object.assign({}, item, { specs: [...(item.specs || [])] }))
  : [];

let activeCategory = "all";
let siteConfig = Object.assign({}, DEFAULT_CONFIG);
let catalogItems = DEFAULT_CATALOG.map((item) => Object.assign({}, item, { specs: [...(item.specs || [])] }));
let pendingUploadDataUrl = "";
let hasLocalDraft = false;

// === Toast Notification ===
function showToast(message, type = "info") {
  const wrap = document.getElementById("toastContainer");
  if (!wrap) return;
  const el = document.createElement("div");
  el.className = "toast " + type;
  el.textContent = message;
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(8px)";
    el.style.transition = "all 0.2s ease";
    setTimeout(() => el.remove(), 220);
  }, 3200);
}

// === Draft Persistence (Owner Browser Auto-Save) ===
function loadLocalDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.config && Array.isArray(parsed.catalog)) {
      siteConfig = Object.assign({}, DEFAULT_CONFIG, parsed.config, {
        socials: Object.assign({}, DEFAULT_CONFIG.socials || {}, (parsed.config && parsed.config.socials) || {})
      });
      catalogItems = parsed.catalog;
      hasLocalDraft = true;
    }
  } catch (err) {
    console.warn("Gagal memuat draf lokal:", err);
  }
}

function saveLocalDraft() {
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({
      savedAt: new Date().toISOString(),
      config: siteConfig,
      catalog: catalogItems
    }));
    hasLocalDraft = true;
    updateDraftStatusUi();
  } catch (err) {
    showToast("Penyimpanan browser penuh. Segera unduh file js/catalog.js!", "error");
  }
}

function updateDraftStatusUi() {
  const el = document.getElementById("draftStatusText");
  if (!el) return;
  if (hasLocalDraft) {
    el.innerHTML = "Status draf: <strong style='color:#10b981;'>Ada perubahan lokal tersimpan di browser ini</strong> — jangan lupa unduh <code>js/catalog.js</code> untuk publish ke Netlify.";
  } else {
    el.textContent = "Status draf: memakai data bawaan file js/catalog.js.";
  }
}

function resetLocalDraft() {
  if (!confirm("Reset semua perubahan draf di browser ini dan kembali ke isi file js/catalog.js?")) return;
  localStorage.removeItem(DRAFT_STORAGE_KEY);
  hasLocalDraft = false;
  siteConfig = Object.assign({}, DEFAULT_CONFIG, { socials: Object.assign({}, DEFAULT_CONFIG.socials || {}) });
  catalogItems = DEFAULT_CATALOG.map((item) => Object.assign({}, item, { specs: [...(item.specs || [])] }));
  applySiteConfig();
  renderCategories();
  renderCatalog();
  populateAdminFields();
  renderAdminCatalogList();
  updateDraftStatusUi();
  showToast("Draf browser direset ke data bawaan catalog.js.", "success");
}

// === Helpers ===
function buildWaLink(message) {
  const num = String(siteConfig.whatsappNumber || "6281230555445").replace(/[^0-9]/g, "");
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}

function getWorkshopAddress() {
  return siteConfig.address || siteConfig.location || "Dusun Pondok Kelor, Desa Torjek, Kec. Kangayan, Kab. Sumenep, Jawa Timur, Indonesia";
}

function getMapsUrls() {
  const lat = parseFloat(siteConfig.mapsLat);
  const lng = parseFloat(siteConfig.mapsLng);
  const zoom = Math.min(20, Math.max(10, parseInt(siteConfig.mapsZoom, 10) || 15));
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);
  const addr = getWorkshopAddress();
  const brand = siteConfig.brandName || "M. Creative";

  const embedUrl = hasCoords
    ? `https://maps.google.com/maps?q=${lat},${lng}+(${encodeURIComponent(brand + " - " + addr)})&hl=id&z=${zoom}&output=embed`
    : `https://maps.google.com/maps?q=${encodeURIComponent(addr)}&hl=id&z=${zoom}&output=embed`;

  const openUrl = (siteConfig.mapsShareUrl && siteConfig.mapsShareUrl.trim())
    ? siteConfig.mapsShareUrl.trim()
    : (hasCoords
      ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}`);

  const directionsUrl = hasCoords
    ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(addr)}`;

  return { embedUrl, openUrl, directionsUrl, coordsText: hasCoords ? `${lat}, ${lng}` : "Otomatis dari Alamat" };
}

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatRp(n) {
  return "Rp " + Math.round(n || 0).toLocaleString("id-ID");
}

function isValidExternalUrl(url) {
  const s = String(url || "").trim();
  return /^https?:\/\/.+/i.test(s) && !/^https?:\/\/(www\.)?(shopee\.co\.id|tokopedia\.com|instagram\.com|youtube\.com)\/?$/i.test(s);
}

// === Apply Config Across Entire Website ===
function applySiteConfig() {
  const brand = siteConfig.brandName || "M. CREATIVE";
  const studio = siteConfig.ownerStudio || "MBANG STUDIO";
  const tagline = siteConfig.tagline || "CNC • 3D Print • Smart Machines • Software";
  const address = getWorkshopAddress();
  const serviceArea = siteConfig.serviceArea || "Melayani Pesanan Lokal & Pengiriman Seluruh Indonesia";
  const hours = siteConfig.workHours || "Senin – Sabtu • 08.00 – 20.00 WIB";
  const waDisplay = siteConfig.whatsappDisplay || siteConfig.whatsappNumber || "0812-3055-5445";

  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

  setTxt("navBrandName", brand);
  setTxt("navBrandTagline", tagline);
  setTxt("heroOwnerText", `${brand} (${studio})`);
  setTxt("footerBrandName", brand);
  setTxt("footerStudioSub", `Powered by ${studio}`);
  setTxt("footerCopyrightBrand", `${brand} (${studio})`);
  setTxt("mapBrandHeading", `${brand} (${studio})`);

  const defaultMsg = `Halo ${brand}, saya ingin konsultasi pesanan karya CNC / mesin / aplikasi.`;
  const waUrl = buildWaLink(defaultMsg);
  ["heroWaBtn", "chatHeaderWaLink", "footerWaBtn"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.href = waUrl;
  });

  setTxt("contactWaText", waDisplay);
  const emailEl = document.getElementById("contactEmailLink");
  if (emailEl && siteConfig.email) {
    emailEl.textContent = siteConfig.email;
    emailEl.href = "mailto:" + siteConfig.email;
  }
  setTxt("contactLocText", address);
  setTxt("contactServiceAreaText", serviceArea);
  setTxt("contactHoursText", hours);

  // Location & Google Maps Section
  const maps = getMapsUrls();
  setTxt("mapAddressDisplay", address);
  setTxt("footerAddressText", address);
  setTxt("mapCoordsDisplay", maps.coordsText);
  setTxt("mapHoursDisplay", hours);
  setTxt("mapServiceAreaDisplay", serviceArea);

  const openMapBtn = document.getElementById("btnOpenGoogleMaps");
  const dirMapBtn = document.getElementById("btnDirectionsMaps");
  const mapFrame = document.getElementById("workshopMapFrame");
  if (openMapBtn) openMapBtn.href = maps.openUrl;
  if (dirMapBtn) dirMapBtn.href = maps.directionsUrl;
  if (mapFrame && mapFrame.dataset.loadedSrc !== maps.embedUrl) {
    mapFrame.src = maps.embedUrl;
    mapFrame.dataset.loadedSrc = maps.embedUrl;
  }

  // Social & Marketplace Links (hide blank/placeholder links cleanly)
  const socials = siteConfig.socials || {};
  const socialMap = [
    ["linkShopee", socials.shopee],
    ["linkTokopedia", socials.tokopedia],
    ["linkInstagram", socials.instagram],
    ["linkYoutube", socials.youtube]
  ];
  socialMap.forEach(([id, url]) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (isValidExternalUrl(url)) {
      el.href = url.trim();
      el.style.display = "inline-flex";
    } else {
      el.style.display = "none";
    }
  });
}

// === Category Filters & Catalog Rendering ===
function renderCategories() {
  const wrap = document.getElementById("categoryFilters");
  const cats = window.MCREATIVE_CATEGORIES || [];
  wrap.innerHTML = cats.map((c) =>
    `<button type="button" class="filter-btn ${c.id === activeCategory ? "active" : ""}" onclick="filterByCategory('${esc(c.id)}')">${esc(c.label)}</button>`
  ).join("");
}

function filterByCategory(catId) {
  activeCategory = catId;
  renderCategories();
  renderCatalog();
}

function renderCatalog() {
  const q = (document.getElementById("catalogSearch").value || "").trim().toLowerCase();
  const grid = document.getElementById("catalogGrid");
  const countBadge = document.getElementById("heroCatalogCount");
  const statusEl = document.getElementById("catalogStatus");

  if (countBadge) countBadge.textContent = `${catalogItems.length}+`;

  const filtered = catalogItems.filter((item) => {
    const matchCat = activeCategory === "all" || item.category === activeCategory;
    const hay = `${item.title} ${item.categoryLabel} ${item.material} ${item.machine} ${item.shortDesc}`.toLowerCase();
    const matchQ = !q || hay.includes(q);
    return matchCat && matchQ;
  });

  if (statusEl) {
    statusEl.textContent = `Menampilkan ${filtered.length} dari ${catalogItems.length} karya & layanan`;
  }

  if (!filtered.length) {
    grid.innerHTML = `<div class="glass-panel" style="grid-column:1/-1; text-align:center;">
      <h3 style="margin:0 0 6px;">Karya tidak ditemukan</h3>
      <p style="margin:0 0 12px; color:var(--muted);">Coba kata kunci lain atau tampilkan semua kategori.</p>
      <button type="button" class="btn btn-sm btn-primary" onclick="document.getElementById('catalogSearch').value='';filterByCategory('all');">Tampilkan Semua Karya</button>
    </div>`;
    return;
  }

  grid.innerHTML = filtered.map((item) => `
      <article class="product-card">
        <div class="product-thumb">
          <img src="${esc(item.image)}" alt="${esc(item.title)}" loading="lazy" />
          ${item.badge ? `<span class="product-badge">${esc(item.badge)}</span>` : ""}
          <span class="product-cat-pill">${esc(item.categoryLabel)}</span>
        </div>
        <div class="product-body">
          <h3 class="product-title">${esc(item.title)}</h3>
          <div class="product-price">${esc(item.price)}</div>
          <p class="product-desc">${esc(item.shortDesc)}</p>
          <div class="product-meta">
            <strong>Bahan:</strong> ${esc(item.material)}
          </div>
          <div class="product-actions">
            <button type="button" class="btn btn-sm" style="flex:1;" onclick="openProductDetail('${esc(item.id)}')">Detail</button>
            <button type="button" class="btn btn-primary btn-sm" style="flex:1;" onclick="askProductAutoChat('${esc(item.id)}')">💬 Tanya Produk</button>
          </div>
        </div>
      </article>
    `).join("");
}

function openProductDetail(id) {
  const item = catalogItems.find((x) => x.id === id);
  if (!item) return;
  document.getElementById("modalBadge").textContent = item.badge || item.categoryLabel;
  document.getElementById("modalTitle").textContent = item.title;
  document.getElementById("modalPrice").textContent = item.price;
  const modalImg = document.getElementById("modalImage");
  modalImg.src = item.image;
  modalImg.alt = item.title;
  document.getElementById("modalDesc").textContent = item.shortDesc;
  document.getElementById("modalMaterial").textContent = item.material;
  document.getElementById("modalMachine").textContent = item.machine;
  document.getElementById("modalSpecs").innerHTML = (item.specs || []).map((s) => `<li>${esc(s)}</li>`).join("");
  document.getElementById("modalWaBtn").href = buildWaLink(
    `Halo ${siteConfig.brandName || "M. Creative"}, saya ingin memesan *${item.title}* (${item.price}).\nBahan: ${item.material}\nMohon informasi detail dan cara ordernya.`
  );
  const autoBtn = document.getElementById("modalAutoChatBtn");
  if (autoBtn) {
    autoBtn.onclick = () => {
      closeModal("productModal");
      askProductAutoChat(item.id);
    };
  }
  openModal("productModal");
}

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add("open");
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove("open");
}

// === Interactive Order Estimator ===
function updateEstimate() {
  const type = document.getElementById("estType").value;
  const len = Math.max(5, parseFloat(document.getElementById("estLength").value) || 30);
  const wid = Math.max(5, parseFloat(document.getElementById("estWidth").value) || 20);
  const weight = Math.max(10, parseFloat(document.getElementById("estWeight").value) || 80);
  const qty = Math.max(1, parseInt(document.getElementById("estQty").value, 10) || 1);
  const addon = parseInt(document.getElementById("estAddon").value, 10) || 0;

  const is3d = type === "3dprint";
  const isTrophy = type === "trophy";
  document.getElementById("estDimRow").style.display = is3d ? "none" : "grid";
  document.getElementById("estWeightRow").style.display = is3d ? "block" : "none";

  let unitPrice = 0;
  let note = "";
  const area = len * wid;

  if (is3d) {
    unitPrice = Math.max(35000, weight * 1500);
    note = `Cetak 3D berat ±${weight} gram • ${qty} pcs`;
  } else if (isTrophy) {
    unitPrice = Math.max(95000, area * 190);
    note = `Trophy/Plakat/Siluet ±${len}×${wid} cm • ${qty} pcs`;
  } else {
    const rates = { akrilik: 180, kaca: 220, marmer: 280, neonbox: 420, plasma: 320 };
    const mins = { akrilik: 45000, kaca: 85000, marmer: 175000, neonbox: 350000, plasma: 150000 };
    unitPrice = Math.max(mins[type] || 50000, area * (rates[type] || 200));
    note = `Ukuran ${len} × ${wid} cm (${area} cm²) • ${qty} pcs`;
  }

  let total = unitPrice * qty;
  if (addon === 45000) total += addon * qty;
  else if (addon === 75000) total += addon;

  if (qty >= 10) {
    total = total * 0.9;
    note += " • Termasuk estimasi diskon partai 10%";
  }

  document.getElementById("estTotalDisplay").textContent = formatRp(total);
  document.getElementById("estDetailNote").textContent = note;
  return { total, note, typeText: document.getElementById("estType").selectedOptions[0].text };
}

document.getElementById("btnSendEstimateWa").addEventListener("click", () => {
  const est = updateEstimate();
  const msg = `Halo ${siteConfig.brandName || "M. Creative"}, saya ingin order/konsultasi berdasarkan simulasi website:\n` +
    `• Layanan: ${est.typeText}\n` +
    `• Rincian: ${est.note}\n` +
    `• Estimasi Awal: ${formatRp(est.total)}\n\nMohon info konfirmasi harga & jadwal pengerjaannya.`;
  window.open(buildWaLink(msg), "_blank", "noopener");
});

document.getElementById("btnSubmitOrder").addEventListener("click", () => {
  const name = (document.getElementById("ordName").value || "").trim() || "Pelanggan Website";
  const cat = document.getElementById("ordCategory").value;
  const notes = (document.getElementById("ordNotes").value || "").trim();
  if (!notes) {
    showToast("Mohon tulis detail singkat pesanan atau pertanyaan Anda terlebih dahulu.", "error");
    document.getElementById("ordNotes").focus();
    return;
  }
  const msg = `Halo ${siteConfig.brandName || "M. Creative"}, saya *${name}* ingin konsultasi pesanan custom:\n` +
    `• Kategori: ${cat}\n` +
    `• Detail: ${notes}`;
  window.open(buildWaLink(msg), "_blank", "noopener");
});

// Copy Workshop Address
document.getElementById("btnCopyAddress").addEventListener("click", async () => {
  const addr = getWorkshopAddress();
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(addr);
    } else {
      const ta = document.createElement("textarea");
      ta.value = addr;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    showToast("Alamat workshop berhasil disalin!", "success");
  } catch {
    showToast("Gagal menyalin otomatis. Silakan salin alamat dari layar.", "error");
  }
});

// === Owner PIN Gate & Full Control Panel ===
function requestOwnerPanel() {
  if (sessionStorage.getItem(OWNER_SESSION_KEY) === "1") {
    openOwnerPanel();
    return;
  }
  const inp = document.getElementById("ownerPinInput");
  const err = document.getElementById("ownerPinError");
  if (inp) inp.value = "";
  if (err) err.style.display = "none";
  openModal("pinModal");
  setTimeout(() => { if (inp) inp.focus(); }, 100);
}

function verifyOwnerPin() {
  const entered = (document.getElementById("ownerPinInput").value || "").trim();
  const expected = String(siteConfig.ownerPin || "123456").trim();
  const err = document.getElementById("ownerPinError");
  if (entered === expected) {
    sessionStorage.setItem(OWNER_SESSION_KEY, "1");
    closeModal("pinModal");
    openOwnerPanel();
    showToast("Selamat datang di Panel Pengaturan Pemilik!", "success");
  } else {
    if (err) err.style.display = "block";
    document.getElementById("ownerPinInput").select();
  }
}

function lockOwnerSession() {
  sessionStorage.removeItem(OWNER_SESSION_KEY);
  closeModal("adminModal");
  showToast("Panel Pemilik telah dikunci.", "info");
}

function openOwnerPanel() {
  populateAdminFields();
  renderAdminCatalogList();
  updateDraftStatusUi();
  switchAdminTab("profile");
  openModal("adminModal");
}

function switchAdminTab(tabName) {
  document.querySelectorAll(".admin-tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tabName);
  });
  document.querySelectorAll(".admin-pane").forEach((p) => {
    p.classList.toggle("active", p.id === "adminPane-" + tabName);
  });
}

function populateAdminFields() {
  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val != null ? String(val) : ""; };
  setVal("admBrandName", siteConfig.brandName || "M. CREATIVE");
  setVal("admOwnerStudio", siteConfig.ownerStudio || "MBANG STUDIO");
  setVal("admWaNum", siteConfig.whatsappNumber || "");
  setVal("admWaDisp", siteConfig.whatsappDisplay || "");
  setVal("admEmail", siteConfig.email || "");
  setVal("admHours", siteConfig.workHours || "");
  setVal("admAddress", getWorkshopAddress());
  setVal("admServiceArea", siteConfig.serviceArea || "");
  setVal("admMapsLat", siteConfig.mapsLat != null ? siteConfig.mapsLat : "");
  setVal("admMapsLng", siteConfig.mapsLng != null ? siteConfig.mapsLng : "");
  setVal("admMapsZoom", siteConfig.mapsZoom || 15);
  setVal("admMapsShareUrl", siteConfig.mapsShareUrl || "");
  setVal("admShopee", (siteConfig.socials && siteConfig.socials.shopee) || "");
  setVal("admTokopedia", (siteConfig.socials && siteConfig.socials.tokopedia) || "");
  setVal("admInstagram", (siteConfig.socials && siteConfig.socials.instagram) || "");
  setVal("admYoutube", (siteConfig.socials && siteConfig.socials.youtube) || "");
  setVal("admAutoChatNotice", siteConfig.autoChatNotice || "");
}

function applyAdminConfig() {
  const getVal = (id) => (document.getElementById(id).value || "").trim();
  siteConfig.brandName = getVal("admBrandName") || siteConfig.brandName;
  siteConfig.ownerStudio = getVal("admOwnerStudio") || siteConfig.ownerStudio;
  siteConfig.whatsappNumber = getVal("admWaNum").replace(/[^0-9]/g, "") || siteConfig.whatsappNumber;
  siteConfig.whatsappDisplay = getVal("admWaDisp") || siteConfig.whatsappDisplay;
  siteConfig.email = getVal("admEmail") || siteConfig.email;
  siteConfig.workHours = getVal("admHours") || siteConfig.workHours;
  siteConfig.address = getVal("admAddress") || getWorkshopAddress();
  siteConfig.location = siteConfig.address;
  siteConfig.mapsQuery = siteConfig.address;
  siteConfig.serviceArea = getVal("admServiceArea") || siteConfig.serviceArea;

  const latRaw = parseFloat(getVal("admMapsLat").replace(",", "."));
  const lngRaw = parseFloat(getVal("admMapsLng").replace(",", "."));
  siteConfig.mapsLat = Number.isFinite(latRaw) ? latRaw : null;
  siteConfig.mapsLng = Number.isFinite(lngRaw) ? lngRaw : null;
  siteConfig.mapsZoom = Math.min(20, Math.max(10, parseInt(getVal("admMapsZoom"), 10) || 15));
  siteConfig.mapsShareUrl = getVal("admMapsShareUrl");

  siteConfig.socials = {
    shopee: getVal("admShopee"),
    tokopedia: getVal("admTokopedia"),
    instagram: getVal("admInstagram"),
    youtube: getVal("admYoutube")
  };

  saveLocalDraft();
  applySiteConfig();
  renderCatalog();
  showToast("Profil, kontak & Google Maps diperbarui!", "success");
}

function saveAutoChatSettings() {
  siteConfig.autoChatNotice = (document.getElementById("admAutoChatNotice").value || "").trim();
  saveLocalDraft();
  showToast("Pesan chat otomatis berhasil disimpan!", "success");
}

function changeOwnerPin() {
  const p1 = (document.getElementById("admNewPin").value || "").trim();
  const p2 = (document.getElementById("admConfirmPin").value || "").trim();
  if (p1.length < 4) {
    showToast("PIN baru minimal 4 karakter.", "error");
    return;
  }
  if (p1 !== p2) {
    showToast("Konfirmasi PIN baru tidak cocok.", "error");
    return;
  }
  siteConfig.ownerPin = p1;
  document.getElementById("admNewPin").value = "";
  document.getElementById("admConfirmPin").value = "";
  saveLocalDraft();
  showToast("PIN Pemilik diperbarui! Unduh js/catalog.js agar permanen di Netlify.", "success");
}

// === Image Compression for Uploaded Catalog Photos ===
function compressImageFile(file, maxDim = 960, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("File bukan gambar yang valid."));
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

document.getElementById("newItemImageFile").addEventListener("change", async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    pendingUploadDataUrl = await compressImageFile(file, 960, 0.82);
    const prev = document.getElementById("newItemImagePreview");
    if (prev) {
      prev.src = pendingUploadDataUrl;
      prev.style.display = "block";
    }
    showToast("Foto berhasil dikompres ringan & siap disimpan!", "success");
  } catch (err) {
    showToast(err.message || "Gagal memproses gambar.", "error");
  }
});

// === Catalog CRUD inside Owner Panel ===
function renderAdminCatalogList() {
  const wrap = document.getElementById("adminCatalogList");
  const countEl = document.getElementById("adminCatCount");
  if (countEl) countEl.textContent = String(catalogItems.length);
  if (!wrap) return;

  if (!catalogItems.length) {
    wrap.innerHTML = `<div style="font-size:13px; color:var(--muted); padding:10px;">Belum ada produk di katalog.</div>`;
    return;
  }

  wrap.innerHTML = catalogItems.map((item, idx) => `
    <div class="admin-cat-row">
      <img src="${esc(item.image)}" alt="${esc(item.title)}" />
      <div class="admin-cat-info">
        <strong>${esc(item.title)}</strong>
        <span>${esc(item.categoryLabel)} • ${esc(item.price)}</span>
      </div>
      <div class="admin-cat-actions">
        <button type="button" class="btn btn-sm" title="Naikkan urutan" onclick="moveCatalogItem('${esc(item.id)}', -1)" ${idx === 0 ? "disabled" : ""}>▲</button>
        <button type="button" class="btn btn-sm" title="Turunkan urutan" onclick="moveCatalogItem('${esc(item.id)}', 1)" ${idx === catalogItems.length - 1 ? "disabled" : ""}>▼</button>
        <button type="button" class="btn btn-sm" onclick="editCatalogItem('${esc(item.id)}')">✏ Edit</button>
        <button type="button" class="btn btn-danger btn-sm" onclick="deleteCatalogItem('${esc(item.id)}')">🗑</button>
      </div>
    </div>
  `).join("");
}

function resetCatalogForm() {
  document.getElementById("editItemId").value = "";
  document.getElementById("newItemTitle").value = "";
  document.getElementById("newItemCat").value = "grafir";
  document.getElementById("newItemPrice").value = "";
  document.getElementById("newItemBadge").value = "";
  document.getElementById("newItemMaterial").value = "";
  document.getElementById("newItemMachine").value = "";
  document.getElementById("newItemDesc").value = "";
  document.getElementById("newItemSpecs").value = "";
  document.getElementById("newItemImageFile").value = "";
  const prev = document.getElementById("newItemImagePreview");
  if (prev) { prev.src = ""; prev.style.display = "none"; }
  pendingUploadDataUrl = "";
  document.getElementById("catalogFormHeading").textContent = "+ Tambah Karya Baru ke Katalog";
  document.getElementById("btnSaveCatalogItem").textContent = "+ Tambahkan ke Katalog";
  document.getElementById("btnCancelEditItem").style.display = "none";
}

function editCatalogItem(id) {
  const item = catalogItems.find((x) => x.id === id);
  if (!item) return;
  document.getElementById("editItemId").value = item.id;
  document.getElementById("newItemTitle").value = item.title || "";
  document.getElementById("newItemCat").value = item.category || "grafir";
  document.getElementById("newItemPrice").value = item.price || "";
  document.getElementById("newItemBadge").value = item.badge || "";
  document.getElementById("newItemMaterial").value = item.material || "";
  document.getElementById("newItemMachine").value = item.machine || "";
  document.getElementById("newItemDesc").value = item.shortDesc || "";
  document.getElementById("newItemSpecs").value = (item.specs || []).join("\n");
  document.getElementById("newItemImageFile").value = "";
  pendingUploadDataUrl = "";
  const prev = document.getElementById("newItemImagePreview");
  if (prev && item.image) {
    prev.src = item.image;
    prev.style.display = "block";
  }
  document.getElementById("catalogFormHeading").textContent = "✏ Edit Produk: " + item.title;
  document.getElementById("btnSaveCatalogItem").textContent = "💾 Simpan Edit Produk";
  document.getElementById("btnCancelEditItem").style.display = "inline-flex";
  document.getElementById("newItemTitle").focus();
}

function saveCatalogItem() {
  const editId = document.getElementById("editItemId").value.trim();
  const title = document.getElementById("newItemTitle").value.trim();
  const cat = document.getElementById("newItemCat").value;
  const price = document.getElementById("newItemPrice").value.trim() || "Hubungi Kami";
  const badge = document.getElementById("newItemBadge").value.trim() || "Terbaru";
  const material = document.getElementById("newItemMaterial").value.trim() || "Custom Pilihan";
  const machine = document.getElementById("newItemMachine").value.trim() || "CNC & Studio M. Creative";
  const desc = document.getElementById("newItemDesc").value.trim() || "Karya presisi buatan M. Creative.";
  const specsRaw = (document.getElementById("newItemSpecs").value || "").split("\n").map((s) => s.trim()).filter(Boolean);
  const specs = specsRaw.length ? specsRaw : ["Dikerjakan presisi oleh M. Creative (MBANG STUDIO)", "Bisa custom ukuran, bahan, & desain"];

  if (!title) {
    showToast("Masukkan nama karya / produk terlebih dahulu.", "error");
    document.getElementById("newItemTitle").focus();
    return;
  }

  const catObj = (window.MCREATIVE_CATEGORIES || []).find((c) => c.id === cat);
  const categoryLabel = catObj ? catObj.label : "Karya Custom";

  if (editId) {
    const idx = catalogItems.findIndex((x) => x.id === editId);
    if (idx !== -1) {
      const existing = catalogItems[idx];
      catalogItems[idx] = Object.assign({}, existing, {
        title,
        category: cat,
        categoryLabel,
        badge,
        image: pendingUploadDataUrl || existing.image,
        price,
        material,
        machine,
        shortDesc: desc,
        specs
      });
      showToast(`Produk "${title}" berhasil diperbarui!`, "success");
    }
  } else {
    catalogItems.unshift({
      id: "karya-" + Date.now(),
      title,
      category: cat,
      categoryLabel,
      badge,
      image: pendingUploadDataUrl || "assets/images/hero_cnc.jpg",
      price,
      material,
      machine,
      shortDesc: desc,
      specs
    });
    activeCategory = "all";
    showToast(`Karya "${title}" berhasil ditambahkan ke katalog!`, "success");
  }

  resetCatalogForm();
  saveLocalDraft();
  renderCategories();
  renderCatalog();
  renderAdminCatalogList();
}

function deleteCatalogItem(id) {
  const item = catalogItems.find((x) => x.id === id);
  if (!item) return;
  if (!confirm(`Hapus "${item.title}" dari katalog?`)) return;
  catalogItems = catalogItems.filter((x) => x.id !== id);
  if (document.getElementById("editItemId").value === id) resetCatalogForm();
  saveLocalDraft();
  renderCatalog();
  renderAdminCatalogList();
  showToast(`"${item.title}" dihapus dari katalog.`, "info");
}

function moveCatalogItem(id, delta) {
  const idx = catalogItems.findIndex((x) => x.id === id);
  const target = idx + delta;
  if (idx < 0 || target < 0 || target >= catalogItems.length) return;
  const tmp = catalogItems[idx];
  catalogItems[idx] = catalogItems[target];
  catalogItems[target] = tmp;
  saveLocalDraft();
  renderCatalog();
  renderAdminCatalogList();
}

// === Export / Download / Import ===
function triggerFileDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadCatalogJs() {
  const content =
    "// Generated by M. Creative Website Owner Panel\n" +
    "window.MCREATIVE_CONFIG = " + JSON.stringify(siteConfig, null, 2) + ";\n\n" +
    "window.MCREATIVE_CATEGORIES = " + JSON.stringify(window.MCREATIVE_CATEGORIES || [], null, 2) + ";\n\n" +
    "window.MCREATIVE_CATALOG = " + JSON.stringify(catalogItems, null, 2) + ";\n";
  triggerFileDownload("catalog.js", content, "application/javascript;charset=utf-8");
  showToast("File catalog.js diunduh! Timpa js/catalog.js lalu upload ke Netlify.", "success");
}

function exportBackupJson() {
  const payload = JSON.stringify({
    exportedAt: new Date().toISOString(),
    config: siteConfig,
    catalog: catalogItems
  }, null, 2);
  triggerFileDownload("mcreative-website-backup.json", payload, "application/json;charset=utf-8");
  showToast("Backup JSON berhasil diunduh!", "success");
}

function importBackupJson(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result));
      if (!data || !data.config || !Array.isArray(data.catalog)) {
        throw new Error("Format file backup tidak valid.");
      }
      siteConfig = Object.assign({}, DEFAULT_CONFIG, data.config);
      catalogItems = data.catalog;
      saveLocalDraft();
      applySiteConfig();
      renderCategories();
      renderCatalog();
      populateAdminFields();
      renderAdminCatalogList();
      showToast("Backup JSON berhasil dipulihkan!", "success");
    } catch (err) {
      showToast(err.message || "Gagal mengimpor backup.", "error");
    }
    event.target.value = "";
  };
  reader.readAsText(file);
}

// === Owner Triggers (Footer Button, URL #owner, & 5x Click on Logo) ===
document.getElementById("openAdminBtn").addEventListener("click", requestOwnerPanel);

let logoTapCount = 0;
let logoTapTimer = null;
document.getElementById("navBrandLink").addEventListener("click", () => {
  logoTapCount++;
  clearTimeout(logoTapTimer);
  if (logoTapCount >= 5) {
    logoTapCount = 0;
    requestOwnerPanel();
  } else {
    logoTapTimer = setTimeout(() => { logoTapCount = 0; }, 2200);
  }
});

// === Theme Toggle, FAQ Accordion, Mobile Menu, Scroll-Top & Listeners ===
document.getElementById("themeToggleBtn").addEventListener("click", () => {
  const isLight = document.body.classList.toggle("light-theme");
  document.getElementById("themeToggleBtn").textContent = isLight ? "🌙" : "☀";
  localStorage.setItem("mc_web_theme", isLight ? "light" : "dark");
});

const mobileMenuBtn = document.getElementById("mobileMenuBtn");
const navLinksEl = document.getElementById("navLinks");
mobileMenuBtn.addEventListener("click", () => {
  const isOpen = navLinksEl.classList.toggle("mobile-open");
  mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
});

// Auto-close mobile nav when clicking a link
navLinksEl.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinksEl.classList.remove("mobile-open");
    mobileMenuBtn.setAttribute("aria-expanded", "false");
  });
});

document.querySelectorAll(".faq-q").forEach((btn) => {
  btn.addEventListener("click", () => {
    const isOpen = btn.parentElement.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(isOpen));
  });
});

["estType", "estLength", "estWidth", "estWeight", "estQty", "estAddon"].forEach((id) => {
  const el = document.getElementById(id);
  el.addEventListener("input", updateEstimate);
  el.addEventListener("change", updateEstimate);
});

document.getElementById("catalogSearch").addEventListener("input", renderCatalog);

// Scroll-to-Top button
const scrollTopBtn = document.getElementById("scrollTopBtn");
window.addEventListener("scroll", () => {
  if (scrollTopBtn) scrollTopBtn.classList.toggle("visible", window.scrollY > 420);
}, { passive: true });

if (scrollTopBtn) {
  scrollTopBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}

// Close modals on backdrop click or Escape key
document.querySelectorAll(".modal-backdrop").forEach((bg) => {
  bg.addEventListener("click", (e) => {
    if (e.target === bg) bg.classList.remove("open");
  });
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.querySelectorAll(".modal-backdrop.open").forEach((m) => m.classList.remove("open"));
    toggleAutoChat(false);
  }
});

// === 24/7 Smart Auto-Reply Website Chat Engine ===
let autoChatBooted = false;

function toggleAutoChat(forceState) {
  const widget = document.getElementById("autoChatWidget");
  const shouldOpen = typeof forceState === "boolean" ? forceState : !widget.classList.contains("open");
  widget.classList.toggle("open", shouldOpen);
  if (shouldOpen && !autoChatBooted) {
    autoChatBooted = true;
    const noticeText = siteConfig.autoChatNotice || "Saat ini galeri foto & katalog produk masih dilengkapi bertahap, namun seluruh layanan CNC, Grafir, Neon Box, 3D Print, Mesin CNC & Software sudah aktif menerima pesanan custom!";
    appendChatBubble(
      "bot",
      `Halo! Selamat datang di <strong>${esc(siteConfig.brandName || "M. Creative")} (${esc(siteConfig.ownerStudio || "MBANG STUDIO")})</strong> 👋<br/><br/>` +
      `${esc(noticeText)}<br/><br/>` +
      `Silakan pilih topik cepat di bawah atau ketik produk / alamat yang ingin Anda tanyakan.`,
      `Halo ${siteConfig.brandName || "M. Creative"}, saya ingin konsultasi pesanan dari website.`
    );
  }
  if (shouldOpen) {
    setTimeout(() => {
      const inp = document.getElementById("autoChatInput");
      if (inp) inp.focus();
    }, 120);
  }
}

function appendChatBubble(role, htmlText, waPrefill) {
  const box = document.getElementById("autoChatMessages");
  const div = document.createElement("div");
  div.className = "chat-bubble " + role;
  let inner = htmlText;
  if (role === "bot" && waPrefill) {
    inner += `<div><a class="chat-bubble-wa" href="${buildWaLink(waPrefill)}" target="_blank" rel="noopener">💬 Lanjut ke WhatsApp Admin</a></div>`;
  }
  div.innerHTML = inner;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function generateAutoReply(userMsg, specificItem) {
  const waDisp = esc(siteConfig.whatsappDisplay || siteConfig.whatsappNumber || "0812-3055-5445");
  const noticeMsg = esc(siteConfig.autoChatNotice || "Katalog sampel foto kami sedang dilengkapi bertahap, namun pesanan custom sudah langsung bisa diproses.");
  const notice = `<br/><br/><span style="color:var(--muted); font-size:12px;">ℹ <em>${noticeMsg}</em></span>`;

  if (specificItem) {
    const html =
      `Terima kasih sudah menanyakan <strong>${esc(specificItem.title)}</strong>! ✨<br/><br/>` +
      `• <strong>Estimasi:</strong> ${esc(specificItem.price)}<br/>` +
      `• <strong>Bahan/Media:</strong> ${esc(specificItem.material)}<br/>` +
      `• <strong>Teknologi:</strong> ${esc(specificItem.machine)}<br/><br/>` +
      `Untuk hitungan harga pasti &amp; jadwal pengerjaan, kirimkan <strong>ukuran, jumlah, atau contoh foto/sketsa</strong> ke WhatsApp Admin kami ya!` +
      notice;
    const waText = `Halo ${siteConfig.brandName || "M. Creative"}, saya menanyakan produk *${specificItem.title}* (${specificItem.price}) dari website.\nMohon info ketersediaan, sampel foto terbaru, dan estimasi harganya.`;
    return { html, waText };
  }

  const q = String(userMsg || "").toLowerCase();

  if (q.includes("alamat") || q.includes("lokasi") || q.includes("map") || q.includes("peta") || q.includes("dimana") || q.includes("di mana") || q.includes("sumenep") || q.includes("kangayan") || q.includes("torjek") || q.includes("kangean") || q.includes("kelor") || q.includes("bengkel") || q.includes("workshop")) {
    const maps = getMapsUrls();
    return {
      html:
        `<strong>📍 Lokasi Workshop Resmi M. Creative</strong><br/><br/>` +
        `${esc(getWorkshopAddress())}<br/><br/>` +
        `🕒 <strong>Jam Operasional:</strong> ${esc(siteConfig.workHours || "Senin – Sabtu • 08.00 – 20.00 WIB")}<br/>` +
        `🚚 ${esc(siteConfig.serviceArea || "Melayani pesanan lokal & pengiriman aman ke seluruh Indonesia.")}<br/><br/>` +
        `<a href="${esc(maps.openUrl)}" target="_blank" rel="noopener" style="color:var(--cyan); font-weight:700;">🗺 Buka Titik Lokasi di Google Maps →</a>`,
      waText: `Halo ${siteConfig.brandName || "M. Creative"}, saya ingin menanyakan lokasi workshop / pengiriman dari Kangayan, Sumenep.`
    };
  }

  if (q.includes("papan nama") || q.includes("grafir") || q.includes("kaca") || q.includes("akrilik") || q.includes("marmer") || q.includes("keramik") || q.includes("prasasti") || q.includes("undangan")) {
    return {
      html:
        `<strong>Layanan Papan Nama &amp; Grafir CNC Presisi</strong> ✨<br/><br/>` +
        `Kami mengerjakan custom: <strong>Papan Nama (Akrilik/Kayu/Logam), Grafir Kaca, Akrilik, Marmer, Keramik &amp; Prasasti</strong> — terima satuan maupun partai instansi/UMKM.<br/><br/>` +
        `Kirimkan <strong>bahan, ukuran (cm), dan tulisan/logo</strong> ke WhatsApp Admin agar langsung kami buatkan preview desain &amp; harganya!` + notice,
      waText: `Halo ${siteConfig.brandName || "M. Creative"}, saya ingin tanya tentang Papan Nama / Grafir (${userMsg}).`
    };
  }

  if (q.includes("neon") || q.includes("trophy") || q.includes("piala") || q.includes("plakat") || q.includes("medali") || q.includes("siluet") || q.includes("lampu")) {
    return {
      html:
        `<strong>Neon Box LED, Trophy, Plakat &amp; Photo Siluet</strong> 💡<br/><br/>` +
        `Tersedia <strong>Neon Box / Neon Flex LED</strong> (siap colok listrik, tahan cuaca), <strong>Trophy &amp; Plakat Akrilik/Kayu</strong>, serta <strong>Photo Siluet Lampu LED</strong> untuk kado &amp; dekorasi.<br/><br/>` +
        `Kirimkan logo usaha, foto wajah, atau ukuran yang diinginkan ke WhatsApp Admin kami untuk estimasi cepat!` + notice,
      waText: `Halo ${siteConfig.brandName || "M. Creative"}, saya ingin tanya tentang Neon Box / Trophy / Photo Siluet (${userMsg}).`
    };
  }

  if (q.includes("3d") || q.includes("print") || q.includes("stl") || q.includes("sparepart") || q.includes("casing")) {
    return {
      html:
        `<strong>Jasa Cetak Printer 3D Presisi</strong> 🧊<br/><br/>` +
        `Melayani cetak sparepart mesin, casing mikrokontroler/Arduino/ESP32, miniatur &amp; prototipe dengan bahan <strong>PLA+, PETG, ABS &amp; TPU</strong> (mulai Rp 1.500/gram).<br/><br/>` +
        `Sudah punya file <code>.STL</code> atau baru berupa sketsa? Kirimkan via WhatsApp Admin untuk langsung kami hitung berat &amp; biayanya!` + notice,
      waText: `Halo ${siteConfig.brandName || "M. Creative"}, saya ingin tanya Jasa Cetak Printer 3D (${userMsg}).`
    };
  }

  if (q.includes("mesin") || q.includes("cnc") || q.includes("laser") || q.includes("router") || q.includes("plasma") || q.includes("plotter") || q.includes("inkjet") || q.includes("grbl")) {
    return {
      html:
        `<strong>Rakitan Mesin CNC (Laser, Router, Plasma, Plotter &amp; Inkjet)</strong> ⚙<br/><br/>` +
        `M. Creative merakit mesin CNC siap usaha dengan kontroler terkalibrasi, panduan Bahasa Indonesia, dukungan teknis, serta bonus software <strong>M. Creative Laser Pro</strong> untuk unit laser.<br/><br/>` +
        `Sebutkan <strong>jenis mesin &amp; ukuran area kerja</strong> yang Anda butuhkan ke WhatsApp Admin agar kami kirimkan spesifikasi &amp; penawaran terbaik!` + notice,
      waText: `Halo ${siteConfig.brandName || "M. Creative"}, saya ingin konsultasi Mesin CNC (${userMsg}).`
    };
  }

  if (q.includes("software") || q.includes("aplikasi") || q.includes("app") || q.includes("kit guru") || q.includes("mikrokontroler") || q.includes("arduino") || q.includes("esp32")) {
    return {
      html:
        `<strong>Software M. Creative &amp; Jasa Aplikasi Custom</strong> 💻<br/><br/>` +
        `Tersedia <strong>M. Creative Laser Pro</strong> (GRBL 1.1 offline), <strong>Kit Guru SD Pro / Plotter Sekolah</strong>, serta jasa pembuatan aplikasi Windows/Android &amp; otomasi mikrokontroler custom.<br/><br/>` +
        `Ceritakan kebutuhan aplikasi atau proyek Anda ke WhatsApp Admin untuk konsultasi gratis!` + notice,
      waText: `Halo ${siteConfig.brandName || "M. Creative"}, saya ingin tanya Software / Aplikasi Custom (${userMsg}).`
    };
  }

  if (q.includes("harga") || q.includes("berapa") || q.includes("cara pesan") || q.includes("order") || q.includes("katalog") || q.includes("stok") || q.includes("kirim") || q.includes("ongkir")) {
    return {
      html:
        `<strong>Cara Pesan &amp; Info Katalog M. Creative</strong> 📋<br/><br/>` +
        `1️⃣ Saat ini katalog foto produk memang sedang kami lengkapi secara bertahap.<br/>` +
        `2️⃣ Namun <strong>semua layanan CNC, Grafir, Neon Box, 3D Print, Mesin CNC &amp; Software sudah aktif menerima pesanan custom</strong> (satuan maupun partai).<br/>` +
        `3️⃣ Pengiriman aman ke seluruh Indonesia dari Sumenep, Jawa Timur (opsi packing kayu untuk kaca/marmer/mesin).<br/><br/>` +
        `Anda juga bisa mencoba <strong>Kalkulator Estimasi</strong> di halaman ini atau langsung chat WhatsApp Admin kami!`,
      waText: `Halo ${siteConfig.brandName || "M. Creative"}, saya ingin menanyakan harga / cara pemesanan produk (${userMsg}).`
    };
  }

  return {
    html:
      `Terima kasih atas pertanyaan Anda: <em>"${esc(userMsg)}"</em> 🙏<br/><br/>` +
      `Tim <strong>${esc(siteConfig.brandName || "M. Creative")}</strong> siap melayani pesanan custom Anda (Papan Nama, Grafir Kaca/Akrilik/Marmer/Keramik, Neon Box, Trophy, Photo Siluet, Cetak 3D, Mesin CNC Laser/Router/Plasma, &amp; Software).<br/><br/>` +
      `Klik tombol di bawah agar pesan Anda langsung tersambung ke <strong>WhatsApp Admin (${waDisp})</strong> untuk dibalas lebih detail!`,
    waText: `Halo ${siteConfig.brandName || "M. Creative"}, saya bertanya dari website: ${userMsg}`
  };
}

function sendAutoChat(text, specificItem = null) {
  const clean = String(text || "").trim();
  if (!clean) return;
  toggleAutoChat(true);
  appendChatBubble("user", esc(clean), "");
  const reply = generateAutoReply(clean, specificItem);
  setTimeout(() => {
    appendChatBubble("bot", reply.html, reply.waText);
  }, 320);
}

function submitAutoChatInput() {
  const inp = document.getElementById("autoChatInput");
  const val = (inp.value || "").trim();
  if (!val) return;
  inp.value = "";
  sendAutoChat(val);
}

function askProductAutoChat(productId) {
  const item = catalogItems.find((x) => x.id === productId);
  if (!item) return;
  sendAutoChat(`Halo, saya ingin menanyakan tentang ${item.title}`, item);
}

// === Init ===
loadLocalDraft();
if (localStorage.getItem("mc_web_theme") === "light") {
  document.body.classList.add("light-theme");
  document.getElementById("themeToggleBtn").textContent = "🌙";
}
applySiteConfig();
renderCategories();
renderCatalog();
updateEstimate();

if (window.location.hash === "#owner") {
  setTimeout(requestOwnerPanel, 250);
}
