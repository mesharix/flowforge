const lang = FF.lang;
const T = {
  en: {
    brand_tag: "Automation Studio", back_to_studio: "Back to Studio",
    studio: "Studio", dashboard: "Activity", templates: "Templates", connections: "Connections", settings: "Settings",
    tpl_title: "Templates", tpl_sub: "Pick a ready-made automation. Click and we'll set it up for you.",
    loading: "Loading templates…",
    use_template: "Use this template", needs_connection: "Needs:",
    already_connected: "Connected", missing_connection: "Add to use",
    all: "All",
    cat_news: "News", cat_scheduled: "Scheduled", cat_ai: "AI",
    cat_social: "Social", cat_forms: "Forms", cat_ecommerce: "E-commerce",
    cat_personal: "Personal", cat_finance: "Finance",
    search_placeholder: "Search templates…",
    no_match: "No templates match your filters.",
    setup_label: "min setup",
    setup_about: "≈",
  },
  ar: {
    brand_tag: "استوديو الأتمتة", back_to_studio: "العودة إلى الاستوديو",
    studio: "الاستوديو", dashboard: "النشاط", templates: "القوالب", connections: "الاتصالات", settings: "الإعدادات",
    tpl_title: "القوالب", tpl_sub: "اختر أتمتة جاهزة. اضغط وسنعدّها لك.",
    loading: "جارٍ تحميل القوالب…",
    use_template: "استخدم هذا القالب", needs_connection: "يحتاج:",
    already_connected: "متصل", missing_connection: "أضف للاستخدام",
    all: "الكل",
    cat_news: "أخبار", cat_scheduled: "مجدوَلة", cat_ai: "ذكاء اصطناعي",
    cat_social: "اجتماعي", cat_forms: "نماذج", cat_ecommerce: "تجارة",
    cat_personal: "شخصي", cat_finance: "مال",
    search_placeholder: "ابحث في القوالب…",
    no_match: "لا توجد قوالب تطابق فلترتك.",
    setup_label: "د إعداد",
    setup_about: "≈",
  },
}[lang];
FF.applyTranslations(T);

const PROVIDER_LABELS = {
  telegram_bot: lang === "ar" ? "تيليجرام" : "Telegram",
  higgsfield: "Higgsfield",
  fal_ai: "fal.ai",
  openai: "OpenAI",
  openrouter: "OpenRouter",
  slack: "Slack",
  notion: "Notion",
  custom_bearer: lang === "ar" ? "API مخصّص" : "Custom API",
};

const CATEGORY_ICON = {
  news: "newspaper",
  scheduled: "calendar",
  ai: "sparkles",
  social: "megaphone",
  forms: "clipboard",
  ecommerce: "shopping-bag",
  personal: "star",
  finance: "trending-up",
};

const CATEGORY_LABEL = {
  news: T.cat_news, scheduled: T.cat_scheduled, ai: T.cat_ai,
  social: T.cat_social, forms: T.cat_forms, ecommerce: T.cat_ecommerce,
  personal: T.cat_personal, finance: T.cat_finance,
};

let _all = [];
let _connected = new Set();
let _activeCat = "all";
let _query = "";

(async () => {
  const me = await FF.requireAuth();
  if (!me) return;
  FF.bindUserBox(me);

  try {
    const { templates, connected } = await FF.api("/api/templates");
    _all = templates;
    _connected = new Set(connected);
    buildPills();
    buildSearch();
    render();
  } catch (err) {
    FF.toast.show(err.message, { type: "error" });
  }
})();

function buildPills() {
  const bar = document.getElementById("tplPills");
  if (!bar) return;
  const cats = [...new Set(_all.map((t) => t.category))].filter(Boolean);
  bar.innerHTML = [
    pill("all", T.all, "grid"),
    ...cats.map((c) => pill(c, CATEGORY_LABEL[c] || c, CATEGORY_ICON[c] || "bolt")),
  ].join("");
  bar.querySelectorAll("[data-cat]").forEach((el) =>
    el.addEventListener("click", () => {
      _activeCat = el.dataset.cat;
      bar.querySelectorAll(".tpl-pill").forEach((p) => p.classList.toggle("active", p.dataset.cat === _activeCat));
      render();
    })
  );
}

function pill(cat, label, iconName) {
  return `<button class="tpl-pill ${cat === _activeCat ? "active" : ""}" data-cat="${cat}">
    ${FF.icon(iconName, { size: 14 })}<span>${FF.escapeHtml(label)}</span>
  </button>`;
}

function buildSearch() {
  const input = document.getElementById("tplSearch");
  if (!input) return;
  input.placeholder = T.search_placeholder;
  input.addEventListener("input", () => {
    _query = input.value.trim().toLowerCase();
    render();
  });
}

function render() {
  const grid = document.getElementById("tplGrid");
  const filtered = _all.filter((t) => {
    if (_activeCat !== "all" && t.category !== _activeCat) return false;
    if (!_query) return true;
    const name = (lang === "ar" ? t.name_ar : t.name_en) || "";
    const desc = (lang === "ar" ? t.desc_ar : t.desc_en) || "";
    return (name + " " + desc).toLowerCase().includes(_query);
  });

  if (!filtered.length) {
    grid.innerHTML = `<div class="flow-empty-state">${T.no_match}</div>`;
    return;
  }

  grid.innerHTML = filtered.map((t) => {
    const name = lang === "ar" ? t.name_ar : t.name_en;
    const desc = lang === "ar" ? t.desc_ar : t.desc_en;
    const iconName = CATEGORY_ICON[t.category] || "bolt";
    const needsHtml = (t.needs || []).map((n) => {
      const has = _connected.has(n);
      return `<span class="tpl-need ${has ? "ok" : "missing"}">${PROVIDER_LABELS[n] || n}</span>`;
    }).join("");
    const setupBadge = `<span class="tpl-setup">${FF.icon("clock", { size: 12 })}${T.setup_about} ${t.setup_minutes} ${T.setup_label}</span>`;
    return `
      <button class="tpl-card" data-id="${t.id}">
        <div class="tpl-card-head">
          <span class="tpl-icon">${FF.icon(iconName, { size: 22 })}</span>
          ${setupBadge}
        </div>
        <span class="tpl-name">${FF.escapeHtml(name)}</span>
        <span class="tpl-desc">${FF.escapeHtml(desc)}</span>
        ${needsHtml ? `<span class="tpl-needs"><span class="tpl-needs-label">${T.needs_connection}</span>${needsHtml}</span>` : ""}
        <span class="tpl-cta">${T.use_template} ${FF.icon("arrow-right", { size: 14 })}</span>
      </button>`;
  }).join("");

  grid.querySelectorAll("[data-id]").forEach((b) => {
    b.addEventListener("click", () => {
      const t = filtered.find((x) => x.id === b.dataset.id);
      if (!t) return;
      const prompt = lang === "ar" ? t.prompt_ar : t.prompt_en;
      sessionStorage.setItem("flowforge-prefill", prompt);
      location.href = "/app";
    });
  });
}
