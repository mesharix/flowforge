const chat = document.getElementById("chat");
const form = document.getElementById("composer");
const input = document.getElementById("input");
const sendBtn = document.getElementById("send");
const resetBtn = document.getElementById("reset");
const hero = document.getElementById("hero");
const langToggle = document.getElementById("langToggle");
const langLabel = document.getElementById("langLabel");
const userEmailEl = document.getElementById("userEmail");
const userAvatarEl = document.getElementById("userAvatar");
const logoutBtn = document.getElementById("logout");
const myFlowsEl = document.getElementById("myFlows");

const BOLT = '<svg class="ico"><use href="#i-bolt"/></svg>';
const USER = '<svg class="ico"><use href="#i-user"/></svg>';

/* ── Safety net: ALWAYS prevent the composer form from submitting natively.
 * Attached at the earliest possible point, before any other code runs.
 * If anything below this throws and stops the script (TDZ, typo, etc.),
 * the user's Enter / Send still won't reload the page. The async chat
 * handler at the bottom of the file replaces this with the real flow when
 * everything loads cleanly. */
if (form) form.addEventListener("submit", (e) => e.preventDefault());

/* ── Surface JS errors to the user instead of failing silently — so the
 * "page just refreshes" class of bug never ships unseen again. */
window.addEventListener("error", (ev) => {
  // Don't spam: only the first error per page-load gets a toast.
  if (window.__ffShownError) return;
  window.__ffShownError = true;
  const msg = ev.message || "Unknown script error";
  console.error("[Flowforge] uncaught:", msg, ev.error);
  try { window.FF?.toast?.show?.(`Script error: ${msg}`, { type: "error", duration: 9000 }); } catch {}
});
window.addEventListener("unhandledrejection", (ev) => {
  console.error("[Flowforge] unhandled promise rejection:", ev.reason);
});

/* ── i18n ─────────────────────────────────────────────────────── */
const I18N = {
  en: {
    brand_tag: "Automation Studio",
    new_automation: "New automation",
    studio: "Studio",
    connections: "Connections",
    settings: "Settings",
    my_automations: "My automations",
    no_flows: "No automations yet. Describe one to get started.",
    open_in_n8n: "View details",
    popular: "Popular use cases",
    status: "Status",
    steps: "Steps",
    created: "Created",
    active: "Active",
    inactive: "Inactive",
    delete: "Delete",
    activate: "Turn on",
    deactivate: "Turn off",
    run_once: "Run once",
    rename: "Rename",
    rename_prompt: "New name:",
    tab_steps: "Steps",
    tab_runs: "Run history",
    view_graph: "Graph",
    view_list: "List",
    loading_steps: "Loading the automation…",
    loading_runs: "Loading runs…",
    no_runs: "No runs yet. Turn the automation on, or run it once.",
    trigger_label: "Trigger",
    run_started: "Started",
    confirm_delete: "Delete this automation permanently?",
    tags: "Tags",
    add_tag_placeholder: "Add a tag and press Enter…",
    no_tags: "No tags yet.",
    runs_this_month: "Runs this month",
    upgrade: "Upgrade",
    over_limit_create: "You've hit the active automation limit on your plan. Upgrade for more.",
    dashboard: "Activity",
    templates: "Templates",
    search_flows: "Search…",
    notifications: "Notifications",
    mark_all_read: "Mark all read",
    no_notifs: "You're all caught up. Failures and important updates will appear here.",
    search_anything: "Search",
    all_systems: "All systems operational",
    degraded: "Some systems degraded",
    offline: "Engine offline",
    side1: "Daily news digest by email",
    side2: "Google Sheet → Slack alert",
    side3: "Weekly report generator",
    side4: "Auto-save email attachments",
    status_connected: "Online",
    footer_note: "Secure · Private",
    topbar_title: "Automation Studio",
    topbar_sub: "Describe what you want — we build the workflow for you.",
    topbar_badge: "Powered by AI",
    hero_title: "What would you like to automate?",
    hero_sub:
      "Tell us a task in plain language. We'll design, validate, and deploy a ready-to-run automation — no technical setup required.",
    card1_title: "Track Bitcoin price",
    card1_desc: "Pull live crypto prices on demand",
    card2_title: "Daily weather email",
    card2_desc: "A morning briefing in your inbox",
    card3_title: "Capture form leads",
    card3_desc: "Form → spreadsheet → notification",
    card4_title: "AI email summaries",
    card4_desc: "Auto-summarize and route messages",
    placeholder: "Describe the automation you want to build…",
    composer_hint: "Flowforge builds real n8n workflows · Enter to send, Shift+Enter for a new line",
    composer_cmdk: "Commands",
    hero_eyebrow_label: "AI-built automations · ready in minutes",
    hs1: "Describe it",
    hs2: "AI builds it",
    hs3: "You activate",
    voice_listening: "Listening… speak now",
    voice_unsupported: "Voice input isn't supported in this browser.",
    thinking: "Thinking",
    working: "Working",
    done: "Done.",
    conn_err: "Connection error: ",
    tools: {
      list_my_connections: "Checking your connected accounts",
      list_supported_providers: "Looking up supported services",
      provision_n8n_credential: "Wiring your credential securely",
      fetch_url: "Reading the real API docs",
      search_nodes: "Finding the right building blocks",
      get_node: "Reading step details",
      validate_workflow: "Validating the automation",
      n8n_create_workflow: "Creating your automation",
      n8n_update_full_workflow: "Updating the automation",
      n8n_update_partial_workflow: "Updating the automation",
      n8n_autofix_workflow: "Auto-fixing the automation",
      n8n_list_workflows: "Checking your existing automations",
      n8n_validate_workflow: "Final validation",
      n8n_get_workflow: "Loading the automation",
      search_templates: "Searching ready-made templates",
      get_template: "Loading a template",
    },
  },
  ar: {
    brand_tag: "استوديو الأتمتة",
    new_automation: "أتمتة جديدة",
    studio: "الاستوديو",
    connections: "الاتصالات",
    settings: "الإعدادات",
    my_automations: "أتمتتي",
    no_flows: "لا توجد أتمتة بعد. صِف واحدة لتبدأ.",
    open_in_n8n: "عرض التفاصيل",
    popular: "حالات استخدام شائعة",
    status: "الحالة",
    steps: "الخطوات",
    created: "أنشئت في",
    active: "نشطة",
    inactive: "متوقفة",
    delete: "حذف",
    activate: "تشغيل",
    deactivate: "إيقاف",
    run_once: "تشغيل مرة",
    rename: "إعادة تسمية",
    rename_prompt: "الاسم الجديد:",
    tab_steps: "الخطوات",
    tab_runs: "سجل التشغيل",
    view_graph: "رسم بياني",
    view_list: "قائمة",
    loading_steps: "جارٍ تحميل الأتمتة…",
    loading_runs: "جارٍ تحميل عمليات التشغيل…",
    no_runs: "لا توجد عمليات تشغيل بعد. شغّل الأتمتة أو نفّذها مرة واحدة.",
    trigger_label: "محفّز",
    run_started: "بدأت في",
    confirm_delete: "هل تريد حذف هذه الأتمتة نهائيًا؟",
    tags: "وسوم",
    add_tag_placeholder: "أضف وسمًا ثم اضغط Enter…",
    no_tags: "لا توجد وسوم بعد.",
    runs_this_month: "التشغيلات هذا الشهر",
    upgrade: "ترقية",
    over_limit_create: "وصلت إلى حد عدد الأتمتات النشطة في خطتك. ترقّ للمزيد.",
    dashboard: "النشاط",
    templates: "القوالب",
    search_flows: "بحث…",
    notifications: "الإشعارات",
    mark_all_read: "اعتبر الكل مقروءًا",
    no_notifs: "لا جديد. تنبيهات الفشل والتحديثات المهمة ستظهر هنا.",
    search_anything: "بحث",
    all_systems: "جميع الأنظمة تعمل",
    degraded: "بعض الأنظمة منخفضة الأداء",
    offline: "المحرّك غير متصل",
    side1: "ملخص أخبار يومي عبر البريد",
    side2: "تنبيه من Google Sheet إلى Slack",
    side3: "منشئ التقارير الأسبوعية",
    side4: "حفظ مرفقات البريد تلقائيًا",
    status_connected: "متصل",
    footer_note: "آمن · خاص",
    topbar_title: "استوديو الأتمتة",
    topbar_sub: "صِف ما تريد — ونحن نبني سير العمل من أجلك.",
    topbar_badge: "مدعوم بالذكاء الاصطناعي",
    hero_title: "ما الذي تريد أتمتته؟",
    hero_sub:
      "أخبرنا بالمهمة بلغتك الطبيعية، وسنصمّم أتمتة جاهزة للتشغيل ونتحقق منها وننشرها — دون أي إعداد تقني.",
    card1_title: "تتبّع سعر البيتكوين",
    card1_desc: "اجلب أسعار العملات الرقمية فوريًا",
    card2_title: "بريد الطقس اليومي",
    card2_desc: "ملخص صباحي في بريدك",
    card3_title: "التقاط العملاء من النموذج",
    card3_desc: "نموذج ← جدول ← إشعار",
    card4_title: "ملخصات البريد بالذكاء الاصطناعي",
    card4_desc: "تلخيص الرسائل وتوجيهها تلقائيًا",
    placeholder: "صِف الأتمتة التي تريد بناءها…",
    composer_hint: "يبني Flowforge سير عمل n8n حقيقيًا · Enter للإرسال، Shift+Enter لسطر جديد",
    composer_cmdk: "أوامر",
    hero_eyebrow_label: "أتمتات يبنيها الذكاء الاصطناعي · جاهزة خلال دقائق",
    hs1: "صِفها",
    hs2: "الذكاء يبنيها",
    hs3: "أنت تفعّلها",
    voice_listening: "أستمع… تكلّم الآن",
    voice_unsupported: "الإملاء الصوتي غير مدعوم في هذا المتصفح.",
    thinking: "جارٍ التفكير",
    working: "جارٍ العمل",
    done: "تم.",
    conn_err: "خطأ في الاتصال: ",
    tools: {
      list_my_connections: "التحقق من حساباتك المتصلة",
      list_supported_providers: "البحث عن الخدمات المدعومة",
      provision_n8n_credential: "ربط بيانات الاعتماد بأمان",
      fetch_url: "قراءة وثائق الخدمة الحقيقية",
      search_nodes: "البحث عن الخطوات المناسبة",
      get_node: "قراءة تفاصيل الخطوة",
      validate_workflow: "التحقق من صحة الأتمتة",
      n8n_create_workflow: "إنشاء الأتمتة",
      n8n_update_full_workflow: "تحديث الأتمتة",
      n8n_update_partial_workflow: "تحديث الأتمتة",
      n8n_autofix_workflow: "إصلاح تلقائي للأتمتة",
      n8n_list_workflows: "التحقق من أتمتاتك الحالية",
      n8n_validate_workflow: "التحقق النهائي",
      n8n_get_workflow: "تحميل الأتمتة",
      search_templates: "البحث في القوالب الجاهزة",
      get_template: "تحميل قالب",
    },
  },
};

