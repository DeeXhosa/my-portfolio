// TODO: Replace placeholder rates, currency, and WhatsApp number with approved hotel details
const CONFIG = {
  currencyPrefix: "₦", // TODO: Confirm currency symbol
  whatsappNumber: "TODO_WHATSAPP_NUMBER", // digits only, e.g. 2348012345678
  storageKey: "eparagon_prototype_request_v1"
};

const CATEGORIES = [
  {
    id: "standard",
    name: "Standard Suite",
    inventoryCount: 9,
    maxGuests: 2,
    ratePerNight: 12000, // TODO: Set indicative nightly rate (0 shows "Rate on inquiry")
    mediaClass: "suite-media-standard",
    summary: "Comfortable, thoughtfully appointed suite ideal for solo stays or couples. TODO: Add exact bed size and amenities."
  },
  {
    id: "executive",
    name: "Executive Suite",
    inventoryCount: 3,
    maxGuests: 3,
    ratePerNight: 15000, // TODO: Set indicative nightly rate (0 shows "Rate on inquiry")
    mediaClass: "suite-media-executive",
    summary: "Spacious signature suite with extra seating for business travelers or longer stays. TODO: Add exact perks."
  }
];

const state = {
  filter: "all",
  checkin: "",
  checkout: "",
  guests: 2,
  guestName: "",
  addonRestaurant: false,
  addonLounge: false,
  selections: {}
};

const els = {
  suitesGrid: document.getElementById("suites-grid"),
  stayForm: document.getElementById("stay-form"),
  checkin: document.getElementById("checkin"),
  checkout: document.getElementById("checkout"),
  guests: document.getElementById("guests"),
  staySummary: document.getElementById("stay-summary"),
  drawer: document.getElementById("request-drawer"),
  backdrop: document.getElementById("drawer-backdrop"),
  openDrawerBtn: document.getElementById("open-drawer-btn"),
  closeDrawerBtn: document.getElementById("close-drawer-btn"),
  requestCount: document.getElementById("request-count"),
  requestItems: document.getElementById("request-items"),
  requestTotal: document.getElementById("request-total"),
  guestName: document.getElementById("guest-name"),
  addonRestaurant: document.getElementById("addon-restaurant"),
  addonLounge: document.getElementById("addon-lounge"),
  copySummaryBtn: document.getElementById("copy-summary-btn"),
  whatsappLink: document.getElementById("whatsapp-link"),
  copyStatus: document.getElementById("copy-status")
};

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

