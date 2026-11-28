import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { runAgent, activeProvider, activeModel } from "./agent.js";
import {
  signup,
  login,
  issueToken,
  setAuthCookie,
  clearAuthCookie,
  currentUser,
  requireAuth,
  validatePassword,
} from "./auth.js";
import bcrypt from "bcryptjs";
import {
  recordWorkflow,
  listWorkflows,
  getUserById,
  getUserPasswordHash,
  updateUserPassword,
  updateUserPlan,
  renameWorkflow,
  userOwnsWorkflow,
} from "./db.js";
import { addConnection, listConnections, deleteConnection } from "./vault.js";
import { getProvider, listProvidersPublic } from "./catalog.js";
import { listPublicPlans, getPlan } from "./plans.js";
import {
  enforce,
  PlanLimitError,
  planSummary,
} from "./plan-limits.js";
import {
  recordUsage,
  getBilling,
  listNotifications,
  countUnreadNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  addNotification,
  createPasswordResetToken,
  consumePasswordResetToken,
  getRunsThisMonth,
  setWorkflowTags,
  getWorkflowTags,
  appendChatMessage,
  loadChatHistory,
  clearChatHistory,
  getUserByEmail,
  createEmailToken,
  consumeEmailToken,
  isEmailVerified,
  bumpTokenVersion,
  deleteAccountData,
} from "./db.js";
import { startUsagePoller } from "./jobs/usage-poll.js";
import { publicTemplates, getTemplate } from "./templates.js";
import { sendWelcomeEmail, sendPasswordResetEmail, sendVerificationEmail, isEmailLive } from "./email.js";
import { notify } from "./notifications.js";
import {
  addClient as sseAdd,
  removeClient as sseRemove,
  publish as ssePublish,
  connectedSocketCount,
  connectedUserCount,
} from "./sse.js";
import { engine, engineName } from "./engine/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const WEB_DIR = join(__dirname, "..", "web");
const app = express();

app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

// Landing page at /. The Studio lives at /app.
// These are explicit routes (not just static fallbacks) so /index.html doesn't
// accidentally serve the Studio shell to logged-out visitors.
app.get("/", (req, res) => {
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  res.sendFile(join(WEB_DIR, "landing.html"));
});
app.get("/app", (req, res) => {
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  res.sendFile(join(WEB_DIR, "index.html"));
});
app.get("/dashboard", (req, res) => {
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  res.sendFile(join(WEB_DIR, "dashboard.html"));
});
app.get("/templates", (req, res) => {
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  res.sendFile(join(WEB_DIR, "templates.html"));
});
app.get("/forgot", (req, res) => {
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  res.sendFile(join(WEB_DIR, "forgot.html"));
});
// Docs pages — clean URLs (no .html) for a polished public surface.
for (const page of ["docs", "salla"]) {
  app.get(`/${page}`, (req, res) => {
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.sendFile(join(WEB_DIR, `${page}.html`));
  });
}
// Pricing list (drives the pricing page and the in-app paywall, source = plans.js)
app.get("/api/plans", (req, res) => {
  // Replace Infinity in limits with null for JSON safety on the way out (limits
  // are not exposed publicly here anyway — features_* drive the marketing copy).
  res.json({ plans: listPublicPlans() });
});

// Serve the web folder. Force no-cache on HTML so the browser never sticks
// on an old shell; versioned assets (?v=N) can still be cached aggressively.
app.use(
  express.static(WEB_DIR, {
    setHeaders(res, filePath) {
      if (filePath.endsWith(".html")) {
        res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        res.setHeader("Pragma", "no-cache");
        res.setHeader("Expires", "0");
      }
    },
  })
);

// Per-user conversation history is persisted in `chat_messages` (db.js).
// Survives restarts, scoped to the user, replaces the old in-memory Map.

// Best-effort: pull a workflow {id, name} out of an n8n_create_workflow result.
function parseWorkflow(text) {
  try {
    const j = JSON.parse(text);
    const o = j.data || j;
    if (o && o.id) return { id: String(o.id), name: o.name || null };
  } catch {
    /* fall through to regex */
  }
  const idm = text.match(/"id"\s*:\s*"?([A-Za-z0-9_-]+)"?/);
  const nm = text.match(/"name"\s*:\s*"([^"]+)"/);
  return idm ? { id: idm[1], name: nm ? nm[1] : null } : null;
}