let lang = localStorage.getItem("flowforge-lang") || "en";

function applyLang() {
  const t = I18N[lang];
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (t[key]) el.textContent = t[key];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (t[key]) el.placeholder = t[key];
  });
  langLabel.textContent = lang === "ar" ? "EN" : "عربي";
}

langToggle.addEventListener("click", () => {
  lang = lang === "ar" ? "en" : "ar";
  localStorage.setItem("flowforge-lang", lang);
  applyLang();
  input.focus();
});

applyLang();

/* ── Command palette hint button ─────────────────────────────── */
const cmdkHint = document.getElementById("cmdkHint");
if (cmdkHint) cmdkHint.addEventListener("click", () => window.FF?.openCommandPalette?.());
const composerCmdK = document.getElementById("composerCmdK");
if (composerCmdK) composerCmdK.addEventListener("click", () => window.FF?.openCommandPalette?.());

/* ── Voice dictation in the composer (Web Speech API) ──────────
 * Only shown when SpeechRecognition is available. Tapping toggles a recording
 * pulse; recognized text is appended to the textarea. The Send action stays
 * the same — user can edit before sending. Auto-stops on silence or a 12s cap.
 */
const voiceBtn = document.getElementById("voiceBtn");
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
let _recog = null, _voiceTimer = null;
if (voiceBtn && Speech) {
  voiceBtn.hidden = false;
  voiceBtn.addEventListener("click", () => {
    const inputEl = document.getElementById("input");
    if (_recog) { try { _recog.stop(); } catch {} return; }
    _recog = new Speech();
    _recog.lang = lang === "ar" ? "ar-SA" : "en-US";
    _recog.interimResults = true;
    _recog.continuous = false;
    _recog.maxAlternatives = 1;
    let finalText = "";
    _recog.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t;
        else interim += t;
      }
      const base = (inputEl.dataset.voiceBase || "").trim();
      const piece = (finalText || interim).trim();
      inputEl.value = base ? `${base} ${piece}` : piece;
      // Auto-resize textarea height
      inputEl.style.height = "auto";
      inputEl.style.height = Math.min(200, inputEl.scrollHeight) + "px";
    };
    _recog.onend = () => {
      voiceBtn.classList.remove("recording");
      voiceBtn.setAttribute("aria-pressed", "false");
      _recog = null;
      if (_voiceTimer) { clearTimeout(_voiceTimer); _voiceTimer = null; }
      delete inputEl.dataset.voiceBase;
    };
    _recog.onerror = (ev) => {
      // Surface a friendly hint for the common cases (mic permission denied,
      // no speech, network) instead of the button silently dying.
      const code = ev?.error || "";
      let msg = lang === "ar" ? "تعذّر الإملاء الصوتي." : "Voice input failed.";
      if (code === "not-allowed" || code === "service-not-allowed")
        msg = lang === "ar" ? "اسمح بالوصول إلى الميكروفون لاستخدام الإملاء." : "Allow microphone access to use voice input.";
      else if (code === "no-speech")
        msg = lang === "ar" ? "لم أسمع شيئًا — حاول مرة أخرى." : "Didn't catch that — try again.";
      window.FF?.toast?.show?.(msg, { type: "warn", duration: 4000 });
      try { _recog.stop(); } catch {}
    };
    inputEl.dataset.voiceBase = inputEl.value;
    voiceBtn.classList.add("recording");
    voiceBtn.setAttribute("aria-pressed", "true");
    try {
      _recog.start();
      window.FF?.toast?.show?.(I18N[lang].voice_listening, { duration: 2000 });
      _voiceTimer = setTimeout(() => { try { _recog?.stop(); } catch {} }, 12_000);
    } catch {
      _recog = null;
      voiceBtn.classList.remove("recording");
    }
  });
} else if (voiceBtn) {
  // Stays hidden when unsupported — no broken affordance.
  voiceBtn.hidden = true;
}

/* ── Rotating placeholder examples in the composer ──────────────
 * Cycles every 4 seconds while the textarea is empty + unfocused. Sells the
 * "you can say anything" promise without the user having to read 4 cards.
 */
(function rotatePlaceholder() {
  const inputEl = document.getElementById("input");
  if (!inputEl) return;
  const examples = lang === "ar" ? [
    "صِف الأتمتة التي تريد بناءها…",
    "كل صباح ابعث لي ملخص بريدي على Slack",
    "حوّل أي رسالة من نموذج التواصل إلى Google Sheet",
    "عند فشل تشغيل، أرسل تنبيه فوري على Telegram",
    "كل أحد، اجمع طلباتي من Stripe في تقرير",
  ] : [
    "Describe the automation you want to build…",
    "Every morning, send me a Slack digest of my email",
    "When my contact form is filled, add the lead to a Google Sheet",
    "When any run fails, ping me on Telegram",
    "Every Sunday, summarize my Stripe orders into a report",
  ];
  let i = 0;
  setInterval(() => {
    if (document.activeElement === inputEl) return;
    if ((inputEl.value || "").length > 0) return;
    i = (i + 1) % examples.length;
    inputEl.placeholder = examples[i];
  }, 4000);
})();

