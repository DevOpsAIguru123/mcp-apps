# MCP Apps Demo — Welcome Form

A sample MCP App that demonstrates interactive UI inside MCP-enabled hosts (Claude Desktop, VS Code, Claude.ai).

When triggered from chat, the app renders a form with a text input and submit button. On submit it displays a personalised welcome message.

---

## How it works

```
User types in chat → Claude calls show-welcome-form tool
                   → Host renders the HTML UI in an iframe
                   → User fills in the form and clicks Submit
                   → "Welcome, [name]! 👋" appears
                   → Claude receives "My name is [name]" as context
```

---

## Project structure

```
mcp-apps-demo/
├── main.ts              # Entry point — HTTP (port 3001) + stdio transports
├── server.ts            # MCP server: tool + resource registration
├── mcp-app.html         # Vite HTML entry (bundled → dist/mcp-app.html)
├── src/
│   ├── global.css       # Host-aware CSS variables (light/dark)
│   └── mcp-app.tsx      # React UI — form, submit, welcome screen
├── vite.config.ts       # vite-plugin-singlefile → single self-contained HTML
├── tsconfig.json        # Client (React) TypeScript config
├── tsconfig.server.json # Server TypeScript config
└── .vscode/
    └── mcp.json         # VS Code MCP server config
```

---

## Prerequisites

- Node.js 18+
- npm 9+

---

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Build

```bash
npm run build
```

This compiles the React UI into `dist/mcp-app.html` (single inlined file) and the server into `dist/main.js`.

### 3. Run the server

```bash
# HTTP mode (port 3001) — for browser testing
npm run serve

# stdio mode — for Claude Desktop / VS Code
node dist/main.js --stdio
```

---

## Connect to Claude Desktop

### Step 1 — build the server

```bash
npm run build
```

### Step 2 — edit Claude Desktop config

Open (or create) the file:

```
~/Library/Application Support/Claude/claude_desktop_config.json   # macOS
%APPDATA%\Claude\claude_desktop_config.json                        # Windows
```

Add the `color-palette` entry under `mcpServers`:

```json
{
  "mcpServers": {
    "color-palette": {
      "command": "node",
      "args": [
        "/ABSOLUTE/PATH/TO/mcp-apps-demo/dist/main.js",
        "--stdio"
      ]
    }
  }
}
```

> Replace `/ABSOLUTE/PATH/TO/` with the actual path on your machine.

### Step 3 — restart Claude Desktop

Fully quit Claude Desktop (**Cmd+Q** on macOS, not just close the window) and reopen it.

### Step 4 — trigger the form

Type in the Claude Desktop chat:

> "Show me the welcome form"
> or
> "Ask me my name"

Claude calls the `show-welcome-form` tool and the UI renders inline in the conversation.

---

## Connect to VS Code

MCP Apps UI rendering is supported in **VS Code stable** (v1.97+) and VS Code Insiders.

### Step 1 — open the project folder

```bash
code-insiders /path/to/mcp-apps-demo
```

### Step 2 — allow the MCP server

VS Code detects `.vscode/mcp.json` automatically and prompts you to enable the server. Click **Allow**.

### Step 3 — open GitHub Copilot Chat

Press `⌃⌘I` and switch the dropdown to **Agent mode**.

### Step 4 — trigger the form

> "Show me the welcome form"

---

## Connect to Claude.ai (web)

Claude.ai cannot reach `localhost` directly. Use `cloudflared` to create a public tunnel:

### Step 1 — run the server

```bash
npm run serve
# → http://localhost:3001/mcp
```

### Step 2 — create a tunnel

```bash
npx cloudflared tunnel --url http://localhost:3001
# → https://random-name.trycloudflare.com
```

### Step 3 — add as a remote MCP server

In Claude.ai → **Settings** → **Integrations** → **Add custom integration**:

```
https://random-name.trycloudflare.com/mcp
```

> The tunnel URL changes every restart — for permanent use, deploy the server to a hosted environment.

---

## Test locally with basic-host

The `basic-host` reference implementation lets you test the UI without any AI host.

```bash
# Terminal 1 — run the MCP server
npm run serve

# Terminal 2 — run basic-host
git clone --depth 1 https://github.com/modelcontextprotocol/ext-apps.git /tmp/mcp-ext-apps
cd /tmp/mcp-ext-apps/examples/basic-host
npm install
SERVERS='["http://localhost:3001/mcp"]' npm start
```

Open **http://localhost:8080** in your browser, select `show-welcome-form`, and click **Call Tool**.

---

## Available npm scripts

| Script | Description |
|--------|-------------|
| `npm run build` | Build UI + server (production) |
| `npm run dev` | Watch mode — rebuilds on file changes |
| `npm run serve` | Run server in HTTP mode (port 3001) |
| `npm run start` | Build then serve |

---

## Supported hosts

| Host | Transport | UI rendering |
|------|-----------|-------------|
| Claude Desktop | stdio | ✅ |
| Claude.ai (web) | HTTP (remote) | ✅ |
| VS Code (v1.97+) | stdio | ✅ |
| Goose (Block) | stdio / HTTP | ✅ |
| Claude Code CLI | stdio | text only |
| basic-host (dev) | HTTP | ✅ |
