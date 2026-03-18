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
    └── mcp.json         # VS Code workspace MCP server config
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

Add the `welcome-form` entry under `mcpServers`:

```json
{
  "mcpServers": {
    "welcome-form": {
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

### Option A — workspace config (this repo)

The `.vscode/mcp.json` file is already included. Open the project folder in VS Code and it will detect the server automatically:

```bash
code /path/to/mcp-apps-demo
```

VS Code prompts you to enable the server — click **Allow**.

`.vscode/mcp.json`:

```json
{
  "servers": {
    "welcome-form": {
      "type": "stdio",
      "command": "node",
      "args": [
        "${workspaceFolder}/dist/main.js",
        "--stdio"
      ]
    }
  }
}
```

### Option B — global user settings

To make the server available across all projects, add it to VS Code's global `settings.json`:

```
~/Library/Application Support/Code/User/settings.json   # macOS
%APPDATA%\Code\User\settings.json                        # Windows
```

```json
{
  "mcp": {
    "servers": {
      "welcome-form": {
        "type": "stdio",
        "command": "node",
        "args": [
          "/ABSOLUTE/PATH/TO/mcp-apps-demo/dist/main.js",
          "--stdio"
        ]
      }
    }
  }
}
```

> No restart needed — VS Code picks up the config automatically.

### Step — trigger the form

Press `⌃⌘I` to open GitHub Copilot Chat, switch to **Agent mode**, then ask:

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

## Calling backend APIs on form submit

After the user submits the form, you can call any backend API from the server-side tool handler. The UI sends the form data via `app.callServerTool()`, the server does the work, and returns the result back to the UI.

```
User submits form
      ↓
app.callServerTool({ name: "submit-name", arguments: { name } })
      ↓
server tool handler   ← runs on Node.js, full backend access
      ↓
call any API / DB / service
      ↓
return result → UI renders response
```

### Example — add an app-only tool in `server.ts`

```ts
registerAppTool(
  server,
  "submit-name",
  {
    description: "Process submitted name and call an API",
    inputSchema: {
      name: z.string(),
    },
    _meta: {
      ui: {
        resourceUri,
        visibility: ["app"],  // hidden from LLM, UI-only
      },
    },
  },
  async ({ name }) => {
    // Call any API, database, or service here
    const response = await fetch(`https://api.example.com/greet?name=${name}`);
    const data = await response.json();

    return {
      content: [{ type: "text", text: JSON.stringify(data) }],
    };
  },
);
```

### Call it from the UI on submit (`src/mcp-app.tsx`)

```ts
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  const result = await app.callServerTool({
    name: "submit-name",
    arguments: { name: inputValue },
  });
  // parse result and update UI
};
```

### What you can do in the tool handler

| Use case | Example |
|----------|---------|
| Call a REST API | `fetch("https://api.example.com/...")` |
| Query a database | `db.query("SELECT ...")` |
| Call Claude API | `anthropic.messages.create(...)` |
| Read / write files | `fs.readFile(...)` |
| Send email | `nodemailer.sendMail(...)` |
| Write to MongoDB | `collection.insertOne(...)` |

> Use `visibility: ["app"]` on tools that are only called by the UI — this keeps them hidden from the LLM and out of its context.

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