// ── Auth routes ──────────────────────────────────────────────────
// Issue an email-verification token and deliver it (email when live, otherwise
// an in-app notification carrying the link — same honest-fallback pattern as
// forgot-password, so users on a stub-email server can still verify).
function issueVerification(user, req) {
  const token = createEmailToken(user.id);
  const base = process.env.APP_URL || `${req.protocol}://${req.get("host")}`;
  const url = `${base}/verify-email.html?token=${token}`;
  if (isEmailLive) {
    sendVerificationEmail(user.email, url).catch((e) => console.error("[verify-email]", e.message));
  } else {
    const nid = addNotification({
      userId: user.id, kind: "info",
      title: "Verify your email",
      body: `Confirm your email to secure your account: ${url}`,
    });
    try {
      ssePublish(user.id, "notification", { id: nid, kind: "info", title: "Verify your email" });
      ssePublish(user.id, "unread", { count: countUnreadNotifications(user.id) });
    } catch {}
  }
}

app.post("/api/signup", async (req, res) => {
  try {
    const user = signup(req.body?.email, req.body?.password);
    setAuthCookie(res, issueToken(user));
    // Welcome notification — auto-dismisses on first read so the inbox doesn't
    // become a graveyard of system messages.
    const welcomeId = addNotification({
      userId: user.id, kind: "welcome",
      title: "Welcome to Flowforge",
      body: "Describe an automation in the chat below and we'll build it for you.",
      autoDismiss: true,
    });
    try {
      ssePublish(user.id, "notification", { id: welcomeId, kind: "welcome", title: "Welcome to Flowforge" });
      ssePublish(user.id, "unread", { count: countUnreadNotifications(user.id) });
    } catch {}
    sendWelcomeEmail(user.email).catch(() => {});
    issueVerification(user, req);
    res.json({ email: user.email });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Forgot password — security-hardened:
//   1. Rate-limited per-IP (5/min, 20/hr) against enumeration sweeps.
//   2. Response shape is identical for every email (existing or not).
//   3. `delivered` reflects GLOBAL email-mode only, never per-email existence.
//   4. If email is stubbed, the reset link is ALSO stored as an in-app
//      notification so the user can recover when they next sign in.
app.post("/api/forgot-password", forgotRateLimit, async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!email) return res.status(400).json({ error: "Email is required." });
  res.json({ ok: true, delivered: isEmailLive });
  try {
    const u = getUserByEmail(email);
    if (!u) return;
    const token = createPasswordResetToken(u.id);
    const base = process.env.APP_URL || `${req.protocol}://${req.get("host")}`;
    const url = `${base}/reset-password.html?token=${token}`;
    if (isEmailLive) {
      await sendPasswordResetEmail(email, url);
    } else {
      // In-app fallback so the user can still recover without email delivery.
      const nid = addNotification({
        userId: u.id,
        kind: "info",
        title: "Password reset link",
        body: `Open this link to set a new password (expires in 30 minutes): ${url}`,
      });
      try {
        ssePublish(u.id, "notification", { id: nid, kind: "info", title: "Password reset link" });
        ssePublish(u.id, "unread", { count: countUnreadNotifications(u.id) });
      } catch {}
    }
  } catch (err) {
    console.error("[forgot-password]", err.message);
  }
});

app.post("/api/reset-password", (req, res) => {
  const token = String(req.body?.token || "");
  const next = String(req.body?.password || "");
  try { validatePassword(next); } catch (e) { return res.status(400).json({ error: e.message }); }
  const claim = consumePasswordResetToken(token);
  if (!claim) return res.status(400).json({ error: "This reset link is invalid or has expired." });
  updateUserPassword(claim.userId, bcrypt.hashSync(next, 10));
  // A password reset also invalidates existing sessions everywhere.
  bumpTokenVersion(claim.userId);
  res.json({ ok: true });
});

// ── WS4: email verification ────────────────────────────────────
app.post("/api/verify-email", (req, res) => {
  const token = String(req.body?.token || "");
  const claim = consumeEmailToken(token);
  if (!claim) return res.status(400).json({ error: "This verification link is invalid or has expired." });
  res.json({ ok: true });
});
app.post("/api/resend-verification", requireAuth, (req, res) => {
  const u = getUserById(req.user.id);
  if (!u) return res.status(404).json({ error: "Account not found." });
  if (isEmailVerified(req.user.id)) return res.json({ ok: true, alreadyVerified: true });
  issueVerification({ id: u.id, email: u.email }, req);
  res.json({ ok: true, delivered: isEmailLive });
});

app.post("/api/login", (req, res) => {
  try {
    const user = login(req.body?.email, req.body?.password);
    setAuthCookie(res, issueToken(user));
    res.json({ email: user.email });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post("/api/logout", (req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

// Log out of ALL devices: bump token_version so every existing JWT is rejected.
app.post("/api/logout-all", requireAuth, (req, res) => {
  bumpTokenVersion(req.user.id);
  clearAuthCookie(res);
  res.json({ ok: true });
});

// Permanently delete the account + all data (GDPR). Requires the current
// password as confirmation. Cleans up n8n workflows too, then clears the cookie.
app.delete("/api/account", requireAuth, async (req, res) => {
  const password = String(req.body?.password || "");
  const hash = getUserPasswordHash(req.user.id);
  if (!hash || !bcrypt.compareSync(password, hash)) {
    return res.status(403).json({ error: "Password is incorrect." });
  }
  const wfIds = deleteAccountData(req.user.id);
  // Best-effort engine cleanup — app-side rows are already gone regardless.
  await Promise.allSettled(wfIds.map((id) => engine.deleteWorkflow(id).catch(() => {})));
  clearAuthCookie(res);
  res.json({ ok: true, deletedWorkflows: wfIds.length });
});

app.get("/api/me", (req, res) => {
  const u = currentUser(req);
  if (!u) return res.status(401).json({ error: "Not authenticated" });
  const row = getUserById(u.id);
  res.json({
    email: u.email,
    plan: row?.plan || "free",
    createdAt: row?.created_at,
    emailVerified: isEmailVerified(u.id),
  });
});

// Plan + usage summary (drives the sidebar meter).
app.get("/api/usage", requireAuth, (req, res) => {
  res.json(planSummary(req.user.id));
});

// Live engine health — drives the topbar status pill. Unauthenticated so the
// public landing page can show "all systems operational" too.
let _lastHealthCheck = { at: 0, n8nUp: true };
app.get("/api/health", async (req, res) => {
  const now = Date.now();
  if (now - _lastHealthCheck.at > 20_000) {
    const h = await engine.healthz();
    _lastHealthCheck = { at: now, n8nUp: !!h.ok };
  }
  res.json({
    ok: true,
    engine: _lastHealthCheck.n8nUp ? "operational" : "degraded",
    engine_name: engineName,
    ai: activeProvider,
    poller: "running",
    realtime: { users: connectedUserCount(), sockets: connectedSocketCount() },
    timestamp: now,
  });
});

// ── Phase 3: templates ──────────────────────────────────────────
app.get("/api/templates", requireAuth, (req, res) => {
  const connectedProviders = listConnections(req.user.id).map((c) => c.provider);
  res.json({
    templates: publicTemplates(),
    connected: connectedProviders,
  });
});

// ── Phase 3: notifications ──────────────────────────────────────
app.get("/api/notifications", requireAuth, (req, res) => {
  res.json({
    items: listNotifications(req.user.id, 30),
    unread: countUnreadNotifications(req.user.id),
  });
});

// SSE — long-lived stream for live notifications. Client opens an EventSource
// and listens for "notification" + "unread" events; we keep the socket warm
// with comment heartbeats from sse.js. Clients fall back to polling if the
// stream closes and refuses to reconnect.
app.get("/api/notifications/stream", requireAuth, (req, res) => {
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no", // disable proxy buffering (nginx/Caddy)
  });
  res.flushHeaders?.();
  // First push: current unread count so the bell hydrates immediately.
  res.write(`event: unread\ndata: ${JSON.stringify({ count: countUnreadNotifications(req.user.id) })}\n\n`);
  sseAdd(req.user.id, res);
  req.on("close", () => sseRemove(req.user.id, res));
});
app.post("/api/notifications/:id/read", requireAuth, (req, res) => {
  markNotificationRead(req.user.id, req.params.id);
  res.json({ ok: true });
});
app.post("/api/notifications/read-all", requireAuth, (req, res) => {
  markAllNotificationsRead(req.user.id);
  res.json({ ok: true });
});

// ── Phase 3: dashboard stats ────────────────────────────────────
app.get("/api/dashboard/stats", requireAuth, async (req, res) => {
  const userId = req.user.id;
  const workflows = listWorkflows(userId);
  let totalRuns = 0, success = 0, failed = 0;
  const recent = [];
  const failingByWorkflow = new Map();

  // Build the 7-day buckets (oldest first → today last) so the client can
  // render a sparkline without extra processing.
  const days = [];
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  for (let i = 6; i >= 0; i--) {
    const d = new Date(todayStart); d.setDate(d.getDate() - i);
    days.push({
      day: d.toISOString().slice(0, 10),
      from: d.getTime(),
      to: d.getTime() + 24 * 60 * 60 * 1000,
      total: 0, success: 0, failed: 0,
    });
  }
  function bucketFor(iso) {
    if (!iso) return null;
    const t = new Date(iso).getTime();
    for (const d of days) if (t >= d.from && t < d.to) return d;
    return null;
  }

  // Fetch all workflows' executions in parallel to keep dashboard latency bounded.
  const results = await Promise.allSettled(
    workflows.map((w) => engine.listExecutions(w.id, 25).then((r) => ({ w, list: r?.data || r || [] })))
  );
  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    const { w, list } = r.value;
    for (const e of list) {
      totalRuns++;
      const status = e.status || (e.finished ? "success" : "running");
      if (status === "success") success++;
      else if (status === "error" || status === "failed") {
        failed++;
        failingByWorkflow.set(w.id, (failingByWorkflow.get(w.id) || 0) + 1);
      }
      recent.push({
        workflow_id: w.id,
        workflow_name: w.name || "Untitled",
        status,
        started_at: e.startedAt,
        stopped_at: e.stoppedAt,
      });
      const bucket = bucketFor(e.startedAt);
      if (bucket) {
        bucket.total++;
        if (status === "success") bucket.success++;
        else if (status === "error" || status === "failed") bucket.failed++;
      }
    }
  }
  recent.sort((a, b) => new Date(b.started_at || 0) - new Date(a.started_at || 0));
  const topFailing = [...failingByWorkflow.entries()]
    .sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([id, n]) => ({ id, name: workflows.find((w) => w.id === id)?.name || "Untitled", failures: n }));

  // ── "This Week" insights — rule-based, derived from data we already have.
  // The dashboard renders these as a hero panel above the stat tiles so the
  // user gets a one-glance verdict instead of staring at five numbers.
  const peak = days.reduce((m, d) => (d.total > (m?.total || 0) ? d : m), null);
  const weekTotal = days.reduce((n, d) => n + d.total, 0);
  const weekSuccess = days.reduce((n, d) => n + d.success, 0);
  const weekFailed = days.reduce((n, d) => n + d.failed, 0);
  const weekRate = weekTotal ? weekSuccess / weekTotal : null;
  // Avg of the first 4 vs last 3 days as a cheap "this week vs last few days" trend.
  const firstHalf = days.slice(0, 4).reduce((n, d) => n + d.total, 0) / 4;
  const lastHalf  = days.slice(4).reduce((n, d) => n + d.total, 0) / 3;
  const trendDelta = firstHalf > 0 ? ((lastHalf - firstHalf) / firstHalf) * 100 : (lastHalf > 0 ? 100 : 0);
  const activeIds = new Set(recent.map((r) => r.workflow_id));
  const idleAutomations = workflows.filter((w) => !activeIds.has(w.id)).slice(0, 5)
    .map((w) => ({ id: w.id, name: w.name || "Untitled" }));

  let reliability = "unknown"; // "excellent" | "healthy" | "watch" | "unknown"
  if (weekRate != null) {
    if (weekRate >= 0.99) reliability = "excellent";
    else if (weekRate >= 0.9) reliability = "healthy";
    else reliability = "watch";
  }

  const insights = {
    week_total: weekTotal,
    week_success: weekSuccess,
    week_failed: weekFailed,
    week_rate: weekRate == null ? null : +(weekRate * 100).toFixed(1),
    reliability,
    trend_delta: +trendDelta.toFixed(0),
    peak_day: peak && peak.total > 0 ? { day: peak.day, total: peak.total } : null,
    idle_automations: idleAutomations,
    automations_total: workflows.length,
  };

  res.json({
    runs_total: totalRuns,
    runs_success: success,
    runs_failed: failed,
    success_rate: totalRuns ? +(success / totalRuns * 100).toFixed(1) : null,
    runs_this_month: getRunsThisMonth(userId),
    recent: recent.slice(0, 20),
    top_failing: topFailing,
    automations_count: workflows.length,
    series_7d: days.map(({ day, total, success, failed }) => ({ day, total, success, failed })),
    insights,
  });
});

// ── Phase 3: automation tags ────────────────────────────────────
app.post("/api/automations/:id/tags", requireAuth, (req, res) => {
  if (!ownsOr404(req, res)) return;
  setWorkflowTags(req.user.id, req.params.id, String(req.body?.tags || ""));
  res.json({ ok: true });
});
app.get("/api/automations/:id/tags", requireAuth, (req, res) => {
  if (!ownsOr404(req, res)) return;
  res.json({ tags: getWorkflowTags(req.user.id, req.params.id) });
});

app.post("/api/me/password", requireAuth, async (req, res) => {
  const { current, next } = req.body || {};
  if (!current || !next) return res.status(400).json({ error: "Both current and new password are required." });
  try { validatePassword(String(next)); } catch (e) { return res.status(400).json({ error: e.message }); }
  const hash = getUserPasswordHash(req.user.id);
  if (!hash || !bcrypt.compareSync(String(current), hash)) {
    return res.status(400).json({ error: "Current password is wrong." });
  }
  updateUserPassword(req.user.id, bcrypt.hashSync(String(next), 10));
  res.json({ ok: true });
});

// ── Connections vault: providers catalog + per-user credentials ──
app.get("/api/providers", requireAuth, (req, res) => {
  res.json({ providers: listProvidersPublic() });
});

app.get("/api/connections", requireAuth, (req, res) => {
  const rows = listConnections(req.user.id).map((c) => ({
    id: c.id,
    provider: c.provider,
    label: c.label,
    createdAt: c.created_at,
  }));
  res.json({ connections: rows });
});

app.post("/api/connections", requireAuth, (req, res) => {
  // Plan limit: connections per user.
  try { enforce(req.user.id, "add_connection"); }
  catch (err) {
    if (err instanceof PlanLimitError) return res.status(err.status).json({ error: err.message, code: err.code, info: err.info });
    return res.status(500).json({ error: err.message });
  }
  const { provider, label, data } = req.body || {};
  const p = getProvider(provider);
  if (!p) return res.status(400).json({ error: "Unknown provider." });
  if (!data || typeof data !== "object")
    return res.status(400).json({ error: "Missing data." });
  // Verify every required field has a value.
  for (const f of p.fields) {
    if (f.required && !data[f.name]) {
      return res.status(400).json({ error: `${f.label} is required.` });
    }
  }
  const safeLabel = String(label || p.label).slice(0, 80);
  const conn = addConnection(req.user.id, provider, safeLabel, data);
  res.json({ connection: conn });
});

app.delete("/api/connections/:id", requireAuth, (req, res) => {
  deleteConnection(req.user.id, req.params.id);
  res.json({ ok: true });
});

// ── A user's own automations ─────────────────────────────────────
app.get("/api/workflows", requireAuth, (req, res) => {
  const rows = listWorkflows(req.user.id).map((w) => ({
    id: w.id,
    name: w.name || "Untitled automation",
    tags: w.tags || "",
    url: `/automation/${w.id}`,
    createdAt: w.created_at,
  }));
  res.json({ workflows: rows });
});

// ── Reusable in-memory token-bucket rate limiter ─────────────────
// Used by /api/chat (per-user) and /api/forgot-password (per-IP).
function makeBucket(maxPerWindow, windowMs) {
  const buckets = new Map(); // key -> { tokens, lastRefill, max }
  const refillPerMs = maxPerWindow / windowMs;
  return function check(key) {
    const now = Date.now();
    let b = buckets.get(key);
    if (!b) { b = { tokens: maxPerWindow, lastRefill: now }; buckets.set(key, b); }
    b.tokens = Math.min(maxPerWindow, b.tokens + (now - b.lastRefill) * refillPerMs);
    b.lastRefill = now;
    if (b.tokens < 1) return false;
    b.tokens -= 1;
    return true;
  };
}

// /api/chat: per-user, varies by plan.
const RATE = { free: 6, normal: 20, pro: 60, enterprise: 200 }; // msgs/min
const chatBuckets = new Map();
function chatRateLimit(req, res, next) {
  const userId = req.user.id;
  const planId = (getUserById(userId)?.plan) || "free";
  const max = RATE[planId] || RATE.free;
  const refillPerMs = max / 60_000;
  const now = Date.now();
  let b = chatBuckets.get(userId);
  if (!b || b.max !== max) {
    b = { tokens: max, lastRefill: now, max };
    chatBuckets.set(userId, b);
  }
  b.tokens = Math.min(max, b.tokens + (now - b.lastRefill) * refillPerMs);
  b.lastRefill = now;
  if (b.tokens < 1) {
    return res.status(429).json({ error: "Too many messages in a short period. Slow down a moment." });
  }
  b.tokens -= 1;
  next();
}

// /api/forgot-password: per-IP, prevents enumeration sweeps + email-provider spam.
const forgotBucketMinute = makeBucket(5, 60_000);
const forgotBucketHour = makeBucket(20, 60 * 60_000);
function forgotRateLimit(req, res, next) {
  const ip = req.ip || req.headers["x-forwarded-for"] || req.connection?.remoteAddress || "unknown";
  if (!forgotBucketMinute(ip) || !forgotBucketHour(ip)) {
    return res.status(429).json({ error: "Too many reset attempts. Try again later." });
  }
  next();
}

// ── Chat (scoped to the logged-in user) ──────────────────────────
app.post("/api/chat", requireAuth, chatRateLimit, async (req, res) => {
  const { message } = req.body || {};
  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "message is required" });
  }

  // Plan enforcement: daily chat-message cap.
  try { enforce(req.user.id, "chat_message"); }
  catch (err) {
    if (err instanceof PlanLimitError) return res.status(err.status).json({ error: err.message, code: err.code, info: err.info });
    return res.status(500).json({ error: err.message });
  }

  res.setHeader("Content-Type", "application/x-ndjson");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("X-Accel-Buffering", "no"); // disable nginx/proxy buffering

  // Heartbeat: write a tiny JSON ping every 10s so the connection doesn't
  // get killed by proxies / mobile networks while the agent is doing a
  // long tool call (n8n MCP, OAuth, slow LLM). The client safely ignores
  // any event with `type === "ping"`.
  const hb = setInterval(() => {
    try { res.write(JSON.stringify({ type: "ping", at: Date.now() }) + "\n"); }
    catch { /* socket gone, the agent loop will fail naturally */ }
  }, 10_000);
  // Make sure we never leak the interval.
  res.on("close", () => clearInterval(hb));
  res.on("finish", () => clearInterval(hb));

  const userId = req.user.id;
  // Load prior conversation, scoped to the currently-active provider. Rows
  // authored by a different provider are intentionally ignored so that
  // switching `LLM_PROVIDER` between sessions doesn't corrupt the loop with
  // foreign-shaped messages.
  const prior = loadChatHistory(userId, activeProvider, 100).map((row) => {
    try { return { role: row.role, content: JSON.parse(row.content) }; }
    catch { return { role: row.role, content: row.content }; }
  });
  const history = [...prior, { role: "user", content: message }];
  appendChatMessage(userId, "user", JSON.stringify(message), activeProvider);

  const send = (obj) => res.write(JSON.stringify(obj) + "\n");
  let createdAny = false;
  const priorLen = prior.length + 1; // entries already known/persisted

  try {
    const { reply, history: updated } = await runAgent(
      history,
      (event) => {
        if (event.type === "tool") {
          send({ type: "tool", name: event.name });
        } else if (
          event.type === "tool_result" &&
          event.name === "n8n_create_workflow" &&
          !event.isError
        ) {
          // Plan enforcement: active-automation cap.
          // If the user is at their cap, we delete the just-created n8n workflow
          // and surface a paywall toast instead of recording ownership.
          const wf = parseWorkflow(event.text);
          if (!wf?.id) return;
          try {
            enforce(userId, "create_automation");
          } catch (e) {
            if (e instanceof PlanLimitError) {
              // Best-effort cleanup; ignore failure here, just log.
              engine.deleteWorkflow(wf.id).catch(() => {});
              send({ type: "limit", code: e.code, text: e.message, info: e.info });
              return;
            }
            throw e;
          }
          recordWorkflow(userId, wf.id, wf.name);
          createdAny = true;
          // Surface the newly-minted workflow to the client so it can
          // render the graph inline in the chat without waiting for the
          // sidebar to refresh.
          send({ type: "created", id: wf.id, name: wf.name });
        }
      },
      { userId }
    );
    // Persist only the NEW messages the provider added during this turn.
    for (let i = priorLen; i < updated.length; i++) {
      const m = updated[i];
      try { appendChatMessage(userId, m.role, JSON.stringify(m.content), activeProvider); } catch {}
    }
    recordUsage(userId, "chat_msgs", 1);
    send({ type: "reply", text: reply, workflowsChanged: createdAny });
  } catch (err) {
    console.error("[chat] error:", err);
    // Map common failure shapes to a human message so the user sees something
    // actionable instead of the raw `Error: fetch failed` or AbortError text.
    let text = err.message || "Something went wrong.";
    const m = (err.message || "").toLowerCase();
    if (m.includes("fetch failed") || m.includes("econnrefused") || m.includes("enotfound")) {
      text = "The AI service didn't respond. This is usually a transient OpenRouter / network blip — try sending the same message again.";
    } else if (m.includes("timeout") || m.includes("aborted")) {
      text = "That took longer than expected and timed out. Try again — long tool chains sometimes need a second pass.";
    } else if (m.includes("429") || m.includes("rate limit")) {
      text = "Hit the AI provider's rate limit. Wait ~20 seconds and try again.";
    } else if (m.includes("401") || m.includes("403")) {
      text = "The AI provider rejected our key. The server admin needs to check OPENAI_API_KEY / OPENROUTER credentials.";
    }
    send({ type: "error", text });
  } finally {
    clearInterval(hb);
    res.end();
  }
});

