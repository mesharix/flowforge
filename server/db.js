// App database (SQLite). Stores users and which workflows belong to which user.
// This is what enforces per-user isolation: every workflow the AI creates is
// recorded against its owner, and users only ever see their own.

import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { randomUUID, randomBytes } from "node:crypto";

const DB_PATH = process.env.DB_PATH || "./data/flowforge.db";
mkdirSync(dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    plan TEXT NOT NULL DEFAULT 'free',
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS workflows (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT,
    created_at INTEGER NOT NULL
  );
`);
// Migration for older DBs that pre-date the `plan` column.
try { db.exec("ALTER TABLE users ADD COLUMN plan TEXT NOT NULL DEFAULT 'free'"); } catch {}

// Per-day usage counters. One row per (user, day). Day stored as YYYY-MM-DD.
// Workflow runs counted by the n8n execution poller; tokens by the LLM providers;
// chat_msgs incremented every time /api/chat is invoked successfully.
db.exec(`
  CREATE TABLE IF NOT EXISTS usage_daily (
    user_id TEXT NOT NULL,
    day TEXT NOT NULL,
    workflow_runs INTEGER NOT NULL DEFAULT 0,
    llm_tokens INTEGER NOT NULL DEFAULT 0,
    chat_msgs INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, day)
  );
  CREATE INDEX IF NOT EXISTS idx_usage_day ON usage_daily(day);

  -- Tracks the latest n8n execution id we counted per workflow, so the poller
  -- doesn't double-count if it overlaps a previous tick.
  CREATE TABLE IF NOT EXISTS execution_cursor (
    workflow_id TEXT PRIMARY KEY,
    last_execution_id TEXT NOT NULL,
    last_seen_at INTEGER NOT NULL
  );

  -- Stripe customer + subscription mapping (per user).
  CREATE TABLE IF NOT EXISTS billing (
    user_id TEXT PRIMARY KEY,
    stripe_customer_id TEXT,
    stripe_subscription_id TEXT,
    status TEXT,                    -- active, trialing, past_due, canceled, etc.
    current_period_end INTEGER,     -- epoch seconds
    updated_at INTEGER NOT NULL
  );

  -- ── Phase 3 ────────────────────────────────────────────────────

  -- In-app notifications (failure alerts, plan changes, etc.)
  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    kind TEXT NOT NULL,             -- failure | plan_change | welcome | tip
    title TEXT NOT NULL,
    body TEXT,
    workflow_id TEXT,
    read INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, read, created_at DESC);

  -- Tracks which failed executions we've already alerted on (prevents duplicate
  -- notifications when the poller runs again).
  CREATE TABLE IF NOT EXISTS execution_alerts (
    execution_id TEXT PRIMARY KEY,
    workflow_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    sent_at INTEGER NOT NULL
  );

  -- Password reset tokens (single-use).
  CREATE TABLE IF NOT EXISTS password_resets (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    used_at INTEGER
  );

  -- Persistent chat history (replaces the in-memory sessions Map).
  CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL,             -- system | user | assistant | tool
    content TEXT NOT NULL,          -- JSON payload as provider expects
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_chat_user_time ON chat_messages(user_id, id);
`);

// Migration: tags column on workflows
try { db.exec("ALTER TABLE workflows ADD COLUMN tags TEXT NOT NULL DEFAULT ''"); } catch {}

// Migration: auto_dismiss flag on notifications (welcome rows delete on read).
try { db.exec("ALTER TABLE notifications ADD COLUMN auto_dismiss INTEGER NOT NULL DEFAULT 0"); } catch {}

// Migration: provider column on chat_messages (rehydration is provider-stable).
try { db.exec("ALTER TABLE chat_messages ADD COLUMN provider TEXT NOT NULL DEFAULT 'openai'"); } catch {}

// Migration (WS4): email verification + session invalidation.
//   email_verified  — 0/1, soft-gated (banner, not a hard block).
//   token_version   — bumped to invalidate all existing JWTs ("log out everywhere").
try { db.exec("ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0"); } catch {}
try { db.exec("ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0"); } catch {}

// Email-verification tokens (single-use, like password_resets).
db.exec(`
  CREATE TABLE IF NOT EXISTS email_tokens (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    used_at INTEGER
  );
