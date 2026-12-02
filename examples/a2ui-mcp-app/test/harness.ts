/* Shared by the tests (`npm test` builds the app first): start the server over stdio the way an MCP host does. */
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

export const EXAMPLE_DIR = fileURLToPath(new URL("..", import.meta.url));

/** An MCP client connected to `tsx src/server.ts` over stdio. */
export async function connectServer(): Promise<Client> {
  const client = new Client({ name: "horizonui-test-host", version: "0.0.0" });
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: ["--import", "tsx", "src/server.ts"],
    cwd: EXAMPLE_DIR,
    stderr: "inherit",
  }));
  return client;
}
