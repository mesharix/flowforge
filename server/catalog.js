// Catalog of services Flowforge knows how to connect. Each entry says:
//  - what fields to collect from the user (rendered on the Connections page)
//  - which n8n credential type to create when wiring this into a workflow
//  - how to map the user's fields into n8n's credential data shape
//
// Most entries use n8n's universal HTTP auth credential types (httpHeaderAuth,
// httpBasicAuth, httpQueryAuth) — these wire into the HTTP Request node and work
// with ANY REST API, so the AI agent can build against the full long tail of
// services, not just ones with a dedicated node. A handful use dedicated n8n
// credential types where those are rock-solid (Telegram, Slack, Notion, OpenAI).
//
// `category` groups them on the Connections page. `popular` floats the common ones.

const H = (name, value) => ({ name, value }); // header-auth shape helper

export const PROVIDERS = {
  // ── Messaging & alerts ──────────────────────────────────────────
  telegram_bot: {
    label: "Telegram", category: "Messaging", popular: true,
    description: "Send messages, photos, and videos to Telegram chats. The optional Chat ID lets Flowforge ping you directly when an automation fails.",
    docs: "Open Telegram, message @BotFather, send /newbot, follow the prompts, and copy the token. Your Chat ID comes from @userinfobot.",
    n8n_type: "telegramApi",
    fields: [
      { name: "accessToken", label: "Bot token", type: "password", required: true, placeholder: "8123456789:AAH..." },
      { name: "chatId", label: "Your Chat ID (for failure alerts)", type: "text", required: false, placeholder: "658008794" },
    ],
    buildN8nData: (d) => ({ accessToken: d.accessToken }),
  },
  slack: {
    label: "Slack", category: "Messaging", popular: true,
    description: "Post messages to Slack channels.",
    docs: "Create a Slack app, install it in your workspace, then copy the Bot User OAuth Token (xoxb-...).",
    n8n_type: "slackApi",
    fields: [{ name: "accessToken", label: "Bot token", type: "password", required: true, placeholder: "xoxb-..." }],
    buildN8nData: (d) => ({ accessToken: d.accessToken }),
  },
  discord: {
    label: "Discord", category: "Messaging", popular: true,
    description: "Post messages to a Discord channel via a bot.",
    docs: "In the Discord Developer Portal, create an application + bot, then copy the Bot Token.",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "botToken", label: "Bot token", type: "password", required: true }],
    buildN8nData: (d) => H("Authorization", `Bot ${d.botToken}`),
  },
  whatsapp: {
    label: "WhatsApp (Cloud API)", category: "Messaging",
    description: "Send WhatsApp messages via Meta's Cloud API.",
    docs: "In Meta for Developers → WhatsApp → API Setup, copy the temporary or permanent access token.",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "token", label: "Access token", type: "password", required: true }],
    buildN8nData: (d) => H("Authorization", `Bearer ${d.token}`),
  },
  twilio: {
    label: "Twilio (SMS)", category: "Messaging",
    description: "Send SMS and WhatsApp messages.",
    docs: "From the Twilio Console copy your Account SID and Auth Token.",
    n8n_type: "httpBasicAuth",
    fields: [
      { name: "accountSid", label: "Account SID", type: "text", required: true, placeholder: "AC..." },
      { name: "authToken", label: "Auth token", type: "password", required: true },
    ],
    buildN8nData: (d) => ({ user: d.accountSid, password: d.authToken }),
  },
  pushover: {
    label: "Pushover", category: "Messaging",
    description: "Push notifications to your phone.",
    docs: "Create an application at https://pushover.net/apps/build to get an API token; your user key is on the dashboard.",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "token", label: "API token", type: "password", required: true }],
    buildN8nData: (d) => H("X-Pushover-Token", d.token),
  },

  // ── Email ───────────────────────────────────────────────────────
  sendgrid: {
    label: "SendGrid", category: "Email",
    description: "Send transactional and marketing email.",
    docs: "Create an API key at https://app.sendgrid.com/settings/api_keys",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "apiKey", label: "API key", type: "password", required: true, placeholder: "SG...." }],
    buildN8nData: (d) => H("Authorization", `Bearer ${d.apiKey}`),
  },
  mailgun: {
    label: "Mailgun", category: "Email",
    description: "Send email via Mailgun's API.",
    docs: "Find your private API key at https://app.mailgun.com/settings/api_security",
    n8n_type: "httpBasicAuth",
    fields: [{ name: "apiKey", label: "Private API key", type: "password", required: true, placeholder: "key-..." }],
    buildN8nData: (d) => ({ user: "api", password: d.apiKey }),
  },
  resend: {
    label: "Resend", category: "Email",
    description: "Modern email API for developers.",
    docs: "Create an API key at https://resend.com/api-keys",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "apiKey", label: "API key", type: "password", required: true, placeholder: "re_..." }],
    buildN8nData: (d) => H("Authorization", `Bearer ${d.apiKey}`),
  },
  brevo: {
    label: "Brevo (Sendinblue)", category: "Email",
    description: "Email + SMS marketing platform.",
    docs: "Create an API key at https://app.brevo.com/settings/keys/api",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "apiKey", label: "API key", type: "password", required: true, placeholder: "xkeysib-..." }],
    buildN8nData: (d) => H("api-key", d.apiKey),
  },
  mailchimp: {
    label: "Mailchimp", category: "Email",
    description: "Email marketing + audiences.",
    docs: "Account → Extras → API keys at https://admin.mailchimp.com/account/api/",
    n8n_type: "httpBasicAuth",
    fields: [{ name: "apiKey", label: "API key", type: "password", required: true }],
    buildN8nData: (d) => ({ user: "anystring", password: d.apiKey }),
  },

  // ── Productivity & docs ─────────────────────────────────────────
  notion: {
    label: "Notion", category: "Productivity", popular: true,
    description: "Read and write to Notion pages and databases.",
    docs: "Create an internal integration at https://www.notion.so/my-integrations and copy the secret.",
    n8n_type: "notionApi",
    fields: [{ name: "apiKey", label: "Integration secret", type: "password", required: true, placeholder: "secret_..." }],
    buildN8nData: (d) => ({ apiKey: d.apiKey }),
  },
  airtable: {
    label: "Airtable", category: "Productivity", popular: true,
    description: "Spreadsheet-database hybrid.",
    docs: "Create a personal access token at https://airtable.com/create/tokens",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "token", label: "Personal access token", type: "password", required: true, placeholder: "pat..." }],
    buildN8nData: (d) => H("Authorization", `Bearer ${d.token}`),
  },
  clickup: {
    label: "ClickUp", category: "Productivity",
    description: "Tasks and project management.",
    docs: "Settings → Apps → API Token at https://app.clickup.com/settings/apps",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "token", label: "API token", type: "password", required: true, placeholder: "pk_..." }],
    buildN8nData: (d) => H("Authorization", d.token),
  },
  asana: {
    label: "Asana", category: "Productivity",
    description: "Work and project management.",
    docs: "Create a personal access token at https://app.asana.com/0/my-apps",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "token", label: "Personal access token", type: "password", required: true }],
    buildN8nData: (d) => H("Authorization", `Bearer ${d.token}`),
  },
  todoist: {
    label: "Todoist", category: "Productivity",
    description: "To-do lists and reminders.",
    docs: "Settings → Integrations → Developer → copy the API token.",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "token", label: "API token", type: "password", required: true }],
    buildN8nData: (d) => H("Authorization", `Bearer ${d.token}`),
  },

  // ── Developer ───────────────────────────────────────────────────
  github: {
    label: "GitHub", category: "Developer", popular: true,
    description: "Repos, issues, PRs, releases.",
    docs: "Create a fine-grained or classic token at https://github.com/settings/tokens",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "token", label: "Personal access token", type: "password", required: true, placeholder: "ghp_..." }],
    buildN8nData: (d) => H("Authorization", `Bearer ${d.token}`),
  },
  gitlab: {
    label: "GitLab", category: "Developer",
    description: "Repos, issues, pipelines.",
    docs: "Create a personal access token at https://gitlab.com/-/profile/personal_access_tokens",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "token", label: "Personal access token", type: "password", required: true, placeholder: "glpat-..." }],
    buildN8nData: (d) => H("PRIVATE-TOKEN", d.token),
  },

  // ── CRM & sales ─────────────────────────────────────────────────
  hubspot: {
    label: "HubSpot", category: "CRM",
    description: "Contacts, deals, marketing.",
    docs: "Create a private app token in HubSpot → Settings → Integrations → Private Apps.",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "token", label: "Private app token", type: "password", required: true, placeholder: "pat-..." }],
    buildN8nData: (d) => H("Authorization", `Bearer ${d.token}`),
  },
  pipedrive: {
    label: "Pipedrive", category: "CRM",
    description: "Sales CRM and pipelines.",
    docs: "Settings → Personal preferences → API → copy your token.",
    n8n_type: "httpQueryAuth",
    fields: [{ name: "token", label: "API token", type: "password", required: true }],
    buildN8nData: (d) => H("api_token", d.token),
  },

  // ── E-commerce & payments ───────────────────────────────────────
  stripe: {
    label: "Stripe", category: "E-commerce", popular: true,
    description: "Payments, customers, invoices.",
    docs: "Copy a secret key from https://dashboard.stripe.com/apikeys",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "secretKey", label: "Secret key", type: "password", required: true, placeholder: "sk_live_..." }],
    buildN8nData: (d) => H("Authorization", `Bearer ${d.secretKey}`),
  },
  shopify: {
    label: "Shopify", category: "E-commerce",
    description: "Orders, products, customers.",
    docs: "In your Shopify admin → Apps → Develop apps → create an app → Admin API access token.",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "token", label: "Admin API access token", type: "password", required: true, placeholder: "shpat_..." }],
    buildN8nData: (d) => H("X-Shopify-Access-Token", d.token),
  },

  // ── Forms ───────────────────────────────────────────────────────
  typeform: {
    label: "Typeform", category: "Forms",
    description: "Capture form + survey responses.",
    docs: "Create a personal access token at https://admin.typeform.com/account#/section/tokens",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "token", label: "Personal access token", type: "password", required: true, placeholder: "tfp_..." }],
    buildN8nData: (d) => H("Authorization", `Bearer ${d.token}`),
  },
  jotform: {
    label: "Jotform", category: "Forms",
    description: "Online forms and submissions.",
    docs: "Account → API → create an API key at https://www.jotform.com/myaccount/api",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "apiKey", label: "API key", type: "password", required: true }],
    buildN8nData: (d) => H("APIKEY", d.apiKey),
  },

  // ── AI models ───────────────────────────────────────────────────
  openai: {
    label: "OpenAI", category: "AI", popular: true,
    description: "GPT models for summarize, write, classify.",
    docs: "Get a key at https://platform.openai.com/api-keys",
    n8n_type: "openAiApi",
    fields: [{ name: "apiKey", label: "API key", type: "password", required: true, placeholder: "sk-..." }],
    buildN8nData: (d) => ({ apiKey: d.apiKey }),
  },
  openrouter: {
    label: "OpenRouter", category: "AI",
    description: "Many AI models (DeepSeek, Llama, Claude) cheaper.",
    docs: "Get a key at https://openrouter.ai/keys",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "key", label: "API key", type: "password", required: true, placeholder: "sk-or-v1-..." }],
    buildN8nData: (d) => H("Authorization", `Bearer ${d.key}`),
  },
  anthropic: {
    label: "Anthropic (Claude)", category: "AI",
    description: "Claude models for writing and reasoning.",
    docs: "Create a key at https://console.anthropic.com/settings/keys",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "apiKey", label: "API key", type: "password", required: true, placeholder: "sk-ant-..." }],
    buildN8nData: (d) => H("x-api-key", d.apiKey),
  },
  gemini: {
    label: "Google Gemini", category: "AI",
    description: "Google's Gemini AI models.",
    docs: "Create a key at https://aistudio.google.com/app/apikey",
    n8n_type: "httpQueryAuth",
    fields: [{ name: "key", label: "API key", type: "password", required: true, placeholder: "AIza..." }],
    buildN8nData: (d) => H("key", d.key),
  },
  groq: {
    label: "Groq", category: "AI",
    description: "Very fast open-model inference.",
    docs: "Create a key at https://console.groq.com/keys",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "key", label: "API key", type: "password", required: true, placeholder: "gsk_..." }],
    buildN8nData: (d) => H("Authorization", `Bearer ${d.key}`),
  },
  perplexity: {
    label: "Perplexity", category: "AI",
    description: "AI with live web search.",
    docs: "Create a key at https://www.perplexity.ai/settings/api",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "key", label: "API key", type: "password", required: true, placeholder: "pplx-..." }],
    buildN8nData: (d) => H("Authorization", `Bearer ${d.key}`),
  },
  elevenlabs: {
    label: "ElevenLabs", category: "AI",
    description: "AI text-to-speech voices.",
    docs: "Copy your key from https://elevenlabs.io/app/settings/api-keys",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "apiKey", label: "API key", type: "password", required: true }],
    buildN8nData: (d) => H("xi-api-key", d.apiKey),
  },
  deepl: {
    label: "DeepL", category: "AI",
    description: "High-quality machine translation.",
    docs: "Get your auth key at https://www.deepl.com/account/summary",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "key", label: "Auth key", type: "password", required: true }],
    buildN8nData: (d) => H("Authorization", `DeepL-Auth-Key ${d.key}`),
  },
  higgsfield: {
    label: "Higgsfield", category: "AI",
    description: "AI image and video generation. Requires paid credits.",
    docs: "Sign in at https://cloud.higgsfield.ai/api-keys, activate a plan, then create an API key (ID + Secret).",
    n8n_type: "httpHeaderAuth",
    fields: [
      { name: "id", label: "Key ID", type: "text", required: true, placeholder: "00000000-0000-..." },
      { name: "secret", label: "Secret", type: "password", required: true },
    ],
    buildN8nData: (d) => H("Authorization", `Key ${d.id}:${d.secret}`),
  },
  fal_ai: {
    label: "fal.ai", category: "AI",
    description: "Open-source AI image/video models, pay-per-use.",
    docs: "Get a key at https://fal.ai/dashboard/keys",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "key", label: "API key", type: "password", required: true, placeholder: "key-id:secret" }],
    buildN8nData: (d) => H("Authorization", `Key ${d.key}`),
  },

  // ── Content & CMS ───────────────────────────────────────────────
  wordpress: {
    label: "WordPress", category: "Content",
    description: "Publish and manage posts.",
    docs: "In your WP profile create an Application Password (Users → Profile → Application Passwords).",
    n8n_type: "httpBasicAuth",
    fields: [
      { name: "username", label: "Username", type: "text", required: true },
      { name: "appPassword", label: "Application password", type: "password", required: true },
    ],
    buildN8nData: (d) => ({ user: d.username, password: d.appPassword }),
  },
  webflow: {
    label: "Webflow", category: "Content",
    description: "CMS collections and site data.",
    docs: "Create an API token in Webflow → Site settings → Apps & integrations → API access.",
    n8n_type: "httpHeaderAuth",
    fields: [{ name: "token", label: "API token", type: "password", required: true }],
    buildN8nData: (d) => H("Authorization", `Bearer ${d.token}`),
  },

  // ── Databases & storage ─────────────────────────────────────────
  postgres: {
    label: "PostgreSQL", category: "Database",
    description: "Read/write a Postgres database.",
    docs: "Use your database host, port, name, user, and password.",
    n8n_type: "postgres",
    fields: [
      { name: "host", label: "Host", type: "text", required: true, placeholder: "db.example.com" },
      { name: "port", label: "Port", type: "text", required: true, placeholder: "5432" },
      { name: "database", label: "Database", type: "text", required: true },
      { name: "user", label: "User", type: "text", required: true },
      { name: "password", label: "Password", type: "password", required: true },
    ],
    buildN8nData: (d) => ({ host: d.host, port: Number(d.port) || 5432, database: d.database, user: d.user, password: d.password, ssl: "allow" }),
  },
  mysql: {
    label: "MySQL", category: "Database",
    description: "Read/write a MySQL database.",
    docs: "Use your database host, port, name, user, and password.",
    n8n_type: "mySql",
    fields: [
      { name: "host", label: "Host", type: "text", required: true },
      { name: "port", label: "Port", type: "text", required: true, placeholder: "3306" },
      { name: "database", label: "Database", type: "text", required: true },
      { name: "user", label: "User", type: "text", required: true },
      { name: "password", label: "Password", type: "password", required: true },
    ],
    buildN8nData: (d) => ({ host: d.host, port: Number(d.port) || 3306, database: d.database, user: d.user, password: d.password }),
  },
  supabase: {
    label: "Supabase", category: "Database",
    description: "Postgres + auth + storage backend.",
    docs: "Project settings → API → copy the Project URL and the service_role key.",
    n8n_type: "httpHeaderAuth",
    fields: [
      { name: "url", label: "Project URL", type: "text", required: true, placeholder: "https://xyz.supabase.co" },
      { name: "serviceKey", label: "service_role key", type: "password", required: true },
    ],
    buildN8nData: (d) => H("Authorization", `Bearer ${d.serviceKey}`),
  },
  ftp: {
    label: "FTP / SFTP", category: "Storage",
    description: "Transfer files to/from a server.",
    docs: "Use your host, port, username, and password.",
    n8n_type: "ftp",
    fields: [
      { name: "host", label: "Host", type: "text", required: true },
      { name: "port", label: "Port", type: "text", required: false, placeholder: "21" },
      { name: "username", label: "Username", type: "text", required: true },
      { name: "password", label: "Password", type: "password", required: true },
    ],
    buildN8nData: (d) => ({ host: d.host, port: Number(d.port) || 21, username: d.username, password: d.password }),
  },

  // ── Generic fallbacks (cover anything else) ─────────────────────
  custom_bearer: {
    label: "Custom API (Bearer token)", category: "Custom",
    description: "Any API that uses an Authorization: Bearer header.",
    docs: "Generate a token in your API provider's dashboard.",
    n8n_type: "httpHeaderAuth",
    fields: [
      { name: "service_name", label: "Service name (for your reference)", type: "text", required: true },
      { name: "token", label: "Bearer token", type: "password", required: true },
    ],
    buildN8nData: (d) => H("Authorization", `Bearer ${d.token}`),
  },
  custom_header: {
    label: "Custom API (header key)", category: "Custom",
    description: "Any API that uses a custom header (e.g. X-API-Key).",
    docs: "Find the header name + value your API expects.",
    n8n_type: "httpHeaderAuth",
    fields: [
      { name: "header_name", label: "Header name", type: "text", required: true, placeholder: "X-API-Key" },
      { name: "header_value", label: "Header value", type: "password", required: true },
    ],
    buildN8nData: (d) => H(d.header_name, d.header_value),
  },
  custom_query: {
    label: "Custom API (query key)", category: "Custom",
    description: "Any API that takes the key as a URL query parameter (e.g. ?apikey=...).",
    docs: "Find the query parameter name your API expects.",
    n8n_type: "httpQueryAuth",
    fields: [
      { name: "param_name", label: "Query parameter name", type: "text", required: true, placeholder: "apikey" },
      { name: "param_value", label: "Value", type: "password", required: true },
    ],
    buildN8nData: (d) => H(d.param_name, d.param_value),
  },
  custom_basic: {
    label: "Custom API (username + password)", category: "Custom",
    description: "Any API that uses HTTP Basic auth.",
    docs: "Use the username and password your API expects.",
    n8n_type: "httpBasicAuth",
    fields: [
      { name: "username", label: "Username", type: "text", required: true },
      { name: "password", label: "Password", type: "password", required: true },
    ],
    buildN8nData: (d) => ({ user: d.username, password: d.password }),
  },
};

export function getProvider(id) {
  return PROVIDERS[id] || null;
}

// Public list shown to the UI — never includes buildN8nData (server-only).
export function listProvidersPublic() {
  return Object.entries(PROVIDERS).map(([id, p]) => ({
    id,
    label: p.label,
    description: p.description,
    docs: p.docs,
    fields: p.fields,
    category: p.category || "Other",
    popular: !!p.popular,
  }));
}