`);

// ── Users ──────────────────────────────────────────────────────
export function getUserById(id) {
  return db.prepare("SELECT id, email, plan, created_at FROM users WHERE id = ?").get(id);
}
export function updateUserPassword(id, passwordHash) {
  return db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(passwordHash, id);
}
export function getUserPasswordHash(id) {
  return db.prepare("SELECT password_hash FROM users WHERE id = ?").get(id)?.password_hash;
}
export function updateUserPlan(id, plan) {
  return db.prepare("UPDATE users SET plan = ? WHERE id = ?").run(plan, id);
}
export function renameWorkflow(userId, id, name) {
  return db
    .prepare("UPDATE workflows SET name = ? WHERE user_id = ? AND id = ?")
    .run(String(name).slice(0, 120), userId, String(id));
}

// ── Usage helpers ──────────────────────────────────────────────
function today() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

// kind ∈ { "workflow_runs", "llm_tokens", "chat_msgs" }
export function recordUsage(userId, kind, n = 1) {
  if (!["workflow_runs", "llm_tokens", "chat_msgs"].includes(kind)) return;
  const d = today();
  db.prepare(`
    INSERT INTO usage_daily (user_id, day, ${kind})
    VALUES (?, ?, ?)
    ON CONFLICT(user_id, day) DO UPDATE SET ${kind} = ${kind} + excluded.${kind}
  `).run(userId, d, n);
}

export function getChatMsgCountToday(userId) {
  return (
    db
      .prepare("SELECT chat_msgs FROM usage_daily WHERE user_id = ? AND day = ?")
      .get(userId, today())?.chat_msgs || 0
  );
}

// Calendar-month total (first of month → today inclusive).
function monthStart() {
  return new Date().toISOString().slice(0, 7) + "-01";
}
export function getRunsThisMonth(userId) {
  return (
    db
      .prepare(
        "SELECT COALESCE(SUM(workflow_runs), 0) AS n FROM usage_daily WHERE user_id = ? AND day >= ?"
      )
      .get(userId, monthStart())?.n || 0
  );
}
export function getTokensThisMonth(userId) {
  return (
    db
      .prepare(
        "SELECT COALESCE(SUM(llm_tokens), 0) AS n FROM usage_daily WHERE user_id = ? AND day >= ?"
      )
      .get(userId, monthStart())?.n || 0
  );
}

export function countActiveAutomations(userId) {
  return (
    db
      .prepare("SELECT COUNT(*) AS n FROM workflows WHERE user_id = ?")
      .get(userId)?.n || 0
  );
}
export function countConnections(userId) {
  return (
    db
      .prepare("SELECT COUNT(*) AS n FROM connections WHERE user_id = ?")
      .get(userId)?.n || 0
  );
}

// ── Execution cursor (used by the usage poller) ────────────────
export function getExecutionCursor(workflowId) {
  return db.prepare("SELECT last_execution_id FROM execution_cursor WHERE workflow_id = ?").get(workflowId)?.last_execution_id;
}
export function setExecutionCursor(workflowId, lastExecutionId) {
  db.prepare(`
    INSERT INTO execution_cursor (workflow_id, last_execution_id, last_seen_at)
    VALUES (?, ?, ?)
    ON CONFLICT(workflow_id) DO UPDATE SET
      last_execution_id = excluded.last_execution_id,
      last_seen_at = excluded.last_seen_at
  `).run(workflowId, String(lastExecutionId), Date.now());
}

// All (user_id, workflow_id) pairs the poller needs to walk.
export function allOwnedWorkflowIds() {
  return db.prepare("SELECT id, user_id FROM workflows").all();
}

// ── Billing helpers ────────────────────────────────────────────
export function getBilling(userId) {
  return db.prepare("SELECT * FROM billing WHERE user_id = ?").get(userId);
}
export function upsertBilling(userId, fields) {
  const existing = getBilling(userId);
  const now = Date.now();
  if (existing) {
    const sets = Object.keys(fields).map((k) => `${k} = ?`).join(", ");
    db.prepare(`UPDATE billing SET ${sets}, updated_at = ? WHERE user_id = ?`).run(
      ...Object.values(fields), now, userId
    );
  } else {
    const cols = ["user_id", ...Object.keys(fields), "updated_at"];
    const vals = [userId, ...Object.values(fields), now];
    db.prepare(
      `INSERT INTO billing (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`
    ).run(...vals);
  }
}
export function getUserByStripeCustomerId(customerId) {
  const row = db.prepare("SELECT user_id FROM billing WHERE stripe_customer_id = ?").get(customerId);
  return row ? getUserById(row.user_id) : null;
}

// ── Phase 3: notifications ──────────────────────────────────────
export function addNotification({ userId, kind, title, body, workflowId, autoDismiss }) {
  const id = randomUUID();
  db.prepare(`
    INSERT INTO notifications (id, user_id, kind, title, body, workflow_id, read, auto_dismiss, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
  `).run(id, userId, kind, title, body || null, workflowId || null, autoDismiss ? 1 : 0, Date.now());
  return id;
}
export function listNotifications(userId, limit = 30) {
  return db.prepare(
    "SELECT id, kind, title, body, workflow_id, read, auto_dismiss, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT ?"
  ).all(userId, limit);
}
export function countUnreadNotifications(userId) {
  return db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read = 0").get(userId)?.n || 0;
}
// Welcome and similar auto_dismiss=1 rows DELETE on read instead of just flipping
// the flag — so they vanish from the inbox the moment the user acknowledges them.
export function markNotificationRead(userId, id) {
  const row = db.prepare("SELECT auto_dismiss FROM notifications WHERE user_id = ? AND id = ?").get(userId, id);
  if (!row) return;
  if (row.auto_dismiss) {
    db.prepare("DELETE FROM notifications WHERE user_id = ? AND id = ?").run(userId, id);
  } else {
    db.prepare("UPDATE notifications SET read = 1 WHERE user_id = ? AND id = ?").run(userId, id);
  }
}
export function markAllNotificationsRead(userId) {
  db.prepare("DELETE FROM notifications WHERE user_id = ? AND auto_dismiss = 1").run(userId);
  db.prepare("UPDATE notifications SET read = 1 WHERE user_id = ?").run(userId);
}

// Did we already alert on this n8n execution?
export function alreadyAlerted(executionId) {
  return !!db.prepare("SELECT 1 FROM execution_alerts WHERE execution_id = ?").get(String(executionId));
}
export function recordAlertSent(executionId, workflowId, userId) {
  db.prepare(`
    INSERT OR IGNORE INTO execution_alerts (execution_id, workflow_id, user_id, sent_at)
    VALUES (?, ?, ?, ?)
  `).run(String(executionId), workflowId, userId, Date.now());
}

// ── Phase 3: password resets ────────────────────────────────────
export function createPasswordResetToken(userId, ttlMs = 30 * 60 * 1000) {
  const token = randomBytes(24).toString("hex");
  db.prepare(
    "INSERT INTO password_resets (token, user_id, expires_at, used_at) VALUES (?, ?, ?, NULL)"
  ).run(token, userId, Date.now() + ttlMs);
  return token;
}
export function consumePasswordResetToken(token) {
  const r = db.prepare("SELECT * FROM password_resets WHERE token = ?").get(token);
  if (!r) return null;
  if (r.used_at) return null;
  if (Date.now() > r.expires_at) return null;
  db.prepare("UPDATE password_resets SET used_at = ? WHERE token = ?").run(Date.now(), token);
  return { userId: r.user_id };
}

// ── WS4: email verification ────────────────────────────────────
export function createEmailToken(userId, ttlMs = 7 * 24 * 60 * 60 * 1000) {
  const token = randomBytes(24).toString("hex");
  db.prepare(
    "INSERT INTO email_tokens (token, user_id, expires_at, used_at) VALUES (?, ?, ?, NULL)"
  ).run(token, userId, Date.now() + ttlMs);
  return token;
}
export function consumeEmailToken(token) {
  const r = db.prepare("SELECT * FROM email_tokens WHERE token = ?").get(token);
  if (!r || r.used_at || Date.now() > r.expires_at) return null;
  db.prepare("UPDATE email_tokens SET used_at = ? WHERE token = ?").run(Date.now(), token);
  db.prepare("UPDATE users SET email_verified = 1 WHERE id = ?").run(r.user_id);
  return { userId: r.user_id };
}
export function isEmailVerified(userId) {
  return !!db.prepare("SELECT email_verified FROM users WHERE id = ?").get(userId)?.email_verified;
}

// ── WS4: session invalidation ("log out everywhere") ───────────
export function getTokenVersion(userId) {
  return db.prepare("SELECT token_version FROM users WHERE id = ?").get(userId)?.token_version ?? 0;
}
export function bumpTokenVersion(userId) {
  db.prepare("UPDATE users SET token_version = token_version + 1 WHERE id = ?").run(userId);
  return getTokenVersion(userId);
}

// ── WS4: account deletion (GDPR) ───────────────────────────────
// Wipes every app-side row for a user. n8n workflow cleanup is done by the
// caller (it needs the async n8n admin client). Returns the workflow ids that
// were owned so the caller can delete them from the engine.
export function deleteAccountData(userId) {
  const wfIds = db.prepare("SELECT id FROM workflows WHERE user_id = ?").all(userId).map((r) => r.id);
  const tx = db.transaction(() => {
    db.prepare("DELETE FROM connections WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM workflows WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM chat_messages WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM usage_daily WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM notifications WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM execution_alerts WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM password_resets WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM email_tokens WHERE user_id = ?").run(userId);
    try { db.prepare("DELETE FROM billing WHERE user_id = ?").run(userId); } catch {}
    db.prepare("DELETE FROM users WHERE id = ?").run(userId);
  });
  tx();
  return wfIds;
}

// ── Phase 3: persistent chat history ────────────────────────────
// Rows are tagged with the provider that authored them. On rehydration we
// only return rows whose provider matches the currently-active one, so a
// later `LLM_PROVIDER` env change doesn't feed Anthropic-shaped messages
// to the OpenAI loop (or vice versa).
export function appendChatMessage(userId, role, contentJson, provider = "openai") {
  db.prepare(
    "INSERT INTO chat_messages (user_id, role, content, provider, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run(userId, role, contentJson, provider, Date.now());
}
// Most-recent N messages, oldest-first, scoped to the active provider.
export function loadChatHistory(userId, provider, limit = 200) {
  return db.prepare(
    "SELECT role, content FROM chat_messages WHERE user_id = ? AND provider = ? ORDER BY id DESC LIMIT ?"
  ).all(userId, provider, limit).reverse();
}
export function clearChatHistory(userId) {
  db.prepare("DELETE FROM chat_messages WHERE user_id = ?").run(userId);
}

// ── Phase 3: workflow tags ─────────────────────────────────────
export function setWorkflowTags(userId, workflowId, tagsCsv) {
  db.prepare(
    "UPDATE workflows SET tags = ? WHERE user_id = ? AND id = ?"
  ).run(String(tagsCsv || "").slice(0, 200), userId, String(workflowId));
}
export function getWorkflowTags(userId, workflowId) {
  const r = db.prepare(
    "SELECT tags FROM workflows WHERE user_id = ? AND id = ?"
  ).get(userId, String(workflowId));
  return r?.tags || "";
}

export function insertUser(email, passwordHash) {
  const id = randomUUID();
  db.prepare(
    "INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)"
  ).run(id, email, passwordHash, Date.now());
  return { id, email };
}
export function getUserByEmail(email) {
  return db.prepare("SELECT * FROM users WHERE email = ?").get(email);
}

// ── Workflow ownership ─────────────────────────────────────────
export function recordWorkflow(userId, id, name) {
  db.prepare(
    "INSERT OR REPLACE INTO workflows (id, user_id, name, created_at) VALUES (?, ?, ?, ?)"
  ).run(String(id), userId, name || null, Date.now());
}
export function listWorkflows(userId) {
  return db
    .prepare("SELECT id, name, tags, created_at FROM workflows WHERE user_id = ? ORDER BY created_at DESC")
    .all(userId);
}
// True if this workflow id belongs to this user (used to block cross-user access).
export function userOwnsWorkflow(userId, workflowId) {
  return !!db
    .prepare("SELECT 1 FROM workflows WHERE user_id = ? AND id = ?")
    .get(userId, String(workflowId));
}

export default db;
