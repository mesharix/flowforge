const lang = localStorage.getItem("flowforge-lang") || "en";
const T = {
  en: {
    brand_tag: "Automation Studio",
    back_to_studio: "Back to Studio",
    nav: "Navigation",
    studio: "Studio",
    settings: "Settings",
    settings_title: "Settings",
    settings_sub: "Manage your account, language, and plan.",
    account: "Account",
    email: "Email",
    email_status: "Email status",
    verified: "Verified",
    unverified: "Not verified",
    verify_title: "Verify your email",
    verify_sub: "Confirm your email address to secure your account.",
    resend_verify: "Resend link",
    verify_sent: "Verification link sent. Check your inbox (or your in-app notifications).",
    already_verified: "Your email is already verified.",
    security: "Security",
    logout_all: "Log out of all devices",
    logout_all_desc: "Signed in on a shared or lost device? Sign out everywhere — it ends every active session immediately.",
    danger_zone: "Danger zone",
    delete_account: "Delete account",
    delete_account_desc: "Permanently delete your account, all automations, connections, and history. This cannot be undone.",
    delete_confirm: "This permanently deletes your account and everything in it. Enter your password to confirm:",
    delete_done: "Your account has been deleted.",
    plan: "Plan",
    member_since: "Member since",
    change_password: "Change password",
    current_pw: "Current password",
    new_pw: "New password (at least 8 characters)",
    update_pw: "Update password",
    pw_updated: "Password updated.",
    language: "Language",
    lang_desc: "Choose the language for the interface. The AI replies in the same language you write.",
    plan_section: "Your plan",
    plan_free_1: "Up to 5 automations",
    plan_free_2: "Basic providers",
    plan_pro_1: "Unlimited automations",
    plan_pro_2: "All providers + priority builds",
    plan_coming: "Coming soon",
    plan_ent_1: "Teams + role-based access",
    plan_ent_2: "Custom branding, SSO, audit logs",
    plan_contact: "Talk to sales",
    plan_test_note: "Click a plan to switch (testing mode — billing comes later).",
    billing: "Billing",
    current_plan: "Current plan",
    billing_status: "Status",
    next_renewal: "Next renewal",
    manage_billing: "Manage billing",
    upgrade_to: "Upgrade to",
    upgrade_success: "Upgraded! Your new plan is active.",
    early_access: "Early access",
    early_access_desc: "You're on early access — every feature is free while we're in beta. No card required. We'll give you plenty of notice before paid plans launch.",
    conversation: "Conversation",
    conversation_desc: "Your AI conversation is saved across sessions. Reset it any time to start fresh.",
    reset_conversation: "Reset conversation",
    confirm_reset_chat: "Reset your AI conversation? This deletes the saved history (your automations are NOT affected).",
    chat_reset_done: "Conversation cleared.",
  },
  ar: {
    brand_tag: "استوديو الأتمتة",
    back_to_studio: "العودة إلى الاستوديو",
    nav: "التنقّل",
    studio: "الاستوديو",
    settings: "الإعدادات",
    settings_title: "الإعدادات",
    settings_sub: "إدارة حسابك ولغتك وخطتك.",
    account: "الحساب",
    email: "البريد الإلكتروني",
    email_status: "حالة البريد",
    verified: "مُؤكَّد",
    unverified: "غير مُؤكَّد",
    verify_title: "أكّد بريدك الإلكتروني",
    verify_sub: "أكّد عنوان بريدك لتأمين حسابك.",
    resend_verify: "إعادة إرسال الرابط",
    verify_sent: "تم إرسال رابط التأكيد. تحقّق من بريدك (أو إشعارات التطبيق).",
    already_verified: "بريدك مُؤكَّد بالفعل.",
    security: "الأمان",
    logout_all: "تسجيل الخروج من كل الأجهزة",
    logout_all_desc: "سجّلت الدخول على جهاز مشترك أو مفقود؟ سجّل الخروج من كل مكان — ينهي كل الجلسات النشطة فورًا.",
    danger_zone: "منطقة الخطر",
    delete_account: "حذف الحساب",
    delete_account_desc: "حذف حسابك وكل أتمتاتك واتصالاتك وسجلّك نهائيًا. لا يمكن التراجع عن ذلك.",
    delete_confirm: "سيؤدي هذا إلى حذف حسابك وكل ما فيه نهائيًا. أدخل كلمة مرورك للتأكيد:",
    delete_done: "تم حذف حسابك.",
    plan: "الخطة",
    member_since: "عضو منذ",
    change_password: "تغيير كلمة المرور",
    current_pw: "كلمة المرور الحالية",
    new_pw: "كلمة المرور الجديدة (8 أحرف على الأقل)",
    update_pw: "تحديث كلمة المرور",
    pw_updated: "تم تحديث كلمة المرور.",
    language: "اللغة",
    lang_desc: "اختر لغة الواجهة. الذكاء الاصطناعي يرد بنفس اللغة التي تكتب بها.",
    plan_section: "خطتك",
    plan_free_1: "حتى 5 أتمتات",
    plan_free_2: "مزوّدون أساسيون",
    plan_pro_1: "أتمتات بلا حدود",
    plan_pro_2: "جميع المزوّدين + بناء بأولوية",
    plan_coming: "قريبًا",
    plan_ent_1: "فرق + صلاحيات حسب الدور",
    plan_ent_2: "هوية مخصّصة، تسجيل دخول SSO، سجلات تدقيق",
    plan_contact: "تواصل مع المبيعات",
    plan_test_note: "اضغط على خطة للتبديل (وضع تجريبي — الفوترة لاحقًا).",
    billing: "الفوترة",
    current_plan: "الخطة الحالية",
    billing_status: "الحالة",
    next_renewal: "تاريخ التجديد القادم",
    manage_billing: "إدارة الفوترة",
    upgrade_to: "ترقّ إلى",
    upgrade_success: "تمت الترقية! خطتك الجديدة نشطة.",
    early_access: "وصول مبكر",
    early_access_desc: "أنت في مرحلة الوصول المبكر — كل الميزات مجانية أثناء النسخة التجريبية. لا حاجة لبطاقة. سننبّهك مسبقًا قبل إطلاق الخطط المدفوعة.",
    conversation: "المحادثة",
    conversation_desc: "محادثتك مع الذكاء الاصطناعي محفوظة بين الجلسات. أعد ضبطها متى شئت لتبدأ من جديد.",
    reset_conversation: "إعادة ضبط المحادثة",
    confirm_reset_chat: "إعادة ضبط محادثتك؟ سيتم حذف السجل المحفوظ (أتمتاتك لن تتأثر).",
    chat_reset_done: "تم مسح المحادثة.",
  },
}[lang];