/* ── Live status pill (polls /api/health every 30s) ─────────── */
async function refreshStatus() {
  const chip = document.getElementById("statusChip");
  if (!chip) return;
  try {
    const r = await fetch("/api/health");
    const j = await r.json();
    const label = chip.querySelector(".status-chip-label");
    chip.classList.remove("ok", "warn", "down");
    if (j.engine === "operational") {
      chip.classList.add("ok");
      if (label) label.textContent = I18N[lang].all_systems;
    } else {
      chip.classList.add("warn");
      if (label) label.textContent = I18N[lang].degraded;
    }
  } catch {
    chip.classList.add("down");
    const label = chip.querySelector(".status-chip-label");
    if (label) label.textContent = I18N[lang].offline;
  }
}
if (document.getElementById("statusChip")) {
  refreshStatus();
  setInterval(refreshStatus, 30_000);
}

/* ── Mobile: hamburger sidebar (Phase 3 polish M1) ──────────── */
const menuBtn = document.getElementById("menuBtn");
const sidebarEl = document.querySelector(".sidebar");
if (menuBtn && sidebarEl) {
  menuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    sidebarEl.classList.toggle("open");
  });
  sidebarEl.addEventListener("click", (e) => {
    if (e.target.closest("a, button")) sidebarEl.classList.remove("open");
  });
  document.addEventListener("click", (e) => {
    if (!sidebarEl.classList.contains("open")) return;
    if (menuBtn.contains(e.target)) return;
    if (!sidebarEl.contains(e.target)) sidebarEl.classList.remove("open");
  });
}

/* ── Auth + user ─────────────────────────────────────────────── */
async function initAuth() {
  let me;
  try {
    const res = await fetch("/api/me");
    if (!res.ok) throw new Error("unauth");
    me = await res.json();
  } catch {
    location.href = "/login.html";
    return;
  }
  userEmailEl.textContent = me.email;
  userAvatarEl.textContent = (me.email[0] || "U").toUpperCase();
  await loadWorkflows();
  loadUsageMeter();
  maybeShowOnboarding();
  maybeOpenFromHash();
}

// Deep-link: e.g. /app#automation=<workflow_id> opens that automation's modal.
// Used by clicks from the Dashboard and notification bell.
function maybeOpenFromHash() {
  const m = location.hash.match(/automation=([A-Za-z0-9_-]+)/);
  if (!m) return;
  const id = decodeURIComponent(m[1]);
  // Find name from sidebar if we already loaded it; fall back to empty (modal fetches name itself).
  const node = document.querySelector(`#myFlows [data-auto-id="${CSS.escape(id)}"] span`);
  const name = node?.textContent || "";
  // Clear hash so refresh doesn't keep reopening.
  history.replaceState({}, "", location.pathname);
  openAutomation(id, name);
}
window.addEventListener("hashchange", maybeOpenFromHash);

/* ── First-signup onboarding ─────────────────────────────────── */
const ONB_KEY = "flowforge-onboarded";

const ONB_CHOICES = {
  en: [
    { icon: "newspaper", title: "Daily news digest", desc: "Top stories every morning on Telegram", prompt: "Every weekday at 8am, fetch the top 5 Hacker News stories and send them to me on Telegram." },
    { icon: "cloud", title: "Weather report", desc: "Morning weather in your inbox", prompt: "Every morning at 7am, get the weather forecast for my city and email it to me." },
    { icon: "trending-up", title: "Crypto price tracker", desc: "Bitcoin price on demand", prompt: "Make an automation that fetches the current Bitcoin and Ethereum prices when I run it." },
    { icon: "clipboard", title: "Form to spreadsheet", desc: "Capture leads automatically", prompt: "When someone submits my contact form, add them to a Google Sheet and notify me on Telegram." },
    { icon: "sparkles", title: "AI email summaries", desc: "Auto-summarize inbox", prompt: "Summarize new emails labeled 'Important' with AI and post the summary to Slack." },
    { icon: "calendar", title: "Weekly report", desc: "Auto-generated every Monday", prompt: "Every Monday at 9am, create a weekly summary report and save it to a Google Sheet." },
  ],
  ar: [
    { icon: "newspaper", title: "ملخص أخبار يومي", desc: "أهم الأخبار كل صباح على تيليجرام", prompt: "كل يوم عمل الساعة 8 صباحًا، اجلب أفضل 5 قصص من Hacker News وأرسلها لي على تيليجرام." },
    { icon: "cloud", title: "تقرير الطقس", desc: "طقس الصباح في بريدك", prompt: "كل صباح الساعة 7، اجلب توقعات الطقس لمدينتي وأرسلها إلى بريدي الإلكتروني." },
    { icon: "trending-up", title: "متابعة أسعار العملات", desc: "سعر البيتكوين فوريًا", prompt: "أنشئ أتمتة تجلب أسعار البيتكوين والإيثيريوم الحالية عند تشغيلها." },
    { icon: "clipboard", title: "نموذج إلى جدول", desc: "احفظ العملاء تلقائيًا", prompt: "عندما يملأ شخص نموذج التواصل، أضِفه إلى Google Sheet وأبلغني على تيليجرام." },
    { icon: "sparkles", title: "تلخيص البريد بالذكاء", desc: "ملخصات تلقائية لصندوقك", prompt: "لخّص الرسائل الجديدة المصنّفة 'مهم' بالذكاء الاصطناعي وانشر الملخص في Slack." },
    { icon: "calendar", title: "تقرير أسبوعي", desc: "يُنشأ تلقائيًا كل اثنين", prompt: "كل يوم اثنين الساعة 9 صباحًا، أنشئ تقريرًا أسبوعيًا واحفظه في Google Sheet." },
  ],
};

const ONB_COPY = {
  en: { eyebrow: "Welcome to Flowforge", title: "What do you want to automate first?", sub: "Pick one and we'll build it together. You can change anytime.", skip: "Skip for now" },
  ar: { eyebrow: "أهلًا بك في Flowforge", title: "ما الذي تريد أتمتته أولًا؟", sub: "اختر واحدة وسنبنيها معًا. يمكنك تغييرها لاحقًا.", skip: "تخطّ الآن" },
};

function maybeShowOnboarding() {
  if (localStorage.getItem(ONB_KEY) === "done") return;
  if (sessions_already_have_messages()) {
    // User has prior chat in this browser — they're not new.
    localStorage.setItem(ONB_KEY, "done");
    return;
  }
  showOnboarding();
}

function sessions_already_have_messages() {
  // Cheap proxy: if there are saved workflows, this isn't a brand-new user.
  return document.querySelectorAll("#myFlows [data-auto-id]").length > 0;
}

function showOnboarding() {
  const t = ONB_COPY[lang] || ONB_COPY.en;
  const choices = ONB_CHOICES[lang] || ONB_CHOICES.en;
  document.getElementById("onbEyebrow").textContent = t.eyebrow;
  document.getElementById("onbTitle").textContent = t.title;
  document.getElementById("onbSub").textContent = t.sub;
  document.getElementById("onbSkip").textContent = t.skip;
  const wrap = document.getElementById("onbChoices");
  wrap.innerHTML = choices.map((c, i) => `
    <button class="onb-choice" data-prompt-i="${i}">
      <span class="onb-choice-icon">${window.FF?.icon ? FF.icon(c.icon, { size: 22 }) : ""}</span>
      <span class="onb-choice-title">${escapeHtml(c.title)}</span>
      <span class="onb-choice-desc">${escapeHtml(c.desc)}</span>
    </button>
  `).join("");
  wrap.querySelectorAll("[data-prompt-i]").forEach((b) =>
    b.addEventListener("click", () => {
      const choice = choices[+b.dataset.promptI];
      closeOnboarding();
      input.value = choice.prompt;
      input.dispatchEvent(new Event("input"));
      input.focus();
    })
  );
  document.getElementById("onbSkip").addEventListener("click", closeOnboarding);
  document.getElementById("onbBack").hidden = false;
}

function closeOnboarding() {
  document.getElementById("onbBack").hidden = true;
  localStorage.setItem(ONB_KEY, "done");
  // Once the user has chosen a starter prompt, fire the 4-step product tour
  // so they discover the sidebar, composer, automations list, and ⌘K palette.
  setTimeout(() => window.FF?.tour?.start?.(), 600);
}

