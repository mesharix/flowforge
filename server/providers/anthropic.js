// Anthropic (Claude) agent loop.

import Anthropic from "@anthropic-ai/sdk";
import { callTool } from "../mcp.js";
import { SYSTEM_PROMPT } from "../prompt.js";
import { recordUsage } from "../db.js";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MODEL = process.env.CLAUDE_MODEL || "claude-sonnet-4-6";
const MAX_STEPS = 25;

// `history` is Anthropic-format messages ({ role, content }).
// `ctx` forwards per-user context to backend tools (see openai.js for details).
export async function runAnthropic(history, tools, onEvent = () => {}, ctx = {}) {
  const claudeTools = tools.map((t) => ({
    name: t.name,
    description: t.description,
    input_schema: t.schema,
  }));

  const messages = [...history];

  for (let step = 0; step < MAX_STEPS; step++) {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      tools: claudeTools,
      messages,
    });

    // Record token usage against the user (drives usage meter + future billing).
    if (ctx?.userId && response.usage) {
      const total = (response.usage.input_tokens || 0) + (response.usage.output_tokens || 0);
      if (total) {
        try { recordUsage(ctx.userId, "llm_tokens", total); } catch {}
      }
    }

    messages.push({ role: "assistant", content: response.content });

    if (response.stop_reason !== "tool_use") {
      const finalText = response.content
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("\n");
      return { reply: finalText, history: messages };
    }

    const toolResults = [];
    for (const block of response.content) {
      if (block.type !== "tool_use") continue;
      onEvent({ type: "tool", name: block.name });
      let result;
      try {
        result = await callTool(block.name, block.input, ctx);
      } catch (err) {
        result = { text: `Tool error: ${err.message}`, isError: true };
      }
      onEvent({ type: "tool_result", name: block.name, text: result.text, isError: result.isError });
      toolResults.push({
        type: "tool_result",
        tool_use_id: block.id,
        content: result.text,
        is_error: result.isError,
      });
    }

    messages.push({ role: "user", content: toolResults });
  }

  return {
    reply:
      "I hit the step limit while building this. Tell me to continue and I'll pick up where I left off.",
    history: messages,
  };
}
