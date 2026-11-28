# Flowforge — AI Workflow Builder for n8n

Describe an automation in plain language, in Arabic or English, and an AI agent designs, validates and deploys it as a real workflow on your own self-hosted [n8n](https://n8n.io) instance. No knowledge of n8n required.

> "Every weekday at 9am, get the top 5 Hacker News stories and send them to my Telegram."

The agent finds the right n8n nodes, builds the workflow, validates it, deploys it to n8n, and reports back. You can then run, activate, rename or delete it from the dashboard.

## Features

- **Chat-to-workflow agent.** An LLM agent with tool use plans the automation, asks clarifying questions when needed, and builds the workflow through the n8n API.
- **Grounded in real n8n nodes.** Uses [n8n-mcp](https://github.com/czlonkowski/n8n-mcp) over the Model Context Protocol, so the agent looks up real node schemas and validates every workflow before deploying it.
- **Multiple LLM providers.** OpenAI, Anthropic Claude, or any OpenAI-compatible API (such as OpenRouter), switched with one environment variable.
- **Encrypted credentials vault.** API keys for 44 services (Slack, Telegram, Google Sheets, Notion, GitHub, Salla and more) are stored with AES-256-GCM and never pass through the LLM.
- **Template library.** 23 ready-made automations, including workflows for Salla e-commerce stores, that users can fork in one click.
- **Multi-user and bilingual.** Accounts with per-user isolation, email verification and password reset, plus a full Arabic (RTL) and English interface.
- **Live dashboard.** Run history, usage metrics and real-time notifications over Server-Sent Events.
- **Swappable engine.** Automation engines sit behind an adapter interface (n8n by default, Mastra experimental).

## Architecture

```
┌─────────────┐      ┌───────────────────────┐      ┌─────────────────┐
│  Web app    │─────▶│  Agent server         │─────▶│  n8n (Docker)   │
│  (browser)  │◀─────│  Express + LLM agent  │◀─────│  + Postgres     │
└─────────────┘ SSE  └──────────┬────────────┘ API  └─────────────────┘
                                │ MCP (stdio)
                                ▼
                       ┌─────────────────┐
                       │    n8n-mcp      │  node catalog, schemas,
                       │                 │  workflow validation
                       └─────────────────┘
```

1. The user describes an automation in the chat.
2. The agent loop (`server/agent.js`) calls the LLM with the system prompt and tools.
3. The LLM searches n8n nodes and validates the workflow through n8n-mcp.
4. The workflow is deployed to n8n, recorded per user, and shown in the dashboard.
5. Credentials are injected server-side from the encrypted vault.

## Tech Stack

- **AI:** LLM agents with tool use, Model Context Protocol (MCP), OpenAI and Anthropic SDKs
- **Backend:** Node.js, Express, SQLite (better-sqlite3), JWT auth, bcrypt
- **Automation:** n8n, n8n-mcp
- **Infrastructure:** Docker Compose, Postgres, Caddy (automatic HTTPS)
- **Frontend:** HTML, CSS, JavaScript, PWA (Arabic RTL and English)

## Getting Started

Requirements: Docker, Node.js 20 or later, and an OpenAI or Anthropic API key.

**1. Start n8n**

```bash
git clone https://github.com/mesharix/flowforge.git
cd flowforge
cp .env.example .env
docker compose up -d n8n postgres
```

Open http://localhost:5678, create the n8n owner account, then go to **Settings → n8n API** and create an API key.

**2. Configure and run the app**

Fill in `.env`: your `OPENAI_API_KEY` (or set `LLM_PROVIDER=anthropic` with `ANTHROPIC_API_KEY`), the `N8N_API_KEY`, and a random `APP_SECRET` (`openssl rand -hex 32`).

```bash
npm install
npm start
```

Open http://localhost:3000, create an account, and describe your first automation.

To run everything in Docker instead, use `docker compose up -d`. For a public server with HTTPS, set `DOMAIN` in `.env` and enable the `caddy` service in `docker-compose.yml`.

## Project Structure

```
├── docker-compose.yml        # n8n + Postgres + app (+ optional Caddy)
├── server/
│   ├── index.js              # Express API, auth, automations, SSE
│   ├── agent.js              # Agent loop
│   ├── prompt.js             # Agent system prompt
│   ├── tools.js              # Tools exposed to the LLM
│   ├── mcp.js                # n8n-mcp client (MCP over stdio)
│   ├── providers/            # OpenAI and Anthropic adapters
│   ├── engine/               # Automation engine adapters (n8n, Mastra)
│   ├── vault.js              # AES-256-GCM credentials vault
│   ├── catalog.js            # Supported services and credential fields
│   ├── templates.js          # Ready-made automation templates
│   └── db.js                 # SQLite schema and queries
└── web/                      # Studio, dashboard, templates, settings
```

## Security

- Credentials are encrypted at rest and never sent to the LLM.
- Passwords are hashed with bcrypt; sessions are signed JWTs in HTTP-only cookies.
- Every automation is scoped to its owner, and chat endpoints are rate-limited per user.

## Author

**Meshari Albaqami** · AI Automation Engineer · [msh.sa](https://msh.sa)

## License

MIT
