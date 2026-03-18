import { useApp } from "@modelcontextprotocol/ext-apps/react";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { StrictMode, useCallback, useState } from "react";
import { createRoot } from "react-dom/client";
import type { ToolInput } from "../server.js";
import "./global.css";

// ── Helpers ───────────────────────────────────────────────────────────────────

function parseInput(result: CallToolResult): ToolInput | null {
  try {
    const text = result.content?.find((c) => c.type === "text");
    if (!text || text.type !== "text") return null;
    return JSON.parse(text.text) as ToolInput;
  } catch {
    return null;
  }
}

// ── App ───────────────────────────────────────────────────────────────────────

function WelcomeFormApp() {
  const [prompt, setPrompt] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [welcomeName, setWelcomeName] = useState("");

  const { app, error } = useApp({
    appInfo: { name: "Welcome Form App", version: "1.0.0" },
    capabilities: {},
    onAppCreated: (app) => {
      // Fires when Claude calls the tool — extract the prompt and show the form
      app.ontoolresult = async (result) => {
        const data = parseInput(result);
        setPrompt(data?.prompt ?? "What is your name?");
        setInputValue("");
        setSubmitted(false);
      };

      app.onerror = console.error;
    },
  });

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const name = inputValue.trim();
      if (!name || !app) return;

      setWelcomeName(name);
      setSubmitted(true);

      // Tell Claude what the user entered so it stays in context
      app.sendMessage({
        role: "user",
        content: [{ type: "text", text: `My name is ${name}` }],
      }).catch(() => {});
    },
    [app, inputValue],
  );

  if (error) {
    return (
      <div style={styles.error}>
        <strong>Connection error:</strong> {error.message}
      </div>
    );
  }

  // ── Not yet triggered by Claude ──
  if (!prompt) {
    return (
      <div style={styles.center}>
        <p style={styles.hint}>Waiting for Claude to open the form…</p>
      </div>
    );
  }

  // ── Welcome screen after submit ──
  if (submitted) {
    return (
      <div style={styles.center}>
        <div style={styles.welcomeCard}>
          <div style={styles.emoji}>👋</div>
          <h1 style={styles.welcomeText}>Welcome, {welcomeName}!</h1>
          <p style={styles.sub}>Great to have you here.</p>
          <button
            style={styles.resetBtn}
            onClick={() => { setSubmitted(false); setInputValue(""); }}
          >
            Start over
          </button>
        </div>
      </div>
    );
  }

  // ── Form ──
  return (
    <div style={styles.center}>
      <div style={styles.card}>
        <p style={styles.promptText}>{prompt}</p>
        <form onSubmit={handleSubmit} style={styles.form}>
          <input
            autoFocus
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Enter your name…"
            disabled={!app}
            style={styles.input}
          />
          <button
            type="submit"
            disabled={!app || !inputValue.trim()}
            style={{
              ...styles.btn,
              opacity: !app || !inputValue.trim() ? 0.45 : 1,
              cursor: !app || !inputValue.trim() ? "not-allowed" : "pointer",
            }}
          >
            Submit
          </button>
        </form>
      </div>
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  center: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  hint: {
    fontSize: "0.875rem",
    color: "var(--color-text-secondary, #6b7280)",
  },
  card: {
    width: "100%",
    maxWidth: 400,
    padding: 32,
    borderRadius: 16,
    background: "var(--color-background-secondary, #f9fafb)",
    border: "1px solid var(--color-border, #e5e7eb)",
    boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
    display: "flex",
    flexDirection: "column",
    gap: 20,
  },
  promptText: {
    fontSize: "1.15rem",
    fontWeight: 600,
    color: "var(--color-text-primary, #1f2937)",
    textAlign: "center",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  input: {
    padding: "10px 14px",
    borderRadius: 10,
    border: "1.5px solid var(--color-border, #e5e7eb)",
    background: "var(--color-background-primary, #ffffff)",
    color: "var(--color-text-primary, #1f2937)",
    fontSize: "1rem",
    outline: "none",
    transition: "border-color 0.15s",
  },
  btn: {
    padding: "10px 0",
    borderRadius: 10,
    border: "none",
    background: "var(--color-ring-primary, #3b82f6)",
    color: "#ffffff",
    fontSize: "1rem",
    fontWeight: 600,
    transition: "opacity 0.15s",
  },
  welcomeCard: {
    maxWidth: 360,
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 12,
  },
  emoji: {
    fontSize: "3rem",
    lineHeight: 1,
  },
  welcomeText: {
    fontSize: "1.75rem",
    fontWeight: 700,
    color: "var(--color-text-primary, #1f2937)",
  },
  sub: {
    fontSize: "0.95rem",
    color: "var(--color-text-secondary, #6b7280)",
  },
  resetBtn: {
    marginTop: 8,
    padding: "8px 20px",
    borderRadius: 20,
    border: "1.5px solid var(--color-border, #e5e7eb)",
    background: "transparent",
    color: "var(--color-text-primary, #1f2937)",
    fontSize: "0.875rem",
    cursor: "pointer",
  },
  error: {
    padding: 24,
    color: "#dc2626",
  },
};

// ── Mount ─────────────────────────────────────────────────────────────────────

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <WelcomeFormApp />
  </StrictMode>,
);
