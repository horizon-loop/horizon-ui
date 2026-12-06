#!/usr/bin/env node
/* @horizonloop/mcp: HorizonUI for coding agents over MCP (stdio). Tools read the components, install steps and tokens
 * bundled in dist/data.json, validate A2UI with the real renderer's processor and render components and surfaces to
 * PNG; resources expose the A2UI catalog, every component page and getting started. Run: npx -y @horizonloop/mcp
 * The tools and resources are create-server.ts's; this file adds the stdio transport and the local browser. */
import { readFileSync } from "node:fs";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./create-server";
import { Renderer } from "./render";

const renderer = new Renderer();
// Our own build output, next to the bundle: its shape is McpData.
const server = createServer(JSON.parse(readFileSync(new URL("./data.json", import.meta.url), "utf8")), renderer);
// The browser goes with the session. The stdio transport does not watch for the client closing stdin, and the browser
// would keep the process alive, so stdin's end and the stop signals all close it and exit.
const stop = () => void renderer.close().finally(() => process.exit(0));
process.stdin.on("end", stop);
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
await server.connect(new StdioServerTransport());
