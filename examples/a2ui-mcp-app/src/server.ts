/* An MCP server whose answers are HorizonUI surfaces. Its tools return A2UI 1.0 messages (an `application/a2ui+json`
 * embedded resource); the host draws them in the MCP App at ui://horizonui/surface.html, which bundles the
 * @horizonloop/a2ui renderer, and the app sends the user's actions back through the app-only `horizonui_action` tool.
 *
 *   horizonui_catalog   (model)  the catalog's guidance and components, to write a surface
 *   horizonui_render    (model)  draws the A2UI messages the model wrote, after checking them against the catalog
 *   horizonui_example   (model)  draws one of the shared fixtures (a2ui/fixtures)
 *   horizonui_action    (app)    a user action on a surface; answers with the messages that update it */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CatalogConfig, validatePayload, type AgentToRendererMessage, type CatalogApi } from "@a2ui/agent";
import { basicCatalog } from "@a2ui/web_core/catalogs/basic/v1";
import { RESOURCE_MIME_TYPE, registerAppResource, registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import { McpServer, type CallToolResult } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";

export const APP_URI = "ui://horizonui/surface.html";
export const A2UI_MIME_TYPE = "application/a2ui+json";
export const HORIZON_CATALOG_ID = "https://horizonui.dev/a2ui/v1/catalog.json";

const repo = (path: string) => fileURLToPath(new URL(`../../../${path}`, import.meta.url));
const CATALOG_PATH = repo("a2ui/catalog.json");
const FIXTURES_DIR = repo("a2ui/fixtures/");
export const APP_BUNDLE = fileURLToPath(new URL("../dist/index.html", import.meta.url));

const instructions = (JSON.parse(readFileSync(CATALOG_PATH, "utf8")) as { instructions: string }).instructions;
/** Every component with when to use it, its props and its item actions: the agent skill's reference, generated from the catalog. */
const COMPONENTS_REFERENCE = repo("skills/horizonui-a2ui/references/components.md");
/** What the renderer in the app draws: the HorizonUI catalog, and the A2UI basic catalog under its own id. */
const catalogs: CatalogApi[] = [CatalogConfig.fromPath(CATALOG_PATH).catalog, basicCatalog];

export const fixtureNames = (): string[] =>
  readdirSync(FIXTURES_DIR).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();
const readFixture = (name: string) => JSON.parse(readFileSync(`${FIXTURES_DIR}${name}.json`, "utf8")) as AgentToRendererMessage[];

/** A tool result that draws `messages`: a line for the model, and the messages as an A2UI embedded resource. */
function surfaceResult(text: string, messages: AgentToRendererMessage[], uri = "a2ui://horizonui/surface"): CallToolResult {
  return {
    content: [
      { type: "text", text },
      { type: "resource", resource: { uri, mimeType: A2UI_MIME_TYPE, text: JSON.stringify(messages) } },
    ],
  };
}

/** The catalog for the model, in a page: how to write a surface, the catalog's guidance, then every component. */
function catalogGuide(): string {
  return [
    `HorizonUI A2UI catalog (${HORIZON_CATALOG_ID}). Write A2UI 1.0 messages for horizonui_render: createSurface with this catalogId,`,
    "updateComponents with a flat list of components (one has id \"root\"), and updateDataModel for bound values.",
    "",
    instructions,
    "",
    readFileSync(COMPONENTS_REFERENCE, "utf8"),
  ].join("\n");
}

/** The agent's side of a user action. The approval card's decision updates the card; other actions are acknowledged
 * for the model to act on. */
function answerAction(action: { name: string; surfaceId: string; context?: Record<string, unknown> }): CallToolResult {
  const context = action.context ?? {};
  // The approval example's card: its status line follows the decision.
  if (action.name === "approval.decided" && action.surfaceId === "approval") {
    const allowed = typeof context.decision === "string" && context.decision.startsWith("allow");
    const detail = allowed ? "Running the migration" : "Stopped: the migration was denied";
    const update: AgentToRendererMessage[] = [
      {
        version: "1.0",
        updateComponents: {
          surfaceId: action.surfaceId,
          components: [{
            id: "status", component: "AgentStatus", state: allowed ? "acting" : "idle", name: "Apollo", model: "apollo-deep",
            detail: { "@path": "/run/detail" }, elapsedMs: { "@path": "/run/elapsedMs" },
          }],
        },
      },
      { version: "1.0", updateDataModel: { surfaceId: action.surfaceId, path: "/run/detail", value: detail } },
    ];
    validatePayload(catalogs, update);
    return surfaceResult(`The user decided: ${String(context.decision)}. ${detail}.`, update, `a2ui://horizonui/${action.surfaceId}/update`);
  }
  return { content: [{ type: "text", text: `The user sent ${action.name} on ${action.surfaceId} with ${JSON.stringify(context)}.` }] };
}

export function createServer(): McpServer {
  const server = new McpServer({ name: "horizonui-a2ui", version: "0.1.0" });

  registerAppResource(server, "HorizonUI surface", APP_URI, {
    description: "Draws HorizonUI A2UI surfaces with @horizonloop/a2ui, light or dark as the host is.",
  }, async () => {
    if (!existsSync(APP_BUNDLE)) throw new Error("The app is not built: run `npm run build` in examples/a2ui-mcp-app.");
    return { contents: [{ uri: APP_URI, mimeType: RESOURCE_MIME_TYPE, text: readFileSync(APP_BUNDLE, "utf8") }] };
  });

  server.registerTool("horizonui_catalog", {
    title: "HorizonUI catalog",
    description: "The HorizonUI A2UI catalog: when to use each component and its props. Read it before writing a surface for horizonui_render.",
    annotations: { readOnlyHint: true },
  }, async () => ({ content: [{ type: "text", text: catalogGuide() }] }));

  registerAppTool(server, "horizonui_render", {
    title: "Show a HorizonUI surface",
    description: [
      "Shows the user an interactive HorizonUI surface: an approval, a run summary, a form, a diff, a table.",
      `Pass A2UI 1.0 messages: createSurface (catalogId ${HORIZON_CATALOG_ID}), updateComponents (one component has id "root"),`,
      "updateDataModel. Call horizonui_catalog first for the components. Invalid messages come back as an error to fix.",
    ].join(" "),
    inputSchema: z.object({
      messages: z.array(z.record(z.string(), z.unknown())).min(1).describe("A2UI 1.0 messages, in order."),
    }),
    _meta: { ui: { resourceUri: APP_URI, visibility: ["model", "app"] } },
  }, async ({ messages }) => {
    try {
      validatePayload(catalogs, messages);
    } catch (error) {
      return { isError: true, content: [{ type: "text", text: `Not drawn: ${error instanceof Error ? error.message : String(error)}` }] };
    }
    return surfaceResult("Shown to the user. Their actions come back to this server.", messages as AgentToRendererMessage[]);
  });

  const names = fixtureNames();
  registerAppTool(server, "horizonui_example", {
    title: "Show a HorizonUI example",
    description: `Shows one of the HorizonUI example surfaces: ${names.join(", ")}.`,
    inputSchema: z.object({ name: z.enum(names as [string, ...string[]]).describe("The example to show.") }),
    _meta: { ui: { resourceUri: APP_URI, visibility: ["model", "app"] } },
  }, async ({ name }) => {
    const messages = readFixture(name);
    validatePayload(catalogs, messages);
    return surfaceResult(`Shown the ${name} example.`, messages, `a2ui://horizonui/examples/${name}`);
  });

  registerAppTool(server, "horizonui_action", {
    title: "HorizonUI action",
    description: "A user action on a HorizonUI surface (A2UI 1.0 action). Called by the app, not the model.",
    inputSchema: z.object({
      action: z.object({
        name: z.string(),
        surfaceId: z.string(),
        sourceComponentId: z.string().optional(),
        context: z.record(z.string(), z.unknown()).optional(),
        metadata: z.record(z.string(), z.unknown()).optional(),
      }).passthrough(),
    }),
    _meta: { ui: { resourceUri: APP_URI, visibility: ["app"] } },
  }, async ({ action }) => answerAction(action));

  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await createServer().connect(new StdioServerTransport());
}
