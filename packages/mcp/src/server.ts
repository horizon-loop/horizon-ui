#!/usr/bin/env node
/* @horizonloop/mcp: HorizonUI for coding agents over MCP (stdio). Tools read the components, install steps and tokens
 * bundled in dist/data.json, validate A2UI with the real renderer's processor and render components and surfaces to
 * PNG; resources expose the A2UI catalog, every component page and getting started. Run: npx -y @horizonloop/mcp */
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { RUNTIMES, loadData } from "./data";
import { Renderer } from "./render";
import { TOKEN_CATEGORIES, componentUrl, findComponent, getComponent, getInstall, getTokens, render, searchComponents, validateA2ui } from "./tools";

const INSTRUCTIONS = `HorizonUI is a React 19 design system (@horizonloop/ui) for IDEs, agent consoles and dense tools, with native Compose, SwiftUI and GPUI counterparts and an A2UI catalog for generated UI.
Before writing HorizonUI code: search_components to find the component, then get_component for its exact props, defaults and examples (do not guess props). get_install gives the setup steps for a framework; get_tokens the colors, spacing, radius, text and shadow tokens.
For A2UI (generative UI): read the horizonui://catalog resource, then check your messages with validate_a2ui before sending them.
render draws a component's first story, or A2UI messages, to a PNG so you can check how it looks in light and dark.`;

const a2uiInput = z.union([z.string(), z.array(z.unknown()), z.record(z.unknown())]);

function createServer(renderer: Renderer): McpServer {
  const data = loadData();
  const server = new McpServer({ name: "horizonui", version: data.version }, { instructions: INSTRUCTIONS });

  server.registerTool("search_components", {
    title: "Search HorizonUI components",
    description: "Find HorizonUI components by what they do. Ranks by name, summary, prop names and description; returns each match's name, family, one-line summary and the URL of its Markdown doc.",
    inputSchema: {
      query: z.string().describe("What you need, in words: \"approval\", \"diff review\", \"command palette\", \"token usage\"."),
      family: z.string().optional().describe("Only this family, e.g. \"AI\", \"Actions\", \"Overlays\"."),
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, ({ query, family }) => searchComponents(query, family));

  server.registerTool("get_component", {
    title: "Get a HorizonUI component's docs",
    description: "A component's full Markdown page: import, description, props table (types, defaults, the demo rule), keyboard, examples and related components. With runtime, adds its native counterpart and usage in Compose, SwiftUI or GPUI.",
    inputSchema: {
      name: z.string().describe("Component name, e.g. \"Toolbar\" or \"PermissionPrompt\" (the slug \"permission-prompt\" works too)."),
      runtime: z.enum(RUNTIMES).optional().describe("Add this native runtime's counterpart."),
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, ({ name, runtime }) => getComponent(name, runtime));

  server.registerTool("get_install", {
    title: "Get HorizonUI install steps",
    description: `Setup steps for one framework, as Markdown with code: ${data.install.map((i) => `${i.id} (${i.label}, ${i.platform})`).join(", ")}.`,
    inputSchema: { framework: z.string().describe(`Framework id: ${data.install.map((i) => i.id).join(", ")}.`) },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, ({ framework }) => getInstall(framework));

  server.registerTool("get_tokens", {
    title: "Get HorizonUI design tokens",
    description: "HorizonUI's design tokens with their CSS variables and Tailwind utilities, light and dark: colors, spacing, radius, text, shadow, gradient, font, motion.",
    inputSchema: { category: z.enum(TOKEN_CATEGORIES).optional().describe("One category; all of them when omitted.") },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, ({ category }) => getTokens(category));

  server.registerTool("validate_a2ui", {
    title: "Validate A2UI messages",
    description: "Checks A2UI 1.0 messages against the HorizonUI catalog with the @horizonloop/a2ui processor, the one that renders them. Returns ok, or each rejected message with its component id and the error.",
    inputSchema: {
      messages: a2uiInput.describe("A JSON array of messages, one message envelope, or JSONL text (one message per line)."),
      strict: z.boolean().default(true).describe("Strict validation (default): every literal prop is checked, dangling references and orphans are rejected."),
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, ({ messages, strict }) => validateA2ui(messages, strict));

  server.registerTool("render", {
    title: "Render to PNG",
    description: "Renders a HorizonUI component (its first story) or A2UI messages to a PNG image, in a local headless Chrome, Edge or Chromium. Use it to check how a component or a generated surface looks.",
    inputSchema: {
      target: a2uiInput.describe("A component name such as \"Button\", or A2UI messages (JSON array, envelope or JSONL text)."),
      theme: z.enum(["light", "dark"]).default("light"),
      width: z.number().int().min(240).max(2560).optional().describe("Viewport width in CSS pixels. Default: the story's own size, else 960 for components and 720 for A2UI."),
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, ({ target, theme, width }) => render(renderer, target, theme, width));

  server.registerResource("catalog", "horizonui://catalog", {
    title: "HorizonUI A2UI catalog",
    description: "The A2UI 1.0 catalog: every HorizonUI component an agent can generate, with its props schema.",
    mimeType: "application/json",
  }, (uri) => ({ contents: [{ uri: uri.href, mimeType: "application/json", text: data.catalog }] }));

  server.registerResource("getting-started", "horizonui://getting-started", {
    title: "HorizonUI: getting started",
    description: "Install, provider, styling, the AI gradient rule and the demo rule every component follows.",
    mimeType: "text/markdown",
  }, (uri) => ({ contents: [{ uri: uri.href, mimeType: "text/markdown", text: data.gettingStarted }] }));

  server.registerResource("component", new ResourceTemplate("horizonui://components/{slug}", {
    list: () => ({
      resources: data.components.map((c) => ({ uri: `horizonui://components/${c.slug}`, name: c.name, description: c.summary, mimeType: "text/markdown" })),
    }),
    complete: { slug: (prefix) => data.components.map((c) => c.slug).filter((s) => s.startsWith(prefix)) },
  }), {
    title: "HorizonUI component page",
    description: "One component's Markdown page, as get_component returns it.",
    mimeType: "text/markdown",
  }, (uri, { slug }) => {
    const c = typeof slug === "string" ? findComponent(slug) : undefined;
    if (!c) throw new Error(`No HorizonUI component "${String(slug)}".`);
    return { contents: [{ uri: uri.href, mimeType: "text/markdown", text: c.md, _meta: { url: componentUrl(c) } }] };
  });

  return server;
}

const renderer = new Renderer();
const server = createServer(renderer);
// The browser goes with the session. The stdio transport does not watch for the client closing stdin, and the browser
// would keep the process alive, so stdin's end and the stop signals all close it and exit.
const stop = () => void renderer.close().finally(() => process.exit(0));
process.stdin.on("end", stop);
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
await server.connect(new StdioServerTransport());
