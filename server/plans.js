// Single source of truth for plan tiers: copy (EN + AR), limits, and prices.
// Used by the pricing page, the settings page, and the plan-limits enforcer.
// Edit values here and everything stays in sync.

export const PLANS = {
  free: {
    id: "free",
    name_en: "Self-hosted",
    name_ar: "استضافة ذاتية",
    tagline_en: "Your first automation, in 5 minutes.",
    tagline_ar: "أول أتمتة لك خلال 5 دقائق.",
    price_monthly: 0,
    cta_en: "Start free",
    cta_ar: "ابدأ مجانًا",
    features_en: [
      "No usage limits",
      "15 active automations",
      "2,000 task runs per month",
      "10 connected accounts",
      "EN + AR interface",
    ],
    features_ar: [
      "بدون حدود استخدام",
      "15 أتمتة نشطة",
      "2,000 تشغيل شهريًا",
      "10 حسابات مربوطة",
      "واجهة عربية + إنجليزية",
    ],
    // Early-access limits: deliberately generous so real beta users don't hit a
    // wall before paid tiers exist. The enforce() scaffolding stays wired — these
    // numbers tighten when billing goes live.
    limits: {
      max_active_automations: Infinity,
      max_runs_per_month: Infinity,
      max_connections: Infinity,
      max_chat_msgs_per_day: Infinity,
      min_schedule_minutes: 1,
    },
  },

};

// Ordered list — used by the pricing grid in the order it should display.
export const PLAN_ORDER = ["free"];

// Safe getter: unknown plan id falls back to free.
export function getPlan(id) {
  return PLANS[id] || PLANS.free;
}

// Public copy of a plan stripped to display-safe fields (no internal limits keys).
// Used by /api/plans for the pricing page.
export function publicPlan(id) {
  const p = getPlan(id);
  return {
    id: p.id,
    name_en: p.name_en,
    name_ar: p.name_ar,
    tagline_en: p.tagline_en,
    tagline_ar: p.tagline_ar,
    price_monthly: p.price_monthly,
    cta_en: p.cta_en,
    cta_ar: p.cta_ar,
    features_en: p.features_en,
    features_ar: p.features_ar,
    popular: !!p.popular,
  };
}

export function listPublicPlans() {
  return PLAN_ORDER.map(publicPlan);
}
