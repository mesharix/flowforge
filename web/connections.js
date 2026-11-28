const lang = localStorage.getItem("flowforge-lang") || "en";
const T = {
  en: {
    brand_tag: "Automation Studio",
    back_to_studio: "Back to Studio",
    nav: "Navigation",
    studio: "Studio",
    connections: "Connections",
    conn_title: "Connections",
    conn_sub: "Link your accounts once — your automations use them securely. Keys are encrypted and never sent to the AI.",
    connect: "Connect",
    manage: "Manage",
    connected: "Connected",
    save: "Save connection",
    cancel: "Cancel",
    label_label: "Name (for your reference)",
    delete: "Disconnect",
    docs_for: "How to get this:",
    conn_search: "Search 40+ integrations…",
  },
  ar: {
    brand_tag: "استوديو الأتمتة",
    back_to_studio: "العودة إلى الاستوديو",
    nav: "التنقّل",
    studio: "الاستوديو",
    connections: "الاتصالات",
    conn_title: "الاتصالات",
    conn_sub: "اربط حساباتك مرة واحدة، وأتمتاتك تستخدمها بأمان. المفاتيح مشفّرة ولا تُرسل للذكاء الاصطناعي أبدًا.",
    connect: "اربط",
    manage: "إدارة",
    connected: "متصل",
    save: "حفظ الاتصال",
    cancel: "إلغاء",
    label_label: "اسم (للإشارة الخاصة بك)",
    delete: "قطع الاتصال",
    docs_for: "كيف تحصل عليه:",
    conn_search: "ابحث في أكثر من 40 تكاملًا…",
  },
}[lang];

document.documentElement.lang = lang;
document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
document.querySelectorAll("[data-i18n]").forEach((el) => {
  const k = el.getAttribute("data-i18n");
  if (T[k]) el.textContent = T[k];
});

const $ = (id) => document.getElementById(id);

// Auth check + populate user
fetch("/api/me").then(async (r) => {
  if (!r.ok) { location.href = "/login.html"; return; }
  const me = await r.json();
  $("userEmail").textContent = me.email;
  $("userAvatar").textContent = (me.email[0] || "U").toUpperCase();
  load();
});

$("logout").addEventListener("click", async () => {
  await fetch("/api/logout", { method: "POST" });
  location.href = "/login.html";
});

$("connSearch")?.addEventListener("input", (e) => render(e.target.value));

let providers = [];
let connections = [];

async function load() {
  const [pr, cr] = await Promise.all([
    fetch("/api/providers").then((r) => r.json()),
    fetch("/api/connections").then((r) => r.json()),
  ]);
  providers = pr.providers;
  connections = cr.connections;
  render();
}

function connectionsFor(id) {
  return connections.filter((c) => c.provider === id);
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
}

function cardHtml(p) {
  const mine = connectionsFor(p.id);
  const isConnected = mine.length > 0;
  const status = isConnected
    ? `<span class="pill ok"><svg class="ico"><use href="#i-check"/></svg> ${T.connected}</span>`
    : "";
  const manage = isConnected
    ? mine.map((c) => `
        <div class="conn-row">
          <span class="conn-label">${escapeHtml(c.label)}</span>
          <button class="btn-link" data-delete="${c.id}">${T.delete}</button>
        </div>`).join("")
    : "";
  return `
    <div class="conn-card">
      <div class="conn-head">
        <span class="conn-name">${escapeHtml(p.label)}</span>
        ${status}
      </div>
      <p class="conn-desc">${escapeHtml(p.description)}</p>
      ${manage}
      <button class="conn-action" data-provider="${p.id}">
        <svg class="ico"><use href="#i-plus"/></svg>
        ${isConnected ? T.connect + " another" : T.connect}
      </button>
    </div>`;
}

function render(query = "") {
  const host = $("connGroups");
  const q = query.trim().toLowerCase();
  const matches = providers.filter((p) =>
    !q || p.label.toLowerCase().includes(q) || (p.description || "").toLowerCase().includes(q) || (p.category || "").toLowerCase().includes(q)
  );
  // Group by category; connected + popular float up within each group.
  const byCat = new Map();
  for (const p of matches) {
    const cat = p.category || "Other";
    if (!byCat.has(cat)) byCat.set(cat, []);
    byCat.get(cat).push(p);
  }
  if (!matches.length) {
    host.innerHTML = `<div class="flow-empty-state">${lang === "ar" ? "لا توجد نتائج" : "No matching integrations"}</div>`;
    return;
  }
  host.innerHTML = [...byCat.entries()].map(([cat, list]) => `
    <div class="conn-cat">
      <h3 class="conn-cat-title">${escapeHtml(cat)} <span class="conn-cat-count">${list.length}</span></h3>
      <div class="conn-grid">${list.map(cardHtml).join("")}</div>
    </div>`).join("");

  host.querySelectorAll("[data-provider]").forEach((b) =>
    b.addEventListener("click", () => openModal(b.dataset.provider))
  );
  host.querySelectorAll("[data-delete]").forEach((b) =>
    b.addEventListener("click", async () => {
      if (!confirm("Disconnect this?")) return;
      await fetch(`/api/connections/${b.dataset.delete}`, { method: "DELETE" });
      load();
    })
  );
}

// ── Modal ──────────────────────────────────────────────
function openModal(providerId) {
  const p = providers.find((x) => x.id === providerId);
  if (!p) return;
  $("modalTitle").textContent = `${T.connect} ${p.label}`;
  $("modalDocs").innerHTML = p.docs
    ? `<strong>${T.docs_for}</strong> ${escapeHtml(p.docs)}`
    : "";

  const form = $("connectForm");
  form.innerHTML =
    `<label class="auth-label">${T.label_label}</label>
     <input class="auth-input" name="__label" value="${escapeHtml(p.label)}" />` +
    p.fields
      .map(
        (f) => `
        <label class="auth-label">${escapeHtml(f.label)}${f.required ? " *" : ""}</label>
        <input class="auth-input" name="${escapeHtml(f.name)}" type="${escapeHtml(f.type)}"
               placeholder="${escapeHtml(f.placeholder || "")}" ${f.required ? "required" : ""} />`
      )
      .join("");

  $("modalError").textContent = "";
  $("modal").hidden = false;

  form.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const data = {};
    let label = p.label;
    for (const [k, v] of fd.entries()) {
      if (k === "__label") label = String(v).trim() || p.label;
      else data[k] = String(v);
    }
    $("modalSubmit").disabled = true;
    try {
      const res = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: providerId, label, data }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed to save.");
      closeModal();
      load();
    } catch (err) {
      $("modalError").textContent = err.message;
    } finally {
      $("modalSubmit").disabled = false;
    }
  };
}

function closeModal() { $("modal").hidden = true; }
$("modalClose").addEventListener("click", closeModal);
$("modalCancel").addEventListener("click", closeModal);
$("modal").addEventListener("click", (e) => { if (e.target === $("modal")) closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("modal").hidden) closeModal(); });
