// Mastra implementation of the EngineAdapter interface — SCAFFOLD.
//
// This is intentionally a documented stub. Selecting it (ENGINE_ADAPTER=mastra)
// makes the app boot and the admin/CRUD surface route here, but the two pieces
// that actually make "AI builds an automation that runs" work have NO drop-in
// Mastra equivalent and must be built first:
//
//   1. A NODE CATALOG for the agent. n8n ships ~400 node schemas that the AI
//      searches (search_nodes/get_node) and assembles into runnable JSON.
//      Mastra has no such catalog — its workflows are TypeScript code. So the
//      AI would have to GENERATE code, and we'd have to COMPILE + EXECUTE it
//      safely at runtime (sandboxing untrusted AI-written code). That is the
//      core unsolved piece — see DEPLOY.md "Mastra migration".
//
//   2. AN EXECUTION RUNTIME. n8n owns scheduling, webhooks, retries, and run
//      history. With Mastra you operate that yourself (a durable workflow
//      runner + a scheduler + an executions store).
//
// Until those exist, create/run/list throw a clear error instead of pretending
// to work. The CRUD methods that CAN be backed by a store are left as TODOs.

const NOT_READY =
  "Mastra engine is not implemented yet. The node catalog + safe code-execution runtime must be built first (see DEPLOY.md → Mastra migration). Set ENGINE_ADAPTER=n8n to use the working engine.";

export const name = "mastra";

export async function createCredential() { throw new Error(NOT_READY); }
export async function getWorkflow() { throw new Error(NOT_READY); }
export async function setActive() { throw new Error(NOT_READY); }
export async function deleteWorkflow() { throw new Error(NOT_READY); }
export async function listExecutions() { return { data: [] }; } // safe empty so dashboards don't crash
export async function updateWorkflow() { throw new Error(NOT_READY); }
export async function runWorkflow() { throw new Error(NOT_READY); }
export async function healthz() { return { ok: false, reason: "mastra-not-implemented" }; }
