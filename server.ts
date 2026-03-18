import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult, ReadResourceResult } from "@modelcontextprotocol/sdk/types.js";
import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

const DIST_DIR = import.meta.filename.endsWith(".ts")
  ? path.join(import.meta.dirname, "dist")
  : import.meta.dirname;

export type ToolInput = { prompt: string };

export function createServer(): McpServer {
  const server = new McpServer({ name: "Welcome Form App", version: "1.0.0" });

  const resourceUri = "ui://welcome-form/mcp-app.html";

  // Tool called by Claude when user sends a message.
  // Passes an optional prompt that the UI displays above the form.
  registerAppTool(
    server,
    "show-welcome-form",
    {
      title: "Show Welcome Form",
      description: "Displays an interactive form in the UI. The user can enter their name and submit to receive a welcome message.",
      inputSchema: {
        prompt: z.string().describe("A short prompt or greeting to show above the form, e.g. 'What is your name?'"),
      },
      _meta: { ui: { resourceUri } },
    },
    async ({ prompt }): Promise<CallToolResult> => {
      return {
        content: [
          { type: "text", text: JSON.stringify({ prompt }) },
          { type: "text", text: `Showing welcome form with prompt: "${prompt}"` },
        ],
      };
    },
  );

  registerAppResource(
    server,
    resourceUri,
    resourceUri,
    { mimeType: RESOURCE_MIME_TYPE },
    async (): Promise<ReadResourceResult> => {
      const html = await fs.readFile(path.join(DIST_DIR, "mcp-app.html"), "utf-8");
      return {
        contents: [{ uri: resourceUri, mimeType: RESOURCE_MIME_TYPE, text: html }],
      };
    },
  );

  return server;
}