logoutBtn.addEventListener("click", async () => {
  await fetch("/api/logout", { method: "POST" });
  location.href = "/login.html";
});

/* ── Usage meter (Phase 2) ───────────────────────────────────── */
async function loadUsageMeter() {
  const meter = document.getElementById("usageMeter");
  const badge = document.getElementById("usagePlanBadge");
  const upgrade = document.getElementById("usageUpgrade");
  const label = document.getElementById("usageRunsLabel");
  const bar = document.getElementById("usageBar");
  if (!meter) return;
  try {
    const u = await (window.FF?.api ? FF.api("/api/usage") : fetch("/api/usage").then(r => r.json()));
    const planName = lang === "ar" ? u.plan_name_ar : u.plan_name_en;
    badge.textContent = planName;
    badge.className = "usage-plan-badge" + (u.plan === "enterprise" ? " enterprise" : "");
    // Free v1: nothing to upgrade to yet — hide the upgrade affordance entirely.
    // (It reappears automatically when billing goes live + this line is reverted.)
    if (upgrade) upgrade.style.display = "none";
    if (u.runs.max == null) {
      label.textContent = `${u.runs.used} / ∞`;
      bar.style.width = "0%";
    } else {
      const pct = Math.min(100, Math.round((u.runs.used / u.runs.max) * 100));
      label.textContent = `${u.runs.used} / ${u.runs.max}`;
      bar.style.width = pct + "%";
      bar.classList.remove("warn", "over");
      if (pct >= 100) bar.classList.add("over");
      else if (pct >= 80) bar.classList.add("warn");
    }
    meter.hidden = false;
  } catch {
    meter.hidden = true;
  }
}

let _allWorkflows = [];
async function loadWorkflows() {
  try {
    const res = await fetch("/api/workflows");
    if (!res.ok) return;
    const { workflows } = await res.json();
    _allWorkflows = workflows;
    paintWorkflows(workflows);
  } catch {
    /* ignore */
  }
}

function paintWorkflows(list) {
  if (!list.length) {
    myFlowsEl.innerHTML = `<div class="flow-empty">${I18N[lang].no_flows}</div>`;
    return;
  }
  myFlowsEl.innerHTML = list
    .map(
      (w) =>
        `<button class="flow-item" data-auto-id="${w.id}" title="${I18N[lang].open_in_n8n}" style="background:transparent;border:none;font-family:inherit;width:100%;cursor:pointer">
           <svg class="ico"><use href="#i-bolt"/></svg><span>${escapeHtml(w.name)}</span>
         </button>`
    )
    .join("");
  myFlowsEl.querySelectorAll("[data-auto-id]").forEach((b) =>
    b.addEventListener("click", () => openAutomation(b.dataset.autoId, b.querySelector("span").textContent))
  );
}

// Sidebar search filter — matches name AND tags so users can search "#urgent" etc.
const flowSearch = document.getElementById("flowSearch");
if (flowSearch) {
  flowSearch.addEventListener("input", () => {
    const q = flowSearch.value.trim().toLowerCase().replace(/^#/, "");
    if (!q) { paintWorkflows(_allWorkflows); return; }
    paintWorkflows(_allWorkflows.filter((w) => {
      const name = (w.name || "").toLowerCase();
      const tags = (w.tags || "").toLowerCase();
      return name.includes(q) || tags.includes(q);
    }));
  });
}

// Template pre-fill: when arriving from /templates, sessionStorage holds the prompt.
const _prefill = sessionStorage.getItem("flowforge-prefill");
if (_prefill) {
  sessionStorage.removeItem("flowforge-prefill");
  // Apply after init so input is wired up.
  setTimeout(() => {
    input.value = _prefill;
    input.dispatchEvent(new Event("input"));
    input.focus();
    if (hero) hero.style.display = "none";
  }, 100);
}

/* ── Notifications bell (Phase 3) ───────────────────────────── */
const bellBtn = document.getElementById("bellBtn");
const bellPanel = document.getElementById("bellPanel");
const bellList = document.getElementById("bellList");
const bellCount = document.getElementById("bellCount");

// Each notification kind gets its own icon + color stripe so the inbox is
// scannable: failures jump out red, welcomes are indigo, info blue, plan_change amber.
const NOTIF_VISUAL = {
  failure:     { icon: "alert-triangle", kind_class: "failure" },
  welcome:     { icon: "sparkles",       kind_class: "welcome" },
  tip:         { icon: "info",           kind_class: "info" },
  plan_change: { icon: "dollar",         kind_class: "warn" },
  info:        { icon: "info",           kind_class: "info" },
};

async function refreshNotifications() {
  try {
    const { items, unread } = await (window.FF?.api ? FF.api("/api/notifications") : fetch("/api/notifications").then(r => r.json()));
    if (unread > 0) { bellCount.textContent = unread > 99 ? "99+" : unread; bellCount.hidden = false; }
    else { bellCount.hidden = true; }
    if (!items.length) {
      bellList.innerHTML = `<div class="bell-empty">${I18N[lang].no_notifs}</div>`;
      return;
    }
    bellList.innerHTML = items.map((n) => {
      const when = new Date(n.created_at).toLocaleString();
      const v = NOTIF_VISUAL[n.kind] || NOTIF_VISUAL.info;
      const clickable = n.workflow_id ? "notif-clickable" : "";
      const dataWf = n.workflow_id ? `data-workflow-id="${escapeHtml(n.workflow_id)}"` : "";
      return `<div class="notif-row notif-${v.kind_class} ${n.read ? "" : "unread"} ${clickable}" data-id="${n.id}" ${dataWf}>
        <div class="notif-icon">${window.FF?.icon ? FF.icon(v.icon, { size: 16 }) : ""}</div>
        <div class="notif-content">
          <div class="notif-title">${escapeHtml(n.title)}</div>
          ${n.body ? `<div class="notif-body">${escapeHtml(n.body)}</div>` : ""}
          <div class="notif-when">${when}</div>
        </div>
      </div>`;
    }).join("");
    bellList.querySelectorAll("[data-id]").forEach((r) =>
      r.addEventListener("click", async () => {
        const wfId = r.dataset.workflowId;
        await fetch(`/api/notifications/${r.dataset.id}/read`, { method: "POST" });
        if (wfId) {
          // Deep link: open the automation modal directly (we're already in Studio).
          bellPanel.hidden = true;
          openAutomation(wfId, "");
        } else {
          r.classList.remove("unread");
          refreshNotifications();
        }
      })
    );
  } catch { /* ignore */ }
}

if (bellBtn) {
  bellBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const opening = bellPanel.hidden;
    bellPanel.hidden = !opening;
    if (opening) refreshNotifications();
  });
  document.addEventListener("click", (e) => {
    if (!bellPanel.hidden && !bellPanel.contains(e.target) && e.target !== bellBtn) {
      bellPanel.hidden = true;
    }
  });
  // Escape closes the bell — no modal should ever be uncloseable.
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !bellPanel.hidden) bellPanel.hidden = true;
  });
  document.getElementById("markAllRead")?.addEventListener("click", async () => {
    await fetch("/api/notifications/read-all", { method: "POST" });
    refreshNotifications();
  });
  // Initial hydrate + live stream (SSE), with polling as a graceful fallback.
  refreshNotifications();
  startNotificationStream();
}

/* ── Live notification stream (SSE) ──────────────────────────
 * Replaces the 60s polling loop. Falls back to polling automatically when
 * EventSource hits 3 consecutive close events (proxy strips it, offline, etc.).
 *
 * `var` (not `let`) is intentional: the bell block above calls
 * startNotificationStream() before this line runs. `var` hoists the
 * declarations to script start, avoiding TDZ; `let` would throw
 * "Cannot access '_sseFallbackTimer' before initialization".
 */
