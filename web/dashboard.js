const lang = FF.lang;
const T = {
  en: {
    brand_tag: "Automation Studio", back_to_studio: "Back to Studio",
    studio: "Studio", dashboard: "Activity", templates: "Templates", connections: "Connections", settings: "Settings",
    dash_title: "Activity", dash_sub: "How your automations are doing across all runs.",
    recent_runs: "Recent runs", top_failing: "Top failing automations",
    none: "None — everything's healthy.",
    none_healthy: "Nothing's failed in the last 7 days. Looking healthy.",
    none_idle: "No runs yet. Activate an automation in the Studio and it'll start showing up here.",
    loading: "Loading…",
    runs_total: "Total runs", runs_success: "Successful", runs_failed: "Failed",
    success_rate: "Success rate", automations_active: "Active automations",
    no_automations: "You haven't created any automations yet. Head to the Studio to build one.",
    open_studio: "Open Studio",
    just_now: "just now", min_ago: "min ago", h_ago: "h ago", d_ago: "d ago",
    status_success: "success", status_failed: "failed", status_running: "running",
    last_7_days: "Last 7 days",
    insights_title: "This week",
    insights_excellent: "Excellent reliability",
    insights_healthy: "Healthy",
    insights_watch: "Needs attention",
    insights_quiet: "Quiet week",
    insights_runs: "runs",
    insights_success_rate: "success",
    insights_peak: "Peak day",
    insights_trend_up: "Pace climbing",
    insights_trend_down: "Pace easing",
    insights_trend_flat: "Steady pace",
    insights_idle: "Idle automations",
    insights_idle_help: "These haven't run in 7 days. Check their schedule or activation.",
    insights_empty: "Activate an automation in the Studio to start seeing weekly trends here.",
  },
  ar: {
    brand_tag: "استوديو الأتمتة", back_to_studio: "العودة إلى الاستوديو",
    studio: "الاستوديو", dashboard: "النشاط", templates: "القوالب", connections: "الاتصالات", settings: "الإعدادات",
    dash_title: "النشاط", dash_sub: "أداء أتمتاتك عبر جميع التشغيلات.",
    recent_runs: "آخر التشغيلات", top_failing: "أعلى الأتمتات فشلًا",
    none: "لا شيء — كل شيء سليم.",
    none_healthy: "لا فشل خلال الأيام الـ7 الماضية. كل شيء سليم.",
    none_idle: "لا توجد تشغيلات بعد. فعّل أتمتة في الاستوديو وستظهر هنا.",
    loading: "جارٍ التحميل…",
    runs_total: "إجمالي التشغيلات", runs_success: "ناجحة", runs_failed: "فاشلة",
    success_rate: "معدل النجاح", automations_active: "أتمتات نشطة",
    no_automations: "لم تنشئ أي أتمتة بعد. توجّه إلى الاستوديو لإنشاء واحدة.",
    open_studio: "افتح الاستوديو",
    just_now: "قبل لحظات", min_ago: "د", h_ago: "س", d_ago: "ي",
    status_success: "نجاح", status_failed: "فشل", status_running: "قيد التشغيل",
    last_7_days: "آخر 7 أيام",
    insights_title: "هذا الأسبوع",
    insights_excellent: "موثوقية ممتازة",
    insights_healthy: "أداء سليم",
    insights_watch: "يستدعي الانتباه",
    insights_quiet: "أسبوع هادئ",
    insights_runs: "تشغيلة",
    insights_success_rate: "نجاح",
    insights_peak: "اليوم الأعلى",
    insights_trend_up: "الإيقاع يتسارع",
    insights_trend_down: "الإيقاع يهدأ",
    insights_trend_flat: "إيقاع ثابت",
    insights_idle: "أتمتات خاملة",
    insights_idle_help: "لم تُشغَّل خلال 7 أيام. راجع جدولتها أو تفعيلها.",
    insights_empty: "فعّل أتمتة في الاستوديو لترى ملخصك الأسبوعي هنا.",
  },
}[lang];
FF.applyTranslations(T);

(async () => {
  const me = await FF.requireAuth();
  if (!me) return;
  FF.bindUserBox(me);

  try {
    const s = await FF.api("/api/dashboard/stats");
    renderInsights(s.insights);
    renderStats(s);
    renderRecent(s);
    renderTopFailing(s);
  } catch (err) {
    FF.toast.show(err.message, { type: "error" });
  }
})();

