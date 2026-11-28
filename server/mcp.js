// Bridges the open-source `n8n-mcp` server into our app.
//
// n8n-mcp gives the AI two things:
//   1. Knowledge of every n8n node (search_nodes, get_node, validate_workflow...)
//   2. The ability to create/deploy workflows on your n8n (n8n_create_workflow...)
//
// We launch it as a child process and talk to it over MCP (stdio).

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

let client = null;

export async function getMcpClient() {
  if (client) return client;

  const transport = new StdioClientTransport({
    command: "npx",
    args: ["-y", "n8n-mcp"],
    env: {
      ...process.env,
      MCP_MODE: "stdio",
      LOG_LEVEL: "error",
      DISABLE_CONSOLE_OUTPUT: "true",
      // Allow connecting to n8n on localhost / a private IP. n8n-mcp blocks these
      // by default (SSRF protection); "permissive" is correct for a local instance.
      WEBHOOK_SECURITY_MODE: process.env.WEBHOOK_SECURITY_MODE || "permissive",
      // These let the management tools talk to YOUR n8n instance:
      N8N_API_URL: process.env.N8N_API_URL,
      N8N_API_KEY: process.env.N8N_API_KEY,
    },
  });

  client = new Client(
    { name: "n8n-ai-builder", version: "0.1.0" },
    { capabilities: {} }
  );

  await client.connect(transport);
  console.log("[mcp] connected to n8n-mcp");
  return client;
}

import { LOCAL_TOOLS } from "./tools.js";

// Returns the MCP tools + local backend tools in a provider-neutral shape.
// Each provider (OpenAI / Anthropic) reshapes these to its own format.
export async function listToolsRaw() {
  const c = await getMcpClient();
  const { tools } = await c.listTools();
  const mcpTools = tools.map((t) => ({
    name: t.name,
    description: t.description ?? "",
    schema: t.inputSchema ?? { type: "object", properties: {} },
  }));
  const localTools = Object.entries(LOCAL_TOOLS).map(([name, t]) => ({
    name,
    description: t.description,
    schema: t.schema,
  }));
  return [...localTools, ...mcpTools];
}

// Executes one tool call. ctx carries per-request info (currently the user id)
// so local tools can scope to the right user. MCP tools ignore ctx.
export async function callTool(name, args, ctx = {}) {
  if (LOCAL_TOOLS[name]) {
    try {
      return await LOCAL_TOOLS[name].run(args ?? {}, ctx);
    } catch (err) {
      return { text: `${name} error: ${err.message}`, isError: true };
    }
  }
  const c = await getMcpClient();
  const result = await c.callTool({ name, arguments: args ?? {} });
  const text = (result.content ?? [])
    .filter((p) => p.type === "text")
    .map((p) => p.text)
    .join("\n");
  return { text: text || "(no output)", isError: Boolean(result.isError) };
}
