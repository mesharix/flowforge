// Email service — uses Resend when RESEND_API_KEY is set, otherwise logs to
// console (stub mode). All outgoing email goes through `sendEmail`. Templates
// live here as small functions returning {subject, html}.

const RESEND_KEY = process.env.RESEND_API_KEY || "";
const FROM = process.env.EMAIL_FROM || "Flowforge <hello@flowforge.app>";
export const isEmailLive = Boolean(RESEND_KEY);

// Resolved once: the public origin used in email links. We REFUSE to send live
// email until APP_URL is set, because falling back to req.host (an IP+port)
// leaks server infrastructure into every email.
const APP_URL = process.env.APP_URL || "";
function appUrl() {
  if (isEmailLive && !APP_URL) {
    throw new Error("APP_URL must be set when RESEND_API_KEY is configured (refusing to send emails containing a raw IP).");
  }
  // Stub mode: prefer the explicit APP_URL, then fall back to the SERVER_HOST
  // the user actually deployed to. Only as a last resort do we use the marketing
  // domain — and that is now only a label, never a working link in stub mode.
  return APP_URL
    || (process.env.SERVER_HOST ? `http://${process.env.SERVER_HOST}:${process.env.PORT || 3000}` : "https://flowforge.app");
}

async function deliver({ to, subject, html, text }) {
  if (!isEmailLive) {
    console.log(`[email:stub] to=${to} subject="${subject}"\n  ${text || html.slice(0, 200).replace(/\s+/g, " ")}`);
    return { ok: true, stub: true };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: FROM, to, subject, html, text }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Resend ${res.status}: ${body.slice(0, 200)}`);
  }
  return { ok: true, stub: false };
}

// ── Templates ───────────────────────────────────────────────────
function shell(title, bodyHtml) {
  return `<!doctype html><html><body style="font-family:-apple-system,Inter,sans-serif;background:#f7f8fa;padding:32px;color:#0f172a">
  <div style="max-width:560px;margin:auto;background:#fff;border:1px solid #e6e8ee;border-radius:16px;padding:32px">
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:20px">
      <div style="width:36px;height:36px;border-radius:10px;background:linear-gradient(135deg,#6366f1,#8b5cf6);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700">F</div>
      <span style="font-weight:700;font-size:16px">Flowforge</span>
    </div>
    <h1 style="font-size:20px;margin:0 0 12px">${title}</h1>
    ${bodyHtml}
    <p style="color:#94a3b8;font-size:12px;margin-top:32px">— The Flowforge team</p>
  </div>
</body></html>`;
}

export async function sendWelcomeEmail(email) {
  const base = appUrl();
  const html = shell(
    "Welcome to Flowforge",
    `<p>Your account is ready. Flowforge builds real automations from plain language — you describe, the AI builds.</p>
     <p style="margin-top:18px;font-weight:600">Try one of these in the chat:</p>
     <ul style="padding-inline-start:20px;color:#475569;line-height:1.7">
       <li><em>"Every weekday at 8am, send me the top 5 Hacker News stories on Telegram."</em></li>
       <li><em>"Fetch the current Bitcoin price when I run it."</em></li>
       <li><em>"Summarize new important emails with AI and post to Slack."</em></li>
     </ul>
     <p style="margin-top:24px;font-weight:600">3 steps to your first automation:</p>
     <ol style="padding-inline-start:20px;color:#475569;line-height:1.7">
       <li>Connect one account (the AI will ask for it inline)</li>
       <li>Describe what you want in plain language</li>
       <li>Turn it on in My Automations</li>
     </ol>
     <p style="margin-top:24px">
       <a href="${base}/app" style="display:inline-block;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;padding:11px 22px;border-radius:10px;text-decoration:none;font-weight:600">Open Studio</a>
       <a href="${base}/templates" style="margin-inline-start:10px;color:#4338ca;text-decoration:none;font-weight:600">Browse templates →</a>
     </p>`
  );
  return deliver({
    to: email,
    subject: "Welcome to Flowforge — let's build your first automation",
    html,
    text: "Welcome to Flowforge. Open " + base + "/app and describe an automation in plain language.",
  });
}

export async function sendPasswordResetEmail(email, resetUrl) {
  const html = shell(
    "Reset your password",
    `<p>Click the link below to set a new password. It expires in 30 minutes.</p>
     <p><a href="${resetUrl}" style="display:inline-block;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600">Reset password</a></p>
     <p style="color:#64748b;font-size:13px">If you didn't request this, you can ignore this email.</p>`
  );
  return deliver({
    to: email,
    subject: "Reset your Flowforge password",
    html,
    text: `Reset your Flowforge password: ${resetUrl} (expires in 30 minutes)`,
  });
}

export async function sendVerificationEmail(email, verifyUrl) {
  const html = shell(
    "Verify your email",
    `<p>Welcome to Flowforge. Confirm this email address to secure your account.</p>
     <p><a href="${verifyUrl}" style="display:inline-block;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600">Verify email</a></p>
     <p style="color:#64748b;font-size:13px">This link expires in 7 days. If you didn't create an account, you can ignore this email.</p>`
  );
  return deliver({
    to: email,
    subject: "Verify your Flowforge email",
    html,
    text: `Verify your Flowforge email: ${verifyUrl} (expires in 7 days)`,
  });
}

export async function sendFailureEmail(email, automationName, errorBrief) {
  const html = shell(
    "An automation failed",
    `<p>Your automation <strong>${automationName}</strong> just failed:</p>
     <pre style="background:#f1f5f9;padding:12px;border-radius:8px;font-size:13px;overflow:auto">${errorBrief.slice(0, 500)}</pre>
     <p><a href="${appUrl()}/app">Open Flowforge</a> to see details and re-run.</p>`
  );
  return deliver({
    to: email,
    subject: `Automation failed: ${automationName}`,
    html,
    text: `Automation "${automationName}" failed. Visit Flowforge to see details.`,
  });
}