// ── "This Week" insights — rule-based hero panel above the stat tiles ───
function renderInsights(ix) {
  const el = document.getElementById("dashInsights");
  if (!el || !ix) return;

  // No automations + no runs → don't show the panel at all; the stat tiles
  // already say "0" and the recent-runs card already prompts the user.
  if ((ix.automations_total || 0) === 0) { el.hidden = true; return; }
  el.hidden = false;

  // Verdict — drives panel color + headline.
  let verdict = "quiet", verdictLabel = T.insights_quiet, verdictAccent = "neutral";
  if (ix.week_total > 0) {
    if (ix.reliability === "excellent") { verdict = "ok"; verdictLabel = T.insights_excellent; verdictAccent = "ok"; }
    else if (ix.reliability === "healthy") { verdict = "ok"; verdictLabel = T.insights_healthy; verdictAccent = "ok"; }
    else { verdict = "watch"; verdictLabel = T.insights_watch; verdictAccent = "warn"; }
  }

  const trendLabel = ix.trend_delta > 25 ? T.insights_trend_up
                  : ix.trend_delta < -25 ? T.insights_trend_down
                  : T.insights_trend_flat;
  const trendIcon  = ix.trend_delta > 25 ? "trending-up"
                  : ix.trend_delta < -25 ? "trending-down"
                  : "activity";

  // KPI chips inside the panel.
  const chips = [];
  chips.push(`<span class="dash-ix-chip"><span class="dash-ix-chip-icon">${FF.icon("play", { size: 14 })}</span><b>${ix.week_total}</b> ${T.insights_runs}</span>`);
  if (ix.week_rate != null) {
    chips.push(`<span class="dash-ix-chip"><span class="dash-ix-chip-icon">${FF.icon("check-circle", { size: 14 })}</span><b>${ix.week_rate}%</b> ${T.insights_success_rate}</span>`);
  }
  chips.push(`<span class="dash-ix-chip"><span class="dash-ix-chip-icon">${FF.icon(trendIcon, { size: 14 })}</span>${trendLabel}</span>`);
  if (ix.peak_day) {
    const d = new Date(ix.peak_day.day);
    const dayName = d.toLocaleDateString(lang === "ar" ? "ar" : "en", { weekday: "short" });
    chips.push(`<span class="dash-ix-chip"><span class="dash-ix-chip-icon">${FF.icon("calendar", { size: 14 })}</span>${T.insights_peak}: <b>${dayName}</b> (${ix.peak_day.total})</span>`);
  }

  // Idle automations block (collapsible feel via simple list).
  let idle = "";
  if (ix.idle_automations?.length) {
    idle = `<div class="dash-ix-idle">
      <div class="dash-ix-idle-head">${FF.icon("clock", { size: 14 })} <b>${T.insights_idle}</b> · ${ix.idle_automations.length}</div>
      <div class="dash-ix-idle-help">${T.insights_idle_help}</div>
      <div class="dash-ix-idle-list">${ix.idle_automations.map((a) =>
        `<a class="dash-ix-idle-item" href="/app#automation=${encodeURIComponent(a.id)}">${FF.escapeHtml(a.name)}${FF.icon("arrow-right", { size: 12 })}</a>`
      ).join("")}</div>
    </div>`;
  }

  // Quiet-week empty body.
  const body = ix.week_total === 0
    ? `<div class="dash-ix-empty">${T.insights_empty}</div>`
    : `<div class="dash-ix-chips">${chips.join("")}</div>${idle}`;

  el.className = `dash-insights ${verdictAccent}`;
  el.innerHTML = `
    <div class="dash-ix-head">
      <div class="dash-ix-title">${FF.icon("sparkles", { size: 18 })} <span>${T.insights_title}</span></div>
      <div class="dash-ix-verdict dash-ix-verdict-${verdict}">${verdictLabel}</div>
    </div>
    ${body}
  `;
}

