// OpenAI (GPT) agent loop. Same job as the Anthropic one, but using OpenAI's
// chat-completions tool-calling format.

import OpenAI from "openai";
import { callTool } from "../mcp.js";
import { SYSTEM_PROMPT } from "../prompt.js";
import { recordUsage } from "../db.js";

// Supports any OpenAI-compatible endpoint. Set OPENAI_BASE_URL to point at
// OpenRouter, Groq, Together, vLLM, etc. — same SDK, different provider.
const isOpenRouter =
  (process.env.OPENAI_BASE_URL || "").includes("openrouter.ai");
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL || undefined,
  defaultHeaders: isOpenRouter
    ? {
        "HTTP-Referer": process.env.APP_URL
          || (process.env.SERVER_HOST ? `http://${process.env.SERVER_HOST}:${process.env.PORT || 3000}` : "https://flowforge.app"),
        "X-Title": "Flowforge",
      }
    : undefined,
});
const MODEL = process.env.OPENAI_MODEL || "gpt-4o";
const MAX_STEPS = 25;

// `history` is OpenAI-format messages (no system message — we prepend it here).
// `ctx` is forwarded to callTool so local backend tools can scope per-user.
export async function runOpenAI(history, tools, onEvent = () => {}, ctx = {}) {
  const oaiTools = tools.map((t) => ({
    type: "function",
    function: { name: t.name, description: t.description, parameters: t.schema },
  }));

  const messages = [{ role: "system", content: SYSTEM_PROMPT }, ...history];

  for (let step = 0; step < MAX_STEPS; step++) {
    const res = await openai.chat.completions.create({
      model: MODEL,
      messages,
      tools: oaiTools,
      tool_choice: "auto",
    });

    // Safety check: confirm the response was actually served by the model we asked for.
    if (res.model && !res.model.startsWith(MODEL)) {
      console.warn(`[guard] expected model "${MODEL}" but provider returned "${res.model}"`);
    }
    // Record token usage against the user (drives usage meter + future billing).
    if (ctx?.userId && res.usage?.total_tokens) {
      try { recordUsage(ctx.userId, "llm_tokens", res.usage.total_tokens); } catch {}
    }
    const msg = res.choices[0].message;
    messages.push(msg);

    // No tool calls => final answer.
    if (!msg.tool_calls || msg.tool_calls.length === 0) {
      return { reply: msg.content || "", history: messages.slice(1) };
    }

    // Run each requested tool and feed the result back.
    for (const tc of msg.tool_calls) {
      onEvent({ type: "tool", name: tc.function.name });
      let args = {};
      try {
        args = JSON.parse(tc.function.arguments || "{}");
      } catch {
        /* leave args empty if the model sent malformed JSON */
      }
      let result;
      try {
        result = await callTool(tc.function.name, args, ctx);
      } catch (err) {
        result = { text: `Tool error: ${err.message}`, isError: true };
      }
      onEvent({ type: "tool_result", name: tc.function.name, text: result.text, isError: result.isError });
      messages.push({ role: "tool", tool_call_id: tc.id, content: result.text });
    }
  }

  return {
    reply:
      "I hit the step limit while building this. Tell me to continue and I'll pick up where I left off.",
    history: messages.slice(1),
  };
}
