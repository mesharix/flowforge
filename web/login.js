const lang = localStorage.getItem("flowforge-lang") || "en";

const T = {
  en: {
    login_heading: "Welcome back",
    login_sub: "Sign in to build and manage your automations.",
    signup_heading: "Create your account",
    signup_sub: "Start automating your work in minutes.",
    email: "Email",
    password: "Password",
    password_min: "Password (at least 8 characters)",
    sign_in: "Sign in",
    sign_up: "Create account",
    switch_to_signup_text: "New here?",
    switch_to_signup_link: "Create an account",
    switch_to_login_text: "Already have an account?",
    switch_to_login_link: "Sign in",
    forgot: "Forgot password?",
  },
  ar: {
    login_heading: "مرحبًا بعودتك",
    login_sub: "سجّل الدخول لبناء أتمتتك وإدارتها.",
    signup_heading: "أنشئ حسابك",
    signup_sub: "ابدأ بأتمتة عملك خلال دقائق.",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    password_min: "كلمة المرور (8 أحرف على الأقل)",
    sign_in: "تسجيل الدخول",
    sign_up: "إنشاء حساب",
    switch_to_signup_text: "جديد هنا؟",
    switch_to_signup_link: "أنشئ حسابًا",
    switch_to_login_text: "لديك حساب بالفعل؟",
    switch_to_login_link: "تسجيل الدخول",
    forgot: "نسيت كلمة المرور؟",
  },
}[lang];

if (lang === "ar") {
  document.documentElement.lang = "ar";
  document.documentElement.dir = "rtl";
}

// Mode can be forced via ?mode=signup (linked from the landing's "Start free" CTAs).
let mode = new URLSearchParams(location.search).get("mode") === "signup" ? "signup" : "login";

const $ = (id) => document.getElementById(id);
const heading = $("heading"), sub = $("subheading"), submitBtn = $("submitBtn");
const switchText = $("switchText"), switchLink = $("switchLink"), errorEl = $("error");

function applyMode() {
  if (mode === "login") {
    heading.textContent = T.login_heading;
    sub.textContent = T.login_sub;
    submitBtn.textContent = T.sign_in;
    switchText.textContent = T.switch_to_signup_text;
    switchLink.textContent = T.switch_to_signup_link;
    $("password").autocomplete = "current-password";
    $("password").removeAttribute("minlength");
    $("lblPassword").textContent = T.password;
  } else {
    heading.textContent = T.signup_heading;
    sub.textContent = T.signup_sub;
    submitBtn.textContent = T.sign_up;
    switchText.textContent = T.switch_to_login_text;
    switchLink.textContent = T.switch_to_login_link;
    $("password").autocomplete = "new-password";
    $("password").setAttribute("minlength", "8");
    // Signup mode shows the password requirement up-front.
    $("lblPassword").textContent = T.password_min;
  }
  $("lblEmail").textContent = T.email;
  if (mode === "login") $("lblPassword").textContent = T.password;
  const fl = document.getElementById("forgotLink");
  if (fl) fl.textContent = T.forgot;
  errorEl.textContent = "";
}

switchLink.addEventListener("click", (e) => {
  e.preventDefault();
  mode = mode === "login" ? "signup" : "login";
  applyMode();
});

// If already logged in, go straight to the app.
fetch("/api/me").then((r) => { if (r.ok) location.href = "/app"; });

$("authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  errorEl.textContent = "";
  submitBtn.disabled = true;
  try {
    const res = await fetch(`/api/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: $("email").value, password: $("password").value }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Something went wrong.");
    location.href = "/app";
  } catch (err) {
    errorEl.textContent = err.message;
  } finally {
    submitBtn.disabled = false;
  }
});

applyMode();