var _sseRef = null;
var _sseRetries = 0;
var _sseFallbackTimer = null;
function startNotificationStream() {
  if (typeof EventSource === "undefined") {
    if (!_sseFallbackTimer) _sseFallbackTimer = setInterval(refreshNotifications, 60_000);
    return;
  }
  try {
    _sseRef = new EventSource("/api/notifications/stream");
  } catch {
    _sseFallbackTimer = setInterval(refreshNotifications, 60_000);
    return;
  }
  _sseRef.addEventListener("open", () => { _sseRetries = 0; });
  _sseRef.addEventListener("unread", (e) => {
    try {
      const { count } = JSON.parse(e.data);
      if (bellCount) {
        if (count > 0) { bellCount.textContent = count > 99 ? "99+" : count; bellCount.hidden = false; }
        else { bellCount.hidden = true; }
      }
    } catch (e) { console.warn("[sse] bad unread frame", e); }
  });
  _sseRef.addEventListener("notification", (e) => {
    try {
      const n = JSON.parse(e.data);
      // Soft toast for failure / important kinds; quiet for welcome/info.
      if (window.FF?.toast?.show) {
        if (n.kind === "failure") FF.toast.show(n.title || "Automation failed", { kind: "error", duration: 7000 });
        else if (n.kind === "plan_change") FF.toast.show(n.title || "Plan updated", { kind: "success" });
      }
      // Repaint the inbox if the panel is open right now.
      if (bellPanel && !bellPanel.hidden) refreshNotifications();
    } catch (e) { console.warn("[sse] bad notification frame", e); }
  });
  _sseRef.addEventListener("error", () => {
    _sseRetries++;
    if (_sseRetries >= 3 && !_sseFallbackTimer) {
      try { _sseRef.close(); } catch {}
      _sseRef = null;
      _sseFallbackTimer = setInterval(refreshNotifications, 60_000);
    }
  });
}

/* ── Automation detail panel (full Flowforge view; n8n is never shown) ── */
const $a = (id) => document.getElementById(id);
let _currentAuto = null;
let _currentFlow = { nodes: [], connections: {} };
let _flowView = localStorage.getItem("flowforge-flow-view") || "graph"; // "graph" | "list"

function paintFlowView() {
  const el = document.getElementById("flowGraph");
  if (!el) return;
  if (_flowView === "graph") {
    el.innerHTML = renderFlowGraph(_currentFlow.nodes, _currentFlow.connections);
    el.classList.add("graph-mode");
    bindFlowGraph();
  } else {
    el.innerHTML = renderFlow(_currentFlow.nodes, _currentFlow.connections);
    el.classList.remove("graph-mode");
  }
}

// Wire the Graph/List toggle once.
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".fg-view-btn").forEach((b) => {
    if (b.dataset.view === _flowView) b.classList.add("active"); else b.classList.remove("active");
    b.addEventListener("click", () => {
      _flowView = b.dataset.view;
      localStorage.setItem("flowforge-flow-view", _flowView);
      document.querySelectorAll(".fg-view-btn").forEach((x) => x.classList.toggle("active", x.dataset.view === _flowView));
      paintFlowView();
    });
  });
});

function topoOrder(nodes, connections) {
  // Order nodes from triggers down through the flow, stable for branching.
  const map = new Map(nodes.map((n) => [n.name, n]));
  const seen = new Set();
  const order = [];
  const queue = nodes.filter((n) => n.is_trigger).map((n) => n.name);
  // If no detected trigger, just start with first node.
  if (!queue.length && nodes[0]) queue.push(nodes[0].name);
  while (queue.length) {
    const name = queue.shift();
    if (seen.has(name) || !map.has(name)) continue;
    seen.add(name);
    order.push(map.get(name));
    for (const next of connections[name] || []) queue.push(next);
  }
  // Append any orphans we didn't reach.
  for (const n of nodes) if (!seen.has(n.name)) order.push(n);
  return order;
}

function renderFlow(nodes, connections) {
  if (!nodes.length) return `<div class="flow-empty-state">—</div>`;
  const ordered = topoOrder(nodes, connections);
  const T = I18N[lang];
  let html = "";
  ordered.forEach((n, i) => {
    html += `<div class="flow-step ${n.is_trigger ? "trigger" : ""}">
      <div class="flow-step-num">${i + 1}</div>
      <div class="flow-step-body">
        <div class="flow-step-type">${n.is_trigger ? T.trigger_label + " · " : ""}${escapeHtml(n.type)}</div>
        <div class="flow-step-name">${escapeHtml(n.name || n.type)}</div>
      </div>
    </div>`;
    if (i < ordered.length - 1) {
      html += `<div class="flow-arrow"><svg class="ico"><use href="#i-arrow-down"/></svg></div>`;
    }
  });
  return html;
}

/* ── Real automation graph (SVG with bezier connections) ────────
   Auto-layout: BFS assigns level (column); siblings stack as rows.
   Handles branching (Switch → multiple outputs) and cycles (poll loops).
   This is what makes us competitive with n8n/Make/Zapier visually. */
function computeNodeLevels(nodes, connections) {
  const map = new Map(nodes.map((n) => [n.name, n]));
  const level = new Map();
  const queue = [];
  // Triggers are level 0; if none, the first node is the entrypoint.
  for (const n of nodes) {
    if (n.is_trigger) { level.set(n.name, 0); queue.push(n.name); }
  }
  if (queue.length === 0 && nodes[0]) { level.set(nodes[0].name, 0); queue.push(nodes[0].name); }
  while (queue.length) {
    const cur = queue.shift();
    const curLvl = level.get(cur);
    for (const next of connections[cur] || []) {
      if (!map.has(next)) continue;
      const existing = level.get(next);
      if (existing === undefined || existing <= curLvl) {
        level.set(next, curLvl + 1);
        queue.push(next);
      }
    }
  }
  // Any unreached nodes — orphan steps — placed at the start.
  for (const n of nodes) if (!level.has(n.name)) level.set(n.name, 0);
  return level;
}

// Pick a small SVG icon name from an n8n node type (friendly bucket).
function iconForStep(node) {
  const raw = (node.raw_type || node.type || "").toLowerCase();
  if (/trigger|webhook|cron|schedule/.test(raw)) return "clock";
  if (/http/.test(raw)) return "globe";
  if (/wait|delay/.test(raw)) return "clock";
  if (/if|switch|branch/.test(raw)) return "grid";
  if (/set|function|code/.test(raw)) return "code";
  if (/telegram/.test(raw)) return "send";
  if (/slack/.test(raw)) return "send";
  if (/email|gmail/.test(raw)) return "inbox";
  if (/openai|ai|llm/.test(raw)) return "sparkles";
  if (/sheets|notion/.test(raw)) return "file";
  return "bolt";
}

