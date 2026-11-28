// Thin client over n8n's public REST API for things our app does internally
// (creating credentials, fetching workflow status, activating/running).
// Keeps n8n hidden from users — Flowforge calls n8n; users never see it.

const BASE = process.env.N8N_API_URL || "http://n8n:5678";
const KEY = process.env.N8N_API_KEY || "";

async function n8nFetch(path, opts = {}) {
  const res = await fetch(`${BASE}/api/v1${path}`, {
    ...opts,
    headers: {
      "X-N8N-API-KEY": KEY,
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
  if (!res.ok) {
    const msg = data?.message || data?.raw || `n8n API ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return data;
}

export function n8nCreateCredential({ name, type, data }) {
  return n8nFetch("/credentials", { method: "POST", body: JSON.stringify({ name, type, data }) });
}
export function n8nGetWorkflow(id) {
  return n8nFetch(`/workflows/${id}`);
}
export function n8nSetActive(id, active) {
  const path = active ? `/workflows/${id}/activate` : `/workflows/${id}/deactivate`;
  return n8nFetch(path, { method: "POST" });
}
export function n8nDeleteWorkflow(id) {
  return n8nFetch(`/workflows/${id}`, { method: "DELETE" });
}
export function n8nListExecutions(workflowId, limit = 10) {
  return n8nFetch(`/executions?workflowId=${encodeURIComponent(workflowId)}&limit=${limit}`);
}

// Update workflow (used for rename — pass partial fields like {name: "..."})
export function n8nUpdateWorkflow(id, fields) {
  return n8nFetch(`/workflows/${id}`, { method: "PUT", body: JSON.stringify(fields) });
}
