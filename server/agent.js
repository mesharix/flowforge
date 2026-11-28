// Provider-agnostic entry point. Picks the LLM provider from LLM_PROVIDER
// (set in .env): "openai" (default) or "anthropic". Switch with one setting.

import { listToolsRaw } from "./mcp.js";
import { runOpenAI } from "./providers/openai.js";
import { runAnthropic } from "./providers/anthropic.js";

const PROVIDER = (process.env.LLM_PROVIDER || "openai").toLowerCase();

export const activeProvider = PROVIDER;
export const activeModel =
  PROVIDER === "anthropic"
    ? process.env.CLAUDE_MODEL || "claude-sonnet-4-6"
    : process.env.OPENAI_MODEL || "gpt-4o";

// `history` is in the active provider's message format (consistent per run).
// `ctx` carries per-request info — currently { userId } — so backend tools
// (the credentials vault, n8n credential provisioning) can scope correctly.
export async function runAgent(history, onEvent = () => {}, ctx = {}) {
  const tools = await listToolsRaw();
  return PROVIDER === "anthropic"
    ? runAnthropic(history, tools, onEvent, ctx)
    : runOpenAI(history, tools, onEvent, ctx);
}