function renderFlowGraph(nodes, connections) {
  if (!nodes.length) return `<div class="flow-empty-state">—</div>`;

  const levels = computeNodeLevels(nodes, connections);
  const byLevel = new Map();
  for (const [name, lvl] of levels) {
    if (!byLevel.has(lvl)) byLevel.set(lvl, []);
    byLevel.get(lvl).push(name);
  }
  const sorted = [...byLevel.keys()].sort((a, b) => a - b);
  const nodeMap = new Map(nodes.map((n) => [n.name, n]));

  // Layout: column per level, row per sibling.
  const NODE_W = 200, NODE_H = 64;
  const COL_GAP = 70, ROW_GAP = 22;
  const PAD = 24;

  const pos = {};
  let maxRowCount = 0;
  for (const lvl of sorted) {
    const names = byLevel.get(lvl);
    names.forEach((name, i) => {
      pos[name] = { x: PAD + lvl * (NODE_W + COL_GAP), y: PAD + i * (NODE_H + ROW_GAP) };
    });
    maxRowCount = Math.max(maxRowCount, names.length);
  }
  const colCount = sorted.length;
  const width = PAD * 2 + colCount * NODE_W + Math.max(0, colCount - 1) * COL_GAP;
  const height = PAD * 2 + maxRowCount * NODE_H + Math.max(0, maxRowCount - 1) * ROW_GAP;

  // Edges — bezier from output (right edge) to input (left edge).
  let edges = "";
  for (const [from, tos] of Object.entries(connections || {})) {
    const a = pos[from]; if (!a) continue;
    for (const to of tos) {
      const b = pos[to]; if (!b) continue;
      const x1 = a.x + NODE_W, y1 = a.y + NODE_H / 2;
      const x2 = b.x,            y2 = b.y + NODE_H / 2;
      const c1x = x1 + Math.min(80, COL_GAP * 0.7);
      const c2x = x2 - Math.min(80, COL_GAP * 0.7);
      edges += `<path class="fg-edge" d="M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}" marker-end="url(#fg-arrow)"/>`;
    }
  }

  // Nodes — group with icon badge + type label + node name.
  let nodesHtml = "";
  for (const [name, p] of Object.entries(pos)) {
    const n = nodeMap.get(name); if (!n) continue;
    const iconName = iconForStep(n);
    const sym = (window.FF?.icon ? FF.icon(iconName, { size: 14 }) : "").replace('class="ico"', 'class="ico fg-ico"');
    nodesHtml += `<g class="fg-node ${n.is_trigger ? "fg-trigger" : ""}" transform="translate(${p.x},${p.y})" data-name="${escapeHtml(name)}">
      <rect class="fg-rect" width="${NODE_W}" height="${NODE_H}" rx="12"/>
      <foreignObject x="10" y="${(NODE_H - 28) / 2}" width="28" height="28">
        <div xmlns="http://www.w3.org/1999/xhtml" class="fg-icon-badge">${sym}</div>
      </foreignObject>
      <text class="fg-type" x="48" y="22">${escapeHtml(n.type)}</text>
      <text class="fg-name" x="48" y="44">${escapeHtml((n.name || n.type).slice(0, 22))}</text>
    </g>`;
  }

  return `
    <div class="fg-wrap">
      <div class="fg-toolbar">
        <div class="fg-zoom-group">
          <button class="fg-zoom-btn" type="button" data-z="out" aria-label="Zoom out">${FF.icon("x", { size: 12 })}</button>
          <span class="fg-zoom-level" id="fgZoomLevel">100%</span>
          <button class="fg-zoom-btn" type="button" data-z="in" aria-label="Zoom in">${FF.icon("plus", { size: 12 })}</button>
        </div>
        <button class="fg-fit-btn" type="button" data-z="fit">${lang === "ar" ? "ملاءمة" : "Fit"}</button>
      </div>
      <div class="fg-viewport" id="fgViewport">
        <svg class="fg-svg" id="fgSvg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet">
          <defs>
            <marker id="fg-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="#94a3b8"/>
            </marker>
            <linearGradient id="fg-trigger-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#6366f1"/>
              <stop offset="100%" stop-color="#8b5cf6"/>
            </linearGradient>
          </defs>
          ${edges}
          ${nodesHtml}
        </svg>
      </div>
    </div>
  `;
}

// Wire pan/zoom + click highlighting once the graph is in the DOM.
function bindFlowGraph() {
  const viewport = document.getElementById("fgViewport");
  const svg = document.getElementById("fgSvg");
  const zoomLabel = document.getElementById("fgZoomLevel");
  if (!viewport || !svg) return;
  let scale = 1, tx = 0, ty = 0;
  let dragging = false, lastX = 0, lastY = 0;

  function apply() {
    svg.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    if (zoomLabel) zoomLabel.textContent = `${Math.round(scale * 100)}%`;
  }
  function zoomBy(delta, cx, cy) {
    const newScale = Math.max(0.4, Math.min(2.5, scale + delta));
    if (newScale === scale) return;
    // Zoom around point (cx, cy) within viewport
    const rect = viewport.getBoundingClientRect();
    const px = cx - rect.left - tx;
    const py = cy - rect.top - ty;
    tx -= px * (newScale / scale - 1);
    ty -= py * (newScale / scale - 1);
    scale = newScale;
    apply();
  }
  function fit() {
    const vw = viewport.clientWidth, vh = viewport.clientHeight;
    const sw = svg.viewBox.baseVal.width, sh = svg.viewBox.baseVal.height;
    const s = Math.min(vw / sw, vh / sh, 1) * 0.95;
    scale = s;
    tx = (vw - sw * s) / 2;
    ty = (vh - sh * s) / 2;
    apply();
  }

  viewport.querySelectorAll("[data-z]").forEach((b) => {
    b.addEventListener("click", () => {
      const z = b.dataset.z;
      if (z === "in") zoomBy(0.15, viewport.getBoundingClientRect().left + viewport.clientWidth / 2, viewport.getBoundingClientRect().top + viewport.clientHeight / 2);
      else if (z === "out") zoomBy(-0.15, viewport.getBoundingClientRect().left + viewport.clientWidth / 2, viewport.getBoundingClientRect().top + viewport.clientHeight / 2);
      else if (z === "fit") fit();
    });
  });

  viewport.addEventListener("wheel", (e) => {
    if (!e.ctrlKey && !e.metaKey && !e.shiftKey) return; // require modifier so plain scroll doesn't fight users
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 0.1 : -0.1, e.clientX, e.clientY);
  }, { passive: false });

  viewport.addEventListener("mousedown", (e) => {
    if (e.target.closest(".fg-node")) return;
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    viewport.style.cursor = "grabbing";
  });
  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    tx += e.clientX - lastX; ty += e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    apply();
  });
  window.addEventListener("mouseup", () => {
    if (dragging) { dragging = false; viewport.style.cursor = "grab"; }
  });

  svg.querySelectorAll(".fg-node").forEach((n) => {
    n.addEventListener("click", (e) => {
      e.stopPropagation();
      svg.querySelectorAll(".fg-node").forEach((x) => x.classList.remove("fg-active"));
      n.classList.add("fg-active");
    });
  });

  fit();
}

function timeAgo(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  const sec = Math.round((Date.now() - d.getTime()) / 1000);
  if (sec < 60) return lang === "ar" ? "قبل لحظات" : "just now";
  if (sec < 3600) return lang === "ar" ? `قبل ${Math.floor(sec / 60)} دقيقة` : `${Math.floor(sec / 60)} min ago`;
  if (sec < 86400) return lang === "ar" ? `قبل ${Math.floor(sec / 3600)} ساعة` : `${Math.floor(sec / 3600)}h ago`;
  return d.toLocaleString();
}

async function openAutomation(id, name) {
  _currentAuto = id;
  const T = I18N[lang];
  const loading = lang === "ar" ? "جارٍ التحميل…" : "Loading…";
  $a("autoModal").hidden = false;
  $a("autoModalTitle").textContent = name || loading;
  $a("autoStatusPill").textContent = loading;
  $a("autoStatusPill").className = "pill";
  $a("autoSteps").textContent = loading;
  $a("autoCreated").textContent = loading;
  $a("autoToggleLabel").textContent = loading;
  $a("autoError").textContent = "";
  $a("flowGraph").innerHTML = `<div class="flow-empty-state">${T.loading_steps}</div>`;
  $a("runsList").innerHTML = `<div class="flow-empty-state">${T.loading_runs}</div>`;
  // Reset to Steps tab
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === "steps"));
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === "tab-steps"));

  try {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 15000);
    const res = await fetch(`/api/automations/${id}`, { signal: ctrl.signal });
    clearTimeout(timeout);
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try { msg = (await res.json()).error || msg; } catch {}
      throw new Error(msg);
    }
    const d = await res.json();
    $a("autoModalTitle").textContent = d.name || name || "Automation";
    $a("autoStatusPill").textContent = d.active ? T.active : T.inactive;
    $a("autoStatusPill").className = "pill " + (d.active ? "ok" : "");
    $a("autoSteps").textContent = d.stepCount ?? d.steps ?? "—";
    $a("autoCreated").textContent = d.createdAt ? new Date(d.createdAt).toLocaleString() : "—";
    $a("autoToggleLabel").textContent = d.active ? T.deactivate : T.activate;
    $a("autoToggle").dataset.next = d.active ? "deactivate" : "activate";
    // Cache for the view toggle.
    _currentFlow = { nodes: d.nodes || [], connections: d.connections || {} };
    paintFlowView();
    loadTags(id);
  } catch (err) {
    const msg = err.name === "AbortError"
      ? (lang === "ar" ? "تأخر الاتصال. حاول مرة أخرى." : "Took too long to load. Try again.")
      : (err.message || (lang === "ar" ? "تعذّر التحميل." : "Could not load."));
    $a("autoError").textContent = msg;
  }
}