// ── 7-day sparkline as inline SVG (no chart library) ─────────────
function sparkline(values, { width = 80, height = 24, stroke = "rgba(255,255,255,0.85)", fill = "rgba(255,255,255,0.18)" } = {}) {
  const arr = values && values.length ? values : [0];
  const max = Math.max(1, ...arr);
  const stepX = arr.length > 1 ? width / (arr.length - 1) : 0;
  // Build bars instead of a line — easier to read at this size.
  const barW = width / arr.length - 2;
  const bars = arr.map((v, i) => {
    const h = Math.max(2, (v / max) * (height - 2));
    const x = i * (barW + 2);
    const y = height - h;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="${fill}" stroke="${stroke}" stroke-width="0.5"/>`;
  }).join("");
  return `<svg class="dash-spark" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true">${bars}</svg>`;
}

function renderStats(s) {
  const series = s.series_7d || [];
  const totals = series.map((d) => d.total || 0);
  const successes = series.map((d) => d.success || 0);
  const failures = series.map((d) => d.failed || 0);

  const tileWithSpark = (iconName, label, value, color, sparkValues) => `
    <div class="dash-tile">
      <div class="dash-tile-icon" style="background:${color};color:#fff">${FF.icon(iconName, { size: 18 })}</div>
      <div class="dash-tile-body">
        <div class="dash-tile-val">${value}</div>
        <div class="dash-tile-label">${label}</div>
        ${sparkValues ? `<div class="dash-tile-spark-wrap" title="${T.last_7_days}" style="color:${color.replace("linear-gradient(135deg,", "").replace(/,.*/, "")}">${sparkline(sparkValues, { stroke: "rgba(99,102,241,.7)", fill: "rgba(99,102,241,.15)" })}</div>` : ""}
      </div>
    </div>`;

  const tile = (iconName, label, value, color) => `
    <div class="dash-tile">
      <div class="dash-tile-icon" style="background:${color};color:#fff">${FF.icon(iconName, { size: 18 })}</div>
      <div class="dash-tile-body">
        <div class="dash-tile-val">${value}</div>
        <div class="dash-tile-label">${label}</div>
      </div>
    </div>`;

  document.getElementById("dashStats").innerHTML = [
    tileWithSpark("play", T.runs_total, s.runs_total ?? 0, "linear-gradient(135deg,#6366f1,#8b5cf6)", totals),
    tileWithSpark("check-circle", T.runs_success, s.runs_success ?? 0, "linear-gradient(135deg,#22c55e,#16a34a)", successes),
    tileWithSpark("x-circle", T.runs_failed, s.runs_failed ?? 0, "linear-gradient(135deg,#ef4444,#b91c1c)", failures),
    tile("trending-up", T.success_rate, s.success_rate != null ? `${s.success_rate}%` : "—", "linear-gradient(135deg,#f59e0b,#d97706)"),
    tile("bolt", T.automations_active, s.automations_count ?? 0, "linear-gradient(135deg,#0ea5e9,#0369a1)"),
  ].join("");
}

function timeAgo(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  const sec = Math.round((Date.now() - d.getTime()) / 1000);
  if (sec < 60) return T.just_now;
  if (sec < 3600) return `${Math.floor(sec / 60)}${lang === "ar" ? " " : ""}${T.min_ago}`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}${lang === "ar" ? " " : ""}${T.h_ago}`;
  return `${Math.floor(sec / 86400)}${lang === "ar" ? " " : ""}${T.d_ago}`;
}

// ── Empty-state helpers ────────────────────────────────────────
function emptyCard(message, ctaHref, ctaLabel) {
  return `<div class="dash-empty">
    <div class="dash-empty-icon">${FF.icon("activity", { size: 22 })}</div>
    <div class="dash-empty-text">${FF.escapeHtml(message)}</div>
    ${ctaHref ? `<a class="dash-empty-cta" href="${ctaHref}">${FF.escapeHtml(ctaLabel || T.open_studio)} ${FF.icon("arrow-right", { size: 14 })}</a>` : ""}
  </div>`;
}

function renderRecent(s) {
  const rows = s.recent || [];
  const el = document.getElementById("recentRuns");
  if (!rows.length) {
    if ((s.automations_count ?? 0) === 0) {
      el.innerHTML = emptyCard(T.no_automations, "/app", T.open_studio);
    } else {
      el.innerHTML = emptyCard(T.none_idle, "/app", T.open_studio);
    }
    return;
  }
  el.innerHTML = rows.map((r) => {
    const cls = r.status === "success" ? "success" : (r.status === "error" || r.status === "failed") ? "error" : "running";
    const statusLabel = cls === "success" ? T.status_success : cls === "error" ? T.status_failed : T.status_running;
    return `<a class="run-row run-link" href="/app#automation=${encodeURIComponent(r.workflow_id || "")}" data-auto-id="${FF.escapeHtml(r.workflow_id || "")}">
      <span class="run-status ${cls}"></span>
      <span class="run-when">${FF.escapeHtml(r.workflow_name)} · ${statusLabel}</span>
      <span class="run-label">${timeAgo(r.started_at)} ${FF.icon("arrow-right", { size: 12 })}</span>
    </a>`;
  }).join("");
}

function renderTopFailing(s) {
  const rows = s.top_failing || [];
  const el = document.getElementById("topFailing");
  if (!rows.length) {
    // Distinguish "everything healthy" from "no runs yet"
    if ((s.runs_total ?? 0) === 0) {
      el.innerHTML = emptyCard(T.none_idle, "/app", T.open_studio);
    } else {
      el.innerHTML = `<div class="dash-healthy">
        <span class="dash-healthy-icon">${FF.icon("check-circle", { size: 18 })}</span>
        <span>${T.none_healthy}</span>
      </div>`;
    }
    return;
  }
  el.innerHTML = rows.map((r) => `
    <a class="run-row run-link" href="/app#automation=${encodeURIComponent(r.id)}" data-auto-id="${FF.escapeHtml(r.id)}">
      <span class="run-status error"></span>
      <span class="run-when">${FF.escapeHtml(r.name)}</span>
      <span class="run-label">${r.failures} ${T.runs_failed.toLowerCase()} ${FF.icon("arrow-right", { size: 12 })}</span>
    </a>
  `).join("");
}
