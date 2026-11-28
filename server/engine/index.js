// Engine abstraction — Flowforge talks to ONE automation engine through this
// interface, chosen at boot by the ENGINE_ADAPTER env var (default "n8n").
//
// This is the seam that makes the engine swappable: every call site that used
// to import n8n-admin.js now imports { engine } from here. To add an engine,
// implement the same method surface in a new adapter and register it below.
//
// EngineAdapter surface:
//   createCredential({name,type,data}) -> {id,...}
//   getWorkflow(id)                     -> workflow detail
//   setActive(id, active)               -> void
//   deleteWorkflow(id)                  -> void
//   listExecutions(workflowId, limit)   -> {data:[...]} | [...]
//   updateWorkflow(id, fields)          -> void
//   runWorkflow(id)                     -> {ok}
//   healthz()                           -> {ok}

import * as n8n from "./n8n-adapter.js";
import * as mastra from "./mastra-adapter.js";

const ADAPTERS = { n8n, mastra };

const requested = (process.env.ENGINE_ADAPTER || "n8n").toLowerCase();
const chosen = ADAPTERS[requested] || n8n;

if (!ADAPTERS[requested]) {
  console.warn(`[engine] unknown ENGINE_ADAPTER="${requested}", falling back to n8n`);
}

export const engine = chosen;
export const engineName = chosen.name || "n8n";
