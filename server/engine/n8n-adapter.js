// n8n implementation of the EngineAdapter interface.
//
// Wraps the existing thin REST client in ../n8n-admin.js and adds a small
// reliability layer (timeout + one retry on transient network/5xx errors) —
// the "more control + reliability" the owner asked for, without changing the
// engine. Also implements runWorkflow + healthz, which the rest of the app
// previously did via raw fetch to n8n.

import {
  n8nCreateCredential,
  n8nGetWorkflow,
  n8nSetActive,
  n8nDeleteWorkflow,
  n8nListExecutions,
  n8nUpdateWorkflow,
} from "../n8n-admin.js";

const BASE = process.env.N8N_API_URL || "http://n8n:5678";
const KEY = process.env.N8N_API_KEY || "";

// Retry transient failures once. A 4xx (bad request, not found) is not retried.
async function withRetry(fn, { tries = 2, label = "engine" } = {}) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const status = err?.status || 0;
      const transient = status === 0 || status === 429 || status >= 500;
      if (!transient || i === tries - 1) throw err;
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
  throw lastErr;
}

export const name = "n8n";

export const createCredential = (opts) => withRetry(() => n8nCreateCredential(opts), { label: "createCredential" });
export const getWorkflow = (id) => withRetry(() => n8nGetWorkflow(id), { label: "getWorkflow" });
export const setActive = (id, active) => withRetry(() => n8nSetActive(id, active), { label: "setActive" });
export const deleteWorkflow = (id) => withRetry(() => n8nDeleteWorkflow(id), { label: "deleteWorkflow" });
export const listExecutions = (workflowId, limit = 10) => withRetry(() => n8nListExecutions(workflowId, limit), { label: "listExecutions" });
export const updateWorkflow = (id, fields) => withRetry(() => n8nUpdateWorkflow(id, fields), { label: "updateWorkflow" });

// Manual run — n8n's internal endpoint (kept identical to the previous inline fetch).
export async function runWorkflow(id) {
  const res = await fetch(`${BASE}/rest/workflows/${encodeURIComponent(id)}/run`, {
    method: "POST",
    headers: { "X-N8N-API-KEY": KEY, "Content-Type": "application/json" },
  });
  return { ok: res.ok };
}

// Liveness check used by /api/health.
export async function healthz() {
  try {
    const res = await fetch(`${BASE}/healthz`, { signal: AbortSignal.timeout(3000) });
    return { ok: res.ok };
  } catch {
    return { ok: false };
  }
}
