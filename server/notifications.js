// Phase 3 — notification fanout.
// Every notification goes to the in-app inbox via `addNotification`. Additionally,
// if the user has a Telegram bot connection (with optional chatId), it pings them
// via their own bot — beautifully self-referential and zero infrastructure for us.

import { addNotification, getUserById, countUnreadNotifications } from "./db.js";
import { getDecryptedByProvider } from "./vault.js";
import { sendFailureEmail } from "./email.js";
import { publish as ssePublish } from "./sse.js";

async function sendTelegramAlert(userId, text) {
  const conn = getDecryptedByProvider(userId, "telegram_bot");
  if (!conn) return false;
  const token = conn.data?.accessToken;
  const chatId = conn.data?.chatId; // optional — only set if the user provided it
  if (!token || !chatId) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// Fan out a notification: write to inbox + (optional) send Telegram + email +
// publish over SSE so any open browser tab updates the bell instantly.
export async function notify({ userId, kind, title, body, workflowId, channels }) {
  const id = addNotification({ userId, kind, title, body, workflowId });
  // SSE first — it's local and instant. Other channels can fail without
  // affecting the in-app live update.
  try {
    ssePublish(userId, "notification", { id, kind, title, body, workflowId, createdAt: Date.now() });
    ssePublish(userId, "unread", { count: countUnreadNotifications(userId) });
  } catch {}
  const ch = channels || { telegram: true, email: kind === "failure" };
  if (ch.telegram) await sendTelegramAlert(userId, `<b>${title}</b>\n${body || ""}`);
  if (ch.email) {
    const u = getUserById(userId);
    if (u?.email && kind === "failure") {
      try { await sendFailureEmail(u.email, title.replace(/^Automation failed: /, ""), body || ""); } catch {}
    }
  }
}