document.documentElement.lang = lang;
document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
document.querySelectorAll("[data-i18n]").forEach((el) => { const k = el.getAttribute("data-i18n"); if (T[k]) el.textContent = T[k]; });

const $ = (id) => document.getElementById(id);

fetch("/api/me").then(async (r) => {
  if (!r.ok) { location.href = "/login.html"; return; }
  const me = await r.json();
  $("userEmail").textContent = me.email;
  $("userAvatar").textContent = (me.email[0] || "U").toUpperCase();
  $("sEmail").textContent = me.email;
  $("sPlan").textContent = (me.plan || "free").replace(/^./, c => c.toUpperCase());
  $("sCreated").textContent = me.createdAt ? new Date(me.createdAt).toLocaleDateString() : "—";
  // Email verification status + banner
  if ($("sVerified")) {
    $("sVerified").textContent = me.emailVerified ? T.verified : T.unverified;
    $("sVerified").style.color = me.emailVerified ? "#047857" : "#b45309";
  }
  if ($("verifyBanner")) $("verifyBanner").hidden = !!me.emailVerified;
  // Highlight current plan tier
  document.querySelectorAll(".plan-card").forEach((c) => {
    if (c.dataset.tier === (me.plan || "free")) c.classList.add("current");
  });
});

// Resend verification email
$("resendVerify")?.addEventListener("click", async () => {
  $("resendVerify").disabled = true;
  try {
    const j = await (window.FF?.api ? FF.api("/api/resend-verification", { method: "POST" })
      : fetch("/api/resend-verification", { method: "POST" }).then(r => r.json()));
    FF?.toast?.show(j.alreadyVerified ? T.already_verified : T.verify_sent, { type: "success", duration: 6000 });
  } catch (err) {
    FF?.toast?.show(err.message, { type: "error" });
  } finally { $("resendVerify").disabled = false; }
});

// Log out of all devices
$("logoutAllBtn")?.addEventListener("click", async () => {
  const ok = window.FF?.toast?.confirm
    ? await FF.toast.confirm(T.logout_all_desc, { confirmLabel: T.logout_all })
    : confirm(T.logout_all);
  if (!ok) return;
  try {
    await fetch("/api/logout-all", { method: "POST" });
    location.href = "/login.html";
  } catch (err) { $("securityError").textContent = err.message; }
});

// Delete account (requires password confirmation)
$("deleteAccountBtn")?.addEventListener("click", async () => {
  $("securityError").textContent = "";
  const password = window.prompt(T.delete_confirm);
  if (!password) return;
  try {
    const res = await fetch("/api/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const j = await res.json();
    if (!res.ok) throw new Error(j.error || "Failed.");
    FF?.toast?.show(T.delete_done, { type: "success" });
    setTimeout(() => { location.href = "/"; }, 1200);
  } catch (err) { $("securityError").textContent = err.message; }
});

$("logout").addEventListener("click", async () => {
  await fetch("/api/logout", { method: "POST" });
  location.href = "/login.html";
});

$("passwordForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("pwError").textContent = ""; $("pwSuccess").textContent = "";
  const fd = new FormData(e.target);
  const res = await fetch("/api/me/password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ current: fd.get("current"), next: fd.get("next") }),
  });
  const j = await res.json();
  if (!res.ok) { $("pwError").textContent = j.error || "Failed."; return; }
  $("pwSuccess").textContent = T.pw_updated;
  e.target.reset();
});

document.querySelectorAll(".lang-pick").forEach((b) =>
  b.addEventListener("click", () => {
    localStorage.setItem("flowforge-lang", b.dataset.lang);
    location.reload();
  })
);

// Reset conversation
const resetBtn = $("resetChatBtn");
if (resetBtn) {
  resetBtn.addEventListener("click", async () => {
    const ok = window.FF?.toast?.confirm
      ? await FF.toast.confirm(T.confirm_reset_chat, { danger: true, confirmLabel: T.reset_conversation })
      : confirm(T.confirm_reset_chat);
    if (!ok) return;
    try {
      await fetch("/api/reset", { method: "POST" });
      $("resetChatMsg").textContent = T.chat_reset_done;
      FF?.toast?.show(T.chat_reset_done, { type: "success" });
    } catch (err) {
      FF?.toast?.show(err.message, { type: "error" });
    }
  });
}