// ── Automation controls — all proxied internally to n8n. Users never see n8n. ─
function ownsOr404(req, res) {
  if (!userOwnsWorkflow(req.user.id, req.params.id)) {
    res.status(404).json({ error: "Automation not found." });
    return false;
  }
  return true;
}

// Friendly label for an n8n node type, hiding the engine-specific naming.
function friendlyType(t) {
  const raw = String(t || "").replace(/^n8n-nodes-base\./, "");
  const map = {
    scheduleTrigger: "Schedule",
    manualTrigger: "Manual trigger",
    webhook: "Webhook trigger",
    cron: "Schedule",
    httpRequest: "HTTP request",
    telegram: "Telegram",
    slack: "Slack",
    gmail: "Gmail",
    googleSheets: "Google Sheets",
    notion: "Notion",
    openAi: "OpenAI",
    set: "Set values",
    if: "Branch (If)",
    switch: "Branch (Switch)",
    wait: "Wait",
    merge: "Merge",
    function: "Custom code",
    code: "Custom code",
    splitInBatches: "Loop in batches",
    emailSend: "Send email",
    respondToWebhook: "Webhook reply",
  };
  return map[raw] || raw.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase()).trim();
}

app.get("/api/automations/:id", requireAuth, async (req, res) => {
  if (!ownsOr404(req, res)) return;
  try {
    const w = await engine.getWorkflow(req.params.id);
    // Build a clean step list ordered by topological flow when possible.
    const nodes = (w.nodes || []).map((n) => ({
      id: n.id || n.name,
      name: n.name,
      type: friendlyType(n.type),
      raw_type: n.type,
      is_trigger: /trigger$|webhook$|cron$/i.test(n.type) || (n.type || "").toLowerCase().includes("trigger"),
    }));
    // Connections: { fromNodeName: { main: [[{ node, index }]] } }
    const connOut = {};
    for (const [from, t] of Object.entries(w.connections || {})) {
      const outs = (t.main || []).flat().map((c) => c.node).filter(Boolean);
      if (outs.length) connOut[from] = outs;
    }
    res.json({
      id: w.id,
      name: w.name || "Untitled automation",
      active: !!w.active,
      stepCount: nodes.length,
      updatedAt: w.updatedAt,
      createdAt: w.createdAt,
      nodes,
      connections: connOut,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/automations/:id/rename", requireAuth, async (req, res) => {
  if (!ownsOr404(req, res)) return;
  const name = String(req.body?.name || "").trim();
  if (!name) return res.status(400).json({ error: "Name is required." });
  try {
    await engine.updateWorkflow(req.params.id, { name });
    renameWorkflow(req.user.id, req.params.id, name);
    res.json({ ok: true, name });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Run-once. n8n's public API doesn't expose direct execution, but the internal
// REST endpoint /rest/workflows/:id/run does. Best-effort — if n8n changes
// this, we surface a clean error message to the user.
app.post("/api/automations/:id/run", requireAuth, async (req, res) => {
  if (!ownsOr404(req, res)) return;
  try {
    const r = await engine.runWorkflow(req.params.id);
    if (!r.ok) {
      return res.status(502).json({
        error:
          "Manual run isn't available right now. Turn the automation on instead — it'll run on its schedule.",
      });
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/automations/:id/activate", requireAuth, async (req, res) => {
  if (!ownsOr404(req, res)) return;
  try { await engine.setActive(req.params.id, true); res.json({ ok: true }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/automations/:id/deactivate", requireAuth, async (req, res) => {
  if (!ownsOr404(req, res)) return;
  try { await engine.setActive(req.params.id, false); res.json({ ok: true }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete("/api/automations/:id", requireAuth, async (req, res) => {
  if (!ownsOr404(req, res)) return;
  try {
    await engine.deleteWorkflow(req.params.id);
    // Also clean up our ownership row
    (await import("./db.js")).default
      .prepare("DELETE FROM workflows WHERE id=? AND user_id=?")
      .run(req.params.id, req.user.id);
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get("/api/automations/:id/runs", requireAuth, async (req, res) => {
  if (!ownsOr404(req, res)) return;
  try {
    const r = await engine.listExecutions(req.params.id, 10);
    res.json({
      runs: (r?.data || r || []).map((e) => ({
        id: e.id, finished: !!e.finished, status: e.status, startedAt: e.startedAt, stoppedAt: e.stoppedAt,
      })),
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/reset", requireAuth, (req, res) => {
  clearChatHistory(req.user.id);
  res.json({ ok: true });
});

// ── 404 + 500 handlers (must be LAST, after every route + static) ──────────
// Unknown /api/* → JSON 404 so clients parse it; everything else → branded page.
app.use((req, res) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({ error: "Not found" });
  }
  res.status(404).sendFile(join(WEB_DIR, "404.html"));
});
// Express error handler (4 args). API errors stay JSON; page errors get the
// branded 500. Never leak a stack trace to the client.
app.use((err, req, res, next) => {
  console.error("[unhandled]", err);
  if (res.headersSent) return next(err);
  if (req.path.startsWith("/api/")) {
    return res.status(500).json({ error: "Something went wrong on our end." });
  }
  res.status(500).sendFile(join(WEB_DIR, "500.html"));
});

const PORT = process.env.PORT || 3000;

function checkEnv() {
  const missing = [];
  if (activeProvider === "anthropic") {
    if (!process.env.ANTHROPIC_API_KEY) missing.push("ANTHROPIC_API_KEY");
  } else {
    if (!process.env.OPENAI_API_KEY) missing.push("OPENAI_API_KEY");
  }
  if (!process.env.N8N_API_KEY || process.env.N8N_API_KEY.includes("paste"))
    missing.push("N8N_API_KEY");
  if (!process.env.APP_SECRET) {
    console.warn("\n⚠️  APP_SECRET not set — logins will be invalidated on restart. Set it in .env.\n");
  }
  if (missing.length) {
    console.warn(
      `\n⚠️  Missing config in .env: ${missing.join(", ")}\n` +
        `   The app will start, but the agent won't work until these are set.\n`
    );
  }
}

app.listen(PORT, () => {
  checkEnv();
  console.log(`\n✅ Flowforge running:  http://localhost:${PORT}`);
  console.log(`   AI provider:        ${activeProvider} (${activeModel})`);
  console.log(`   Accounts:           enabled (per-user isolation)`);
  console.log(`   n8n should be at:   ${process.env.N8N_API_URL || "http://localhost:5678"}\n`);
  startUsagePoller();
  console.log("   Usage poller:       started (60s tick)\n");
});