/* ── Tags on the automation modal (Phase 3 polish) ────────────── */
let _currentTags = []; // current chip list for the open modal

function paintTags() {
  const row = document.getElementById("autoTagsRow");
  if (!row) return;
  if (!_currentTags.length) {
    row.innerHTML = `<span class="tag-chip-empty">${I18N[lang].no_tags}</span>`;
    return;
  }
  row.innerHTML = _currentTags.map((t, i) => `
    <span class="tag-chip">
      <span class="tag-chip-label">${escapeHtml(t)}</span>
      <button class="tag-chip-x" data-i="${i}" aria-label="Remove">${window.FF?.icon ? FF.icon("x", { size: 10 }) : "×"}</button>
    </span>
  `).join("");
  row.querySelectorAll("[data-i]").forEach((b) =>
    b.addEventListener("click", async () => {
      _currentTags.splice(+b.dataset.i, 1);
      paintTags();
      await saveTags();
    })
  );
}

async function saveTags() {
  if (!_currentAuto) return;
  try {
    await fetch(`/api/automations/${_currentAuto}/tags`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tags: _currentTags.join(",") }),
    });
    // Update the workflow row in the sidebar's cached list so search-by-tag works immediately.
    const wf = _allWorkflows.find((w) => w.id === _currentAuto);
    if (wf) wf.tags = _currentTags.join(",");
  } catch (err) {
    FF?.toast?.show(err.message, { type: "error" });
  }
}

async function loadTags(id) {
  try {
    const res = await fetch(`/api/automations/${id}/tags`);
    if (!res.ok) return;
    const { tags } = await res.json();
    _currentTags = (tags || "").split(",").map((t) => t.trim()).filter(Boolean);
  } catch { _currentTags = []; }
  paintTags();
}

// Tag input — Enter to add.
document.addEventListener("DOMContentLoaded", () => {
  const tagInput = document.getElementById("autoTagsInput");
  if (!tagInput) return;
  tagInput.addEventListener("keydown", async (e) => {
    if (e.key !== "Enter" || !tagInput.value.trim()) return;
    e.preventDefault();
    const t = tagInput.value.trim().replace(/,/g, "");
    if (t && !_currentTags.includes(t)) {
      _currentTags.push(t);
      paintTags();
      await saveTags();
    }
    tagInput.value = "";
  });
});

async function loadRuns(id) {
  const T = I18N[lang];
  try {
    const res = await fetch(`/api/automations/${id}/runs`);
    if (!res.ok) throw new Error((await res.json()).error || `HTTP ${res.status}`);
    const { runs } = await res.json();
    if (!runs?.length) {
      $a("runsList").innerHTML = `<div class="flow-empty-state">${T.no_runs}</div>`;
      return;
    }
    $a("runsList").innerHTML = runs
      .map((r) => {
        const cls = r.status === "success" ? "success" : r.status === "error" || r.status === "failed" ? "error" : "running";
        return `<div class="run-row">
          <span class="run-status ${cls}"></span>
          <span class="run-when">${escapeHtml(r.status || "—")}</span>
          <span class="run-label">${T.run_started} ${timeAgo(r.startedAt)}</span>
        </div>`;
      })
      .join("");
  } catch (err) {
    $a("runsList").innerHTML = `<div class="flow-empty-state">${escapeHtml(err.message)}</div>`;
  }
}

