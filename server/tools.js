// "Local" tools that live in our backend (not in n8n-mcp). The agent sees these
// alongside the n8n tools. They give it:
//   - awareness of the user's saved connections (without seeing the secrets)
//   - the ability to wire a saved connection into a real n8n credential
//   - the ability to read API docs from the web (so it stops inventing APIs)

import { listConnections, getDecrypted, setN8nCredentialId, addConnection } from "./vault.js";
import { getProvider, listProvidersPublic } from "./catalog.js";
import { engine } from "./engine/index.js";

export const LOCAL_TOOLS = {
  // ── Connections ─────────────────────────────────────────────────
  list_my_connections: {
    description:
      "List the saved connections (linked accounts / API keys) for the current user. " +
      "Use this BEFORE building any workflow to see what credentials are already available. " +
      "Returns only labels — never secret values.",
    schema: { type: "object", properties: {} },
    async run(_args, ctx) {
      const rows = listConnections(ctx.userId).map((r) => ({
        connection_id: r.id,
        provider: r.provider,
        label: r.label,
        already_in_n8n: !!r.n8n_credential_id,
      }));
      return {
        text: JSON.stringify({ connections: rows }, null, 2),
        isError: false,
      };
    },
  },

  list_supported_providers: {
    description:
      "List every provider Flowforge knows how to connect (Telegram, Higgsfield, fal.ai, OpenAI, Slack, Notion, etc.). " +
      "Use this when the user wants to automate something involving an external service so you know what's supported. " +
      "Tell the user to go to the Connections page to add any missing ones.",
    schema: { type: "object", properties: {} },
    async run() {
      const providers = listProvidersPublic().map((p) => ({
        id: p.id,
        label: p.label,
        description: p.description,
      }));
      return { text: JSON.stringify({ providers }, null, 2), isError: false };
    },
  },

  save_user_credential: {
    description:
      "Save a credential the user provided in chat (API key, bot token, etc.) into the encrypted vault. " +
      "Use this IMMEDIATELY when the user pastes a credential value. The fields object must match the " +
      "expected fields for the provider (see list_supported_providers for what each provider needs). " +
      "Returns the connection_id you should then pass to provision_n8n_credential to wire it into a workflow.",
    schema: {
      type: "object",
      required: ["provider", "fields"],
      properties: {
        provider: { type: "string", description: "Provider id, e.g. 'telegram_bot', 'higgsfield', 'openai'." },
        label: { type: "string", description: "Short display name for this connection (optional)." },
        fields: {
          type: "object",
          description: "The credential values, e.g. { accessToken: '...' } for telegram_bot, { apiKey: '...' } for openai.",
          additionalProperties: { type: "string" },
        },
      },
    },
    async run({ provider, label, fields }, ctx) {
      const p = getProvider(provider);
      if (!p) return { text: `Unknown provider "${provider}". Call list_supported_providers first.`, isError: true };
      if (!fields || typeof fields !== "object") {
        return { text: "Missing 'fields' object with the credential values.", isError: true };
      }
      // Validate required fields are present
      for (const f of p.fields) {
        if (f.required && !fields[f.name]) {
          return { text: `Missing required field '${f.name}' (${f.label}) for ${p.label}.`, isError: true };
        }
      }
      const conn = addConnection(ctx.userId, provider, (label || p.label).slice(0, 80), fields);
      return {
        text: JSON.stringify({
          ok: true,
          connection_id: conn.id,
          provider: conn.provider,
          label: conn.label,
          note: "Saved encrypted. Now call provision_n8n_credential with this connection_id to attach it to the automation.",
        }),
        isError: false,
      };
    },
  },

  provision_n8n_credential: {
    description:
      "Take a saved connection and create the matching n8n credential so it can be attached to workflow nodes. " +
      "Returns the new n8n credential ID + name + type for you to reference inside the workflow JSON. " +
      "If the connection has already been provisioned, returns the cached credential id (no duplicate created).",
    schema: {
      type: "object",
      required: ["connection_id"],
      properties: {
        connection_id: {
          type: "string",
          description: "id from list_my_connections of the user's saved connection.",
        },
      },
    },
    async run({ connection_id }, ctx) {
      const conn = getDecrypted(ctx.userId, connection_id);
      if (!conn) return { text: "Connection not found.", isError: true };
      if (conn.n8n_credential_id) {
        const p = getProvider(conn.provider);
        return {
          text: JSON.stringify({
            credential_id: conn.n8n_credential_id,
            name: `Flowforge: ${conn.label}`,
            type: p?.n8n_type,
            cached: true,
          }),
          isError: false,
        };
      }
      const p = getProvider(conn.provider);
      if (!p) return { text: `Unknown provider: ${conn.provider}`, isError: true };
      try {
        const data = p.buildN8nData ? p.buildN8nData(conn.data) : conn.data;
        const created = await engine.createCredential({
          name: `Flowforge: ${conn.label}`,
          type: p.n8n_type,
          data,
        });
        setN8nCredentialId(ctx.userId, conn.id, created.id);
        return {
          text: JSON.stringify({
            credential_id: created.id,
            name: created.name,
            type: created.type || p.n8n_type,
            cached: false,
          }),
          isError: false,
        };
      } catch (err) {
        return { text: `Failed to create n8n credential: ${err.message}`, isError: true };
      }
    },
  },

  // ── Real-world docs lookup (so the agent stops inventing APIs) ─────
  fetch_url: {
    description:
      "Fetch a URL and return its visible text content. USE THIS to read real API documentation " +
      "BEFORE building a workflow that calls an external service you haven't used before. " +
      "Never invent endpoints, auth schemes, body shapes, or response fields — look them up first.",
    schema: {
      type: "object",
      required: ["url"],
      properties: {
        url: { type: "string", description: "Absolute https URL of the page to fetch." },
      },
    },
    async run({ url }) {
      if (!/^https?:\/\//i.test(url || "")) {
        return { text: "URL must start with http:// or https://", isError: true };
      }
      try {
        const res = await fetch(url, {
          redirect: "follow",
          headers: { "User-Agent": "Flowforge-Agent/1.0" },
          signal: AbortSignal.timeout(15000),
        });
        const raw = await res.text();
        const text = raw
          .replace(/<script[\s\S]*?<\/script>/gi, "")
          .replace(/<style[\s\S]*?<\/style>/gi, "")
          .replace(/<[^>]+>/g, " ")
          .replace(/&nbsp;/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 10000);
        return { text: `[HTTP ${res.status}] ${text}`, isError: !res.ok };
      } catch (err) {
        return { text: `fetch_url error: ${err.message}`, isError: true };
      }
    },
  },
};