function addDaysISO(isoDate, days) {
  const d = new Date(isoDate + "T00:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

function calculateNights() {
  if (!state.checkin || !state.checkout) return 1;
  const start = new Date(state.checkin + "T00:00:00");
  const end = new Date(state.checkout + "T00:00:00");
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 1;
}

function saveState() {
  localStorage.setItem(CONFIG.storageKey, JSON.stringify(state));
}

function loadState() {
  const raw = localStorage.getItem(CONFIG.storageKey);
  if (raw) Object.assign(state, JSON.parse(raw));
  const today = todayISO();
  if (!state.checkin) state.checkin = today;
  if (!state.checkout || state.checkout <= state.checkin) {
    state.checkout = addDaysISO(state.checkin, 1);
  }
}

function renderSuites() {
  const visible = CATEGORIES.filter(
    (c) => state.filter === "all" || c.id === state.filter
  );

  els.suitesGrid.innerHTML = visible
    .map((cat) => {
      const rateLabel =
        cat.ratePerNight > 0
          ? `${CONFIG.currencyPrefix}${cat.ratePerNight.toLocaleString()} / night`
          : "Rate on inquiry";
      const fitsGuests = cat.maxGuests >= state.guests;

      return `
        <article class="suite-card">
          <div class="media-box ${cat.mediaClass}">
            <span class="media-tag">TODO: ${cat.name} Photo</span>
          </div>
          <div class="suite-body">
            <div class="suite-top">
              <h3>${cat.name}</h3>
              <span class="inventory-pill">${cat.inventoryCount} Suites</span>
            </div>
            <p class="suite-desc">${cat.summary}</p>
            ${!fitsGuests ? `<p class="warn-text">Note: Max ${cat.maxGuests} guests per suite.</p>` : ""}
            <div class="suite-meta">
              <span class="rate-text">${rateLabel}</span>
              <button type="button" class="btn btn-primary btn-sm" data-add-category="${cat.id}">
                Request Suite
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function buildSummaryText(nights) {
  const lines = [
    "E Paragon Hotel — Reservation Request",
    `Dates: ${state.checkin} to ${state.checkout} (${nights} night(s))`,
    `Guests: ${state.guests}`
  ];
  if (state.guestName.trim()) lines.push(`Guest: ${state.guestName.trim()}`);

  CATEGORIES.forEach((cat) => {
    const qty = state.selections[cat.id] || 0;
    if (qty > 0) lines.push(`- ${qty}x ${cat.name}`);
  });

  const notes = [];
  if (state.addonRestaurant) notes.push("Restaurant dining");
  if (state.addonLounge) notes.push("Bar/Lounge inquiry");
  if (notes.length) lines.push(`Notes: ${notes.join(", ")}`);

  return lines.join("\n");
}

function renderDrawer() {
  const nights = calculateNights();
  els.staySummary.textContent =
    `Selected stay: ${state.checkin} to ${state.checkout} · ${nights} night(s) · ${state.guests} guest(s)`;

  let totalRooms = 0;
  let subtotal = 0;
  const rows = [];

  CATEGORIES.forEach((cat) => {
    const qty = state.selections[cat.id] || 0;
    if (qty <= 0) return;
    totalRooms += qty;
    subtotal += qty * nights * cat.ratePerNight;

    rows.push(`
      <div class="request-row">
        <div>
          <strong>${cat.name}</strong>
          <div style="font-size:0.82rem;color:#5f6662;">${qty} suite(s) × ${nights} night(s)</div>
        </div>
        <div class="qty-controls">
          <button type="button" data-qty-delta="${cat.id}:-1" aria-label="Remove one">−</button>
          <span>${qty}</span>
          <button type="button" data-qty-delta="${cat.id}:1" aria-label="Add one">+</button>
        </div>
      </div>
    `);
  });

  els.requestCount.textContent = String(totalRooms);
  els.requestItems.innerHTML =
    rows.join("") || `<p style="color:#5f6662;font-size:0.9rem;">No suites selected yet. Choose a suite to build your request.</p>`;

  els.requestTotal.textContent =
    subtotal > 0 ? `${CONFIG.currencyPrefix}${subtotal.toLocaleString()}` : "Confirmed by desk";

  const summary = buildSummaryText(nights);
  els.whatsappLink.href =
    `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(summary)}`;
}

function setDrawerOpen(isOpen) {
  els.drawer.hidden = !isOpen;
  els.backdrop.hidden = !isOpen;
}

function adjustCategory(catId, delta) {
  const cat = CATEGORIES.find((c) => c.id === catId);
  if (!cat) return;
  const current = state.selections[catId] || 0;
  const next = Math.max(0, Math.min(cat.inventoryCount, current + delta));
  if (next === 0) delete state.selections[catId];
  else state.selections[catId] = next;
  saveState();
  renderDrawer();
}

// Event listeners
document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.filter = btn.dataset.category;
    saveState();
    renderSuites();
  });
});

els.stayForm.addEventListener("submit", (e) => {
  e.preventDefault();
  state.checkin = els.checkin.value;
  state.checkout = els.checkout.value;
  if (state.checkout <= state.checkin) {
    state.checkout = addDaysISO(state.checkin, 1);
    els.checkout.value = state.checkout;
  }
  state.guests = Number(els.guests.value) || 1;
  saveState();
  renderSuites();
  renderDrawer();
  document.getElementById("suites").scrollIntoView({ behavior: "smooth" });
});

els.suitesGrid.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-add-category]");
  if (!btn) return;
  adjustCategory(btn.dataset.addCategory, 1);
  setDrawerOpen(true);
});

els.requestItems.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-qty-delta]");
  if (!btn) return;
  const [catId, deltaStr] = btn.dataset.qtyDelta.split(":");
  adjustCategory(catId, Number(deltaStr));
});

els.openDrawerBtn.addEventListener("click", () => setDrawerOpen(true));
els.closeDrawerBtn.addEventListener("click", () => setDrawerOpen(false));
els.backdrop.addEventListener("click", () => setDrawerOpen(false));

els.guestName.addEventListener("input", () => {
  state.guestName = els.guestName.value;
  saveState();
  renderDrawer();
});

els.addonRestaurant.addEventListener("change", () => {
  state.addonRestaurant = els.addonRestaurant.checked;
  saveState();
  renderDrawer();
});

els.addonLounge.addEventListener("change", () => {
  state.addonLounge = els.addonLounge.checked;
  saveState();
  renderDrawer();
});

els.copySummaryBtn.addEventListener("click", async () => {
  const text = buildSummaryText(calculateNights());
  try {
    await navigator.clipboard.writeText(text);
    els.copyStatus.textContent = "Summary copied for reception.";
  } catch {
    els.copyStatus.textContent = "Clipboard blocked; use WhatsApp Desk.";
  }
});

// Init
loadState();
els.checkin.value = state.checkin;
els.checkout.value = state.checkout;
els.guests.value = String(state.guests);
els.guestName.value = state.guestName;
els.addonRestaurant.checked = state.addonRestaurant;
els.addonLounge.checked = state.addonLounge;
renderSuites();
renderDrawer();