// Tab switching + lazy-load runs when the Runs tab is opened
document.querySelectorAll(".tab").forEach((t) =>
  t.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("active", x === t));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${t.dataset.tab}`));
    if (t.dataset.tab === "runs" && _currentAuto) loadRuns(_currentAuto);
  })
);

// Rename
document.getElementById("autoRename").addEventListener("click", async () => {
  if (!_currentAuto) return;
  const current = $a("autoModalTitle").textContent;
  const next = prompt(I18N[lang].rename_prompt, current);
  if (!next || next === current) return;
  try {
    const res = await fetch(`/api/automations/${_currentAuto}/rename`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: next }),
    });
    if (!res.ok) throw new Error((await res.json()).error || "Failed.");
    $a("autoModalTitle").textContent = next;
    loadWorkflows();
  } catch (err) {
    $a("autoError").textContent = err.message;
  }
});

// Run-once
document.getElementById("autoRun").addEventListener("click", async (e) => {
  if (!_currentAuto) return;
  e.currentTarget.disabled = true;
  $a("autoError").textContent = "";
  try {
    const res = await fetch(`/api/automations/${_currentAuto}/run`, { method: "POST" });
    if (!res.ok) throw new Error((await res.json()).error || "Failed.");
    // Switch to Runs tab and refresh
    document.querySelector('.tab[data-tab="runs"]').click();
  } catch (err) {
    $a("autoError").textContent = err.message;
  } finally {
    e.currentTarget.disabled = false;
  }
});

function closeAutomation() { $a("autoModal").hidden = true; _currentAuto = null; }
document.getElementById("autoModalClose").addEventListener("click", closeAutomation);
document.getElementById("autoModal").addEventListener("click", (e) => { if (e.target.id === "autoModal") closeAutomation(); });
// Esc anywhere closes any open modal — so a stuck modal can never trap the user.
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const m = document.getElementById("autoModal");
  if (m && !m.hidden) closeAutomation();
});

document.getElementById("autoToggle").addEventListener("click", async (e) => {
  if (!_currentAuto) return;
  const action = e.currentTarget.dataset.next;
  e.currentTarget.disabled = true;
  try {
    const res = await fetch(`/api/automations/${_currentAuto}/${action}`, { method: "POST" });
    if (!res.ok) throw new Error((await res.json()).error || "Failed.");
    await openAutomation(_currentAuto, $a("autoModalTitle").textContent);
  } catch (err) {
    $a("autoError").textContent = err.message;
  } finally {
    e.currentTarget.disabled = false;
  }
});

document.getElementById("autoDelete").addEventListener("click", async () => {
  if (!_currentAuto) return;
  const ok = window.FF?.toast?.confirm
    ? await FF.toast.confirm(I18N[lang].confirm_delete, { danger: true, confirmLabel: I18N[lang].delete })
    : confirm(I18N[lang].confirm_delete);
  if (!ok) return;
  try {
    const res = await fetch(`/api/automations/${_currentAuto}`, { method: "DELETE" });
    if (!res.ok) throw new Error((await res.json()).error || "Failed.");
    closeAutomation();
    loadWorkflows();
    FF?.toast?.show(lang === "ar" ? "تم الحذف." : "Deleted.", { type: "success" });
  } catch (err) {
    $a("autoError").textContent = err.message;
    FF?.toast?.show(err.message, { type: "error" });
  }
});

initAuth();

/* ── Input behaviour ─────────────────────────────────────────── */
input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 200) + "px";
});
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    form.requestSubmit();
  }
});

/* ── Suggestion cards + sidebar examples (language-aware) ────── */
document.querySelectorAll("[data-prompt-en]").forEach((el) => {
  el.addEventListener("click", () => {
    if (sendBtn.disabled) return;
    input.value = el.getAttribute(`data-prompt-${lang}`) || el.getAttribute("data-prompt-en");
    form.requestSubmit();
  });
});

/* ── New automation (reset) ──────────────────────────────────── */
resetBtn.addEventListener("click", async () => {
  await fetch("/api/reset", { method: "POST" });
  chat.querySelectorAll(".msg, .working").forEach((n) => n.remove());
  if (hero) hero.style.display = "";
  input.focus();
});

/* ── Rendering ───────────────────────────────────────────────── */
function escapeHtml(s) {
  return s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
}
function inline(s) {
  return s
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
}
function render(text) {
  const lines = escapeHtml(text).split("\n");
  let html = "", inList = false;
  for (const line of lines) {
    const bullet = line.match(/^\s*[-*]\s+(.*)/);
    if (bullet) {
      if (!inList) { html += "<ul>"; inList = true; }
      html += `<li>${inline(bullet[1])}</li>`;
    } else {
      if (inList) { html += "</ul>"; inList = false; }
      html += line.trim() ? `<div>${inline(line)}</div>` : "<br>";
    }
  }
  if (inList) html += "</ul>";
  return html;
}

function addMessage(role, text) {
  if (hero) hero.style.display = "none";
  const msg = document.createElement("div");
  msg.className = `msg ${role}`;
  const avatar = document.createElement("div");
  avatar.className = `avatar ${role === "user" ? "me" : "ai"}`;
  avatar.innerHTML = role === "user" ? USER : BOLT;
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.innerHTML = render(text);
  msg.appendChild(avatar);
  msg.appendChild(bubble);
  chat.appendChild(msg);
  chat.scrollTop = chat.scrollHeight;
  return bubble;
}

/* Inline automation card — drops a live SVG graph of the just-built
 * automation straight into the chat thread, so the user sees what the
 * agent produced without hunting through the sidebar. Clicking the card
 * opens the full modal. */
async function renderInlineAutomation(id, name) {
  if (hero) hero.style.display = "none";
  const card = document.createElement("div");
  card.className = "msg inline-auto";
  card.innerHTML = `
    <div class="avatar ai">${BOLT}</div>
    <div class="inline-auto-card" data-auto-id="${escapeHtml(id)}">
      <div class="inline-auto-head">
        <div class="inline-auto-title">
          <span class="inline-auto-badge">${FF.icon("check-circle", { size: 14 })} ${lang === "ar" ? "تم البناء" : "Built"}</span>
          <span class="inline-auto-name">${escapeHtml(name || "Untitled")}</span>
        </div>
        <button class="inline-auto-open" type="button">
          ${lang === "ar" ? "فتح" : "Open"} ${FF.icon("arrow-right", { size: 13 })}
        </button>
      </div>
      <div class="inline-auto-graph"><div class="flow-empty-state">${lang === "ar" ? "جاري رسم المخطط…" : "Drawing graph…"}</div></div>
      <div class="inline-auto-foot">
        <button class="inline-auto-action" data-act="activate" type="button">${FF.icon("power", { size: 13 })} ${lang === "ar" ? "تفعيل" : "Activate"}</button>
        <button class="inline-auto-action" data-act="run" type="button">${FF.icon("play", { size: 13 })} ${lang === "ar" ? "تشغيل" : "Run once"}</button>
      </div>
    </div>
  `;
  chat.appendChild(card);
  chat.scrollTop = chat.scrollHeight;

  // Fetch the workflow detail and paint the graph.
  try {
    const d = await fetch(`/api/automations/${encodeURIComponent(id)}`).then((r) => r.json());
    const graphEl = card.querySelector(".inline-auto-graph");
    if (d?.nodes?.length) {
      graphEl.innerHTML = renderFlowGraph(d.nodes, d.connections || {});
      graphEl.classList.add("graph-mode");
      // The bindFlowGraph helper looks up #fgViewport by id. Inline cards
      // skip the toolbar wiring — the graph is read-only here, the user
      // clicks "Open" for the interactive modal.
    } else {
      graphEl.innerHTML = `<div class="flow-empty-state">${lang === "ar" ? "لا توجد خطوات" : "No steps yet"}</div>`;
    }
  } catch (e) {
    const graphEl = card.querySelector(".inline-auto-graph");
    if (graphEl) graphEl.innerHTML = `<div class="flow-empty-state">${escapeHtml(e.message || "load failed")}</div>`;
  }

  // Open / Activate / Run actions wired to existing endpoints.
  card.querySelector(".inline-auto-open")?.addEventListener("click", () => openAutomation(id, name));
  card.querySelector('[data-act="activate"]')?.addEventListener("click", async (e) => {
    e.currentTarget.disabled = true;
    try {
      await fetch(`/api/automations/${encodeURIComponent(id)}/activate`, { method: "POST" });
      FF?.toast?.show?.(lang === "ar" ? "تم التفعيل" : "Activated", { type: "success" });
      loadWorkflows();
    } catch (err) {
      FF?.toast?.show?.(err.message, { type: "error" });
    } finally { e.currentTarget.disabled = false; }
  });
  card.querySelector('[data-act="run"]')?.addEventListener("click", async (e) => {
    e.currentTarget.disabled = true;
    try {
      await fetch(`/api/automations/${encodeURIComponent(id)}/run`, { method: "POST" });
      FF?.toast?.show?.(lang === "ar" ? "بدأ التشغيل" : "Run started", { type: "success" });
    } catch (err) {
      FF?.toast?.show?.(err.message, { type: "error" });
    } finally { e.currentTarget.disabled = false; }
  });
}

function makeWorking() {
  if (hero) hero.style.display = "none";
  const wrap = document.createElement("div");
  wrap.className = "working build-live";
  wrap.innerHTML = `
    <div class="avatar ai">${BOLT}</div>
    <div class="build-panel">
      <div class="build-head">
        <span class="build-title">${lang === "ar" ? "أبني أتمتتك" : "Building your automation"}</span>
        <span class="typing"><span></span><span></span><span></span></span>
      </div>
      <ol class="build-steps"></ol>
    </div>`;
  chat.appendChild(wrap);
  chat.scrollTop = chat.scrollHeight;
  const stepsEl = wrap.querySelector(".build-steps");
  const seen = new Set();
  let lastLi = null;

  function markLastDone() {
    if (lastLi) { lastLi.classList.remove("active"); lastLi.classList.add("done");
      const ic = lastLi.querySelector(".build-step-ic");
      if (ic) ic.innerHTML = FF.icon("check-circle", { size: 14 }); }
  }
  return {
    // Each tool the agent calls becomes a visible, accumulating build step.
    setTool: (name) => {
      const text = I18N[lang].tools[name] || I18N[lang].working;
      // Collapse repeats (the agent often calls search/get many times) into one line.
      const key = text;
      if (seen.has(key)) return;
      seen.add(key);
      markLastDone();
      const li = document.createElement("li");
      li.className = "build-step active";
      li.innerHTML = `<span class="build-step-ic">${FF.icon("loader", { size: 14 })}</span><span>${text}</span>`;
      stepsEl.appendChild(li);
      lastLi = li;
      chat.scrollTop = chat.scrollHeight;
    },
    remove: () => { markLastDone(); wrap.remove(); },
  };
}

/* ── Submit ──────────────────────────────────────────────────── */
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const message = input.value.trim();
  if (!message || sendBtn.disabled) return;

  addMessage("user", message);
  input.value = "";
  input.style.height = "auto";
  sendBtn.disabled = true;

  const working = makeWorking();

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    if (res.status === 401) { location.href = "/login.html"; return; }
    if (res.status === 402 || res.status === 429) {
      working.remove();
      const data = await res.json().catch(() => ({}));
      FF?.toast?.show(data.error || (res.status === 429
        ? (lang === "ar" ? "أرسلت رسائل كثيرة بسرعة. تمهّل لحظة." : "Too many messages — slow down a moment.")
        : (lang === "ar" ? "تم تجاوز حد خطتك." : "Plan limit reached.")),
        { type: "warn", duration: 8000 });
      return;
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        let evt;
        try { evt = JSON.parse(line); }
        catch { continue; /* ignore malformed line, don't break the stream */ }
        if (evt.type === "ping") continue; // keep-alive heartbeat
        if (evt.type === "tool") working.setTool(evt.name);
        else if (evt.type === "created") {
          // Stream the just-built automation into the chat as an inline graph
          // card the moment the agent finishes the create-workflow tool call.
          renderInlineAutomation(evt.id, evt.name);
        }
        else if (evt.type === "reply") {
          working.remove();
          addMessage("assistant", evt.text || I18N[lang].done);
          if (evt.workflowsChanged) { loadWorkflows(); loadUsageMeter(); }
        }
        else if (evt.type === "limit") {
          // Paywall: a plan-limit blocked something mid-build (e.g. automation cap reached).
          FF?.toast?.show(evt.text || I18N[lang].over_limit_create, { type: "warn", duration: 8000 });
        }
        else if (evt.type === "error") { working.remove(); addMessage("assistant", "⚠️ " + evt.text); }
      }
    }
  } catch (err) {
    working.remove();
    addMessage("assistant", "⚠️ " + I18N[lang].conn_err + (err.message || "stream interrupted"));
  } finally {
    sendBtn.disabled = false;
    input.focus();
  }
});
