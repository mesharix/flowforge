// Flowforge shared utilities — loaded by every page.
// Single source for: language handling, auth check, logout, HTML escaping,
// modal Escape handler, fetch helpers. All other JS files import from window.FF.

(function () {
  const STORAGE_LANG = "flowforge-lang";

  // Default language: stored choice → browser preference → Arabic (we're Arabic-first).
  function detectLang() {
    const saved = localStorage.getItem(STORAGE_LANG);
    if (saved === "ar" || saved === "en") return saved;
    const nav = (navigator.language || "en").toLowerCase();
    return nav.startsWith("ar") ? "ar" : "en";
  }

  const lang = detectLang();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

  function setLang(next) {
    if (next !== "en" && next !== "ar") return;
    localStorage.setItem(STORAGE_LANG, next);
    location.reload();
  }

  // HTML escape — used by every page that renders user-controlled data.
  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  }

  // Auth check: returns user object or redirects to /login.html.
  async function requireAuth(redirect = "/login.html") {
    try {
      const r = await fetch("/api/me");
      if (!r.ok) throw new Error("unauth");
      return await r.json();
    } catch {
      location.href = redirect;
      return null;
    }
  }

  // Logout helper.
  async function logout(redirect = "/login.html") {
    await fetch("/api/logout", { method: "POST" });
    location.href = redirect;
  }

  // Apply translations from a dict { key: text } to every [data-i18n] element.
  function applyTranslations(dict, attrPlaceholder = true) {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (dict[k] != null) el.textContent = dict[k];
    });
    if (attrPlaceholder) {
      document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
        const k = el.getAttribute("data-i18n-placeholder");
        if (dict[k] != null) el.placeholder = dict[k];
      });
    }
  }

  // Wire up the user box that appears in every authed page sidebar.
  // Call once per page after auth succeeds.
  function bindUserBox(me) {
    const email = document.getElementById("userEmail");
    const avatar = document.getElementById("userAvatar");
    const logoutBtn = document.getElementById("logout");
    if (email) email.textContent = me.email;
    if (avatar) avatar.textContent = (me.email[0] || "U").toUpperCase();
    if (logoutBtn) logoutBtn.addEventListener("click", () => logout());
  }

  // Register an Esc-to-close handler for a modal element. Returns an unbind fn.
  function onEscClose(modalEl, closeFn) {
    function handler(e) {
      if (e.key === "Escape" && !modalEl.hidden) closeFn();
    }
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }

  // Wire a language toggle button (button#langToggle with span#langLabel inside).
  // The label shows the opposite language so clicking it switches.
  function bindLangToggle() {
    const btn = document.getElementById("langToggle");
    const label = document.getElementById("langLabel");
    if (!btn) return;
    if (label) label.textContent = lang === "ar" ? "EN" : "عربي";
    btn.addEventListener("click", () => setLang(lang === "ar" ? "en" : "ar"));
  }

  // Convenience JSON fetcher with cookie credentials and JSON body handling.
  async function api(path, opts = {}) {
    const init = { credentials: "include", ...opts };
    if (init.body && typeof init.body === "object" && !(init.body instanceof FormData)) {
      init.headers = { "Content-Type": "application/json", ...(init.headers || {}) };
      init.body = JSON.stringify(init.body);
    }
    const res = await fetch(path, init);
    let data = null;
    try { data = await res.json(); } catch { /* not json */ }
    if (!res.ok) {
      const err = new Error(data?.error || `HTTP ${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  // ── Icon system ─────────────────────────────────────────────
  // Single sprite injected once per page. Use FF.icon(name) anywhere we render
  // HTML strings; in static HTML use <svg class="ico"><use href="#i-name"/></svg>.
  const ICONS = {
    // Brand / nav
    bolt: '<path d="M13 2 4.5 13.5H11l-1 8.5 9.5-12H13l1-8Z" fill="currentColor" stroke="none"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    "arrow-left": '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    "arrow-right": '<path d="M5 12h14M12 5l7 7-7 7"/>',
    "arrow-down": '<path d="M12 5v14M19 12l-7 7-7-7"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',

    // Status
    check: '<path d="M20 6 9 17l-5-5"/>',
    "check-circle": '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    "x-circle": '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
    "alert-triangle": '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',

    // Actions
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>',
    play: '<path d="M5 3v18l16-9L5 3z"/>',
    power: '<path d="M18.36 6.64a9 9 0 1 1-12.73 0M12 2v10"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z"/>',
    loader: '<path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.2 16.2l2.9 2.9M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.2 7.8l2.9-2.9"/>',
    sparkles: '<path d="M12 3v3M5 7l1.5 1.5M19 7l-1.5 1.5M3 14h3M18 14h3M12 21v-3M7.5 19.5 9 18M16.5 19.5 15 18M12 8l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" stroke-linejoin="round"/>',
    "trending-up": '<path d="m23 6-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>',
    "trending-down": '<path d="m23 18-9.5-9.5-5 5L1 6"/><path d="M17 18h6v-6"/>',
    "dollar": '<path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',

    // Category icons for templates
    newspaper: '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    "shopping-bag": '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    cloud: '<path d="M17.5 19a4.5 4.5 0 1 0-3-7.84A6 6 0 1 0 6 19h11.5z"/>',
    "video": '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
    "code": '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    "eye-off": '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>',
    tag: '<path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
  };

  function injectIconSprite() {
    if (document.getElementById("ff-icon-sprite")) return;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.id = "ff-icon-sprite";
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.position = "absolute";
    svg.setAttribute("aria-hidden", "true");
    let html = "<defs>";
    for (const [name, body] of Object.entries(ICONS)) {
      html += `<symbol id="i-${name}" viewBox="0 0 24 24">${body}</symbol>`;
    }
    html += "</defs>";
    svg.innerHTML = html;
    document.body.appendChild(svg);
  }

  // Render an icon as an inline SVG string. Use inside template literals.
  function icon(name, { size = 18, className = "ico" } = {}) {
    return `<svg class="${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><use href="#i-${name}"/></svg>`;
  }

  // Inject as soon as body is parsed.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectIconSprite);
  } else {
    injectIconSprite();
  }

  // Mobile hamburger wiring — call from any page that has #menuBtn + .sidebar.
  function bindMobileMenu() {
    const btn = document.getElementById("menuBtn");
    const sb = document.querySelector(".sidebar");
    if (!btn || !sb) return;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      sb.classList.toggle("open");
    });
    sb.addEventListener("click", (e) => {
      if (e.target.closest("a, button")) sb.classList.remove("open");
    });
    document.addEventListener("click", (e) => {
      if (!sb.classList.contains("open")) return;
      if (btn.contains(e.target)) return;
      if (!sb.contains(e.target)) sb.classList.remove("open");
    });
  }

  // ── Command palette (Cmd+K / Ctrl+K) ────────────────────────
  // A global, instant search across automations, templates, settings, and
  // actions. Triggered from anywhere in the product.
  let _commandsCache = null;
  const STATIC_COMMANDS = () => [
    // Navigation
    { kind: "nav", icon: "bolt", label: lang === "ar" ? "الاستوديو" : "Studio", href: "/app", keys: "studio app" },
    { kind: "nav", icon: "activity", label: lang === "ar" ? "النشاط" : "Activity", href: "/dashboard", keys: "dashboard activity stats runs" },
    { kind: "nav", icon: "grid", label: lang === "ar" ? "القوالب" : "Templates", href: "/templates", keys: "templates library starter" },
    { kind: "nav", icon: "settings", label: lang === "ar" ? "الإعدادات" : "Settings", href: "/settings.html", keys: "settings account password plan billing" },
    // Actions
    { kind: "action", icon: "logout", label: lang === "ar" ? "تسجيل الخروج" : "Log out", action: "logout", keys: "logout signout" },
    { kind: "action", icon: "globe", label: lang === "ar" ? "تبديل اللغة" : "Toggle language", action: "lang", keys: "language toggle ar en" },
  ];

  async function buildCommandList() {
    const cmds = [...STATIC_COMMANDS()];
    try {
      const [w, t] = await Promise.all([
        api("/api/workflows").catch(() => null),
        api("/api/templates").catch(() => null),
      ]);
      if (w?.workflows) {
        for (const f of w.workflows) {
          cmds.push({
            kind: "automation",
            icon: "bolt",
            label: f.name || "Untitled",
            sub: f.tags || (lang === "ar" ? "أتمتتي" : "My automation"),
            href: `/app#automation=${encodeURIComponent(f.id)}`,
            keys: `${f.name || ""} ${f.tags || ""} automation`.toLowerCase(),
          });
        }
      }
      if (t?.templates) {
        for (const tpl of t.templates) {
          const name = lang === "ar" ? tpl.name_ar : tpl.name_en;
          cmds.push({
            kind: "template",
            icon: "sparkles",
            label: name,
            sub: lang === "ar" ? "قالب" : "Template",
            action: "template",
            tplId: tpl.id,
            prompt: lang === "ar" ? tpl.prompt_ar : tpl.prompt_en,
            keys: `${name} ${(lang === "ar" ? tpl.desc_ar : tpl.desc_en) || ""} template`.toLowerCase(),
          });
        }
      }
    } catch { /* gracefully empty */ }
    return cmds;
  }

  function kindBadge(kind) {
    const labels = lang === "ar"
      ? { nav: "تنقّل", action: "إجراء", automation: "أتمتة", template: "قالب" }
      : { nav: "Go to", action: "Action", automation: "Automation", template: "Template" };
    return labels[kind] || kind;
  }

  function openCommandPalette() {
    if (document.getElementById("ff-cmdk")) return;
    const back = document.createElement("div");
    back.id = "ff-cmdk";
    back.className = "ff-cmdk-back";
    back.innerHTML = `
      <div class="ff-cmdk">
        <div class="ff-cmdk-search">
          ${icon("search", { size: 18 })}
          <input id="ff-cmdk-input" type="text" placeholder="${lang === "ar" ? "اكتب للبحث…" : "Type to search…"}" autocomplete="off" />
          <kbd>ESC</kbd>
        </div>
        <div class="ff-cmdk-results" id="ff-cmdk-results"></div>
        <div class="ff-cmdk-foot">
          <span><kbd>↑↓</kbd> ${lang === "ar" ? "تنقّل" : "Navigate"}</span>
          <span><kbd>↵</kbd> ${lang === "ar" ? "اختر" : "Select"}</span>
          <span><kbd>ESC</kbd> ${lang === "ar" ? "إغلاق" : "Close"}</span>
        </div>
      </div>`;
    document.body.appendChild(back);

    const input = document.getElementById("ff-cmdk-input");
    const results = document.getElementById("ff-cmdk-results");
    let cursor = 0;
    let filtered = [];

    function paint() {
      if (!filtered.length) {
        results.innerHTML = `<div class="ff-cmdk-empty">${lang === "ar" ? "لا توجد نتائج" : "No matches"}</div>`;
        return;
      }
      results.innerHTML = filtered.map((c, i) => `
        <div class="ff-cmdk-row ${i === cursor ? "active" : ""}" data-i="${i}">
          <span class="ff-cmdk-icon">${icon(c.icon || "bolt", { size: 16 })}</span>
          <div class="ff-cmdk-text">
            <div class="ff-cmdk-label">${escapeHtml(c.label)}</div>
            ${c.sub ? `<div class="ff-cmdk-sub">${escapeHtml(c.sub)}</div>` : ""}
          </div>
          <span class="ff-cmdk-kind">${kindBadge(c.kind)}</span>
        </div>
      `).join("");
      results.querySelectorAll("[data-i]").forEach((r) => {
        r.addEventListener("mouseenter", () => { cursor = +r.dataset.i; paint(); });
        r.addEventListener("click", () => choose(filtered[+r.dataset.i]));
      });
      // Keep active row visible
      const active = results.querySelector(".active");
      if (active) active.scrollIntoView({ block: "nearest" });
    }

    function refilter() {
      const q = input.value.trim().toLowerCase();
      if (!_commandsCache) { results.innerHTML = `<div class="ff-cmdk-empty">…</div>`; return; }
      const all = _commandsCache;
      filtered = q
        ? all.filter((c) => (c.keys || c.label.toLowerCase()).includes(q))
        : all;
      filtered = filtered.slice(0, 30);
      cursor = 0;
      paint();
    }

    function choose(c) {
      if (!c) return;
      close();
      if (c.action === "logout") return logout();
      if (c.action === "lang") return setLang(lang === "ar" ? "en" : "ar");
      if (c.action === "template" && c.prompt) {
        sessionStorage.setItem("flowforge-prefill", c.prompt);
        location.href = "/app";
        return;
      }
      if (c.href) location.href = c.href;
    }

    function close() { back.remove(); document.removeEventListener("keydown", onKey); }
    function onKey(e) {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key === "ArrowDown") { e.preventDefault(); cursor = Math.min(filtered.length - 1, cursor + 1); paint(); return; }
      if (e.key === "ArrowUp") { e.preventDefault(); cursor = Math.max(0, cursor - 1); paint(); return; }
      if (e.key === "Enter") { e.preventDefault(); choose(filtered[cursor]); return; }
    }
    document.addEventListener("keydown", onKey);
    back.addEventListener("click", (e) => { if (e.target === back) close(); });
    input.addEventListener("input", refilter);

    // Initial load
    refilter();
    buildCommandList().then((list) => { _commandsCache = list; refilter(); });
    setTimeout(() => input.focus(), 10);
  }

  // Register Cmd+K / Ctrl+K globally.
  function bindCommandPalette() {
    document.addEventListener("keydown", (e) => {
      const isOpen = !!document.getElementById("ff-cmdk");
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (isOpen) return;
        openCommandPalette();
      }
    });
  }

  window.FF = {
    lang,
    setLang,
    escapeHtml,
    requireAuth,
    logout,
    applyTranslations,
    bindUserBox,
    bindLangToggle,
    bindMobileMenu,
    onEscClose,
    api,
    icon,
    openCommandPalette,
  };

  // Auto-bind on every page that has the wiring — zero per-page boilerplate.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => { bindMobileMenu(); bindCommandPalette(); });
  } else {
    bindMobileMenu();
    bindCommandPalette();
  }

  // ── PWA: make every page installable + offline-resilient from one place ──
  // Inject the manifest link, theme-color, and apple-touch-icon if absent, then
  // register the service worker. Doing it here means no per-page <head> edits.
  (function pwa() {
    function ensureHead(selector, create) {
      if (!document.head || document.head.querySelector(selector)) return;
      document.head.appendChild(create());
    }
    ensureHead('link[rel="manifest"]', () => {
      const l = document.createElement("link");
      l.rel = "manifest"; l.href = "/manifest.webmanifest"; return l;
    });
    ensureHead('meta[name="theme-color"]', () => {
      const m = document.createElement("meta");
      m.name = "theme-color"; m.content = "#6366f1"; return m;
    });
    ensureHead('link[rel="apple-touch-icon"]', () => {
      const l = document.createElement("link");
      l.rel = "apple-touch-icon"; l.href = "/icon.svg"; return l;
    });
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("/sw.js").catch((e) => console.warn("[pwa] sw register failed", e));
      });
    }
  })();

  // ── A11y: inject a skip-to-content link as the first focusable element ──
  (function skipLink() {
    function inject() {
      if (!document.body || document.querySelector(".skip-link")) return;
      // Target the primary content region; give it an id if it lacks one.
      const main = document.querySelector("main, .main, .auth-card, .mkt-hero");
      if (!main) return;
      if (!main.id) main.id = "main-content";
      const a = document.createElement("a");
      a.className = "skip-link";
      a.href = "#" + main.id;
      a.textContent = (lang === "ar") ? "تخطَّ إلى المحتوى" : "Skip to content";
      document.body.insertBefore(a, document.body.firstChild);
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", inject);
    else inject();
  })();
})();
