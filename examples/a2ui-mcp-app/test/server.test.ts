/* The server over stdio, as an MCP host sees it: the tools and their MCP Apps metadata, the app resource, and A2UI
 * payloads that a renderer holding the HorizonUI catalog accepts. */
import { deepStrictEqual, equal, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { CatalogConfig, validatePayload } from "@a2ui/agent";
import { basicCatalog } from "@a2ui/web_core/catalogs/basic/v1";
import { Client, type CallToolResult } from "@modelcontextprotocol/client";
import { A2UI_MIME_TYPE, APP_URI, fixtureNames } from "../src/server";
import { connectServer } from "./harness";

const catalogs = [CatalogConfig.fromPath(fileURLToPath(new URL("../../../a2ui/catalog.json", import.meta.url))).catalog, basicCatalog];
let client: Client;

/** The A2UI messages a tool result carries in its embedded resource. */
function a2ui(result: CallToolResult): unknown[] {
  const block = result.content.find((c) => c.type === "resource");
  ok(block && block.type === "resource" && "text" in block.resource, "an embedded resource");
  equal(block.resource.mimeType, A2UI_MIME_TYPE);
  return JSON.parse(block.resource.text as string) as unknown[];
}

before(async () => {
  client = await connectServer();
});
after(() => client.close());

test("tools carry their MCP Apps metadata: the model's tools open the app, the action tool is the app's alone", async () => {
  const { tools } = await client.listTools();
  const byName = Object.fromEntries(tools.map((t) => [t.name, t]));
  deepStrictEqual(Object.keys(byName).sort(), ["horizonui_action", "horizonui_catalog", "horizonui_example", "horizonui_render"]);
  for (const name of ["horizonui_render", "horizonui_example"]) {
    deepStrictEqual(byName[name]._meta?.ui, { resourceUri: APP_URI, visibility: ["model", "app"] }, name);
  }
  deepStrictEqual(byName.horizonui_action._meta?.ui, { resourceUri: APP_URI, visibility: ["app"] });
  equal(byName.horizonui_catalog._meta?.ui, undefined);
});

test("the app resource is one self-contained MCP App HTML file", async () => {
  const { resources } = await client.listResources();
  ok(resources.some((r) => r.uri === APP_URI && r.mimeType === "text/html;profile=mcp-app"));
  const { contents } = await client.readResource({ uri: APP_URI });
  equal(contents[0].mimeType, "text/html;profile=mcp-app");
  const html = "text" in contents[0] ? contents[0].text : "";
  equal(html, readFileSync(fileURLToPath(new URL("../dist/index.html", import.meta.url)), "utf8"));
  ok(html.includes('<script type="module"'));
  ok(!/<script[^>]+src=|<link[^>]+href=/.test(html), "no external scripts or stylesheets");
});

test("every example is a valid HorizonUI surface", async () => {
  for (const name of fixtureNames()) {
    const result = await client.callTool({ name: "horizonui_example", arguments: { name } }) as CallToolResult;
    equal(result.isError, undefined, name);
    validatePayload(catalogs, a2ui(result));
  }
});

test("render draws valid messages and returns invalid ones to the model as an error", async () => {
  const surface = [
    { version: "1.0", createSurface: { surfaceId: "s", catalogId: "https://horizonui.dev/a2ui/v1/catalog.json" } },
    { version: "1.0", updateComponents: { surfaceId: "s", components: [{ id: "root", component: "Stat", label: "Open PRs", value: "12" }] } },
  ];
  const ok1 = await client.callTool({ name: "horizonui_render", arguments: { messages: surface } }) as CallToolResult;
  deepStrictEqual(a2ui(ok1), surface);
  const bad = [surface[0], { version: "1.0", updateComponents: { surfaceId: "s", components: [{ id: "root", component: "NoSuchThing" }] } }];
  const rejected = await client.callTool({ name: "horizonui_render", arguments: { messages: bad } }) as CallToolResult;
  equal(rejected.isError, true);
  ok(rejected.content[0].type === "text" && rejected.content[0].text.startsWith("Not drawn:"));
});

test("the catalog tool lists every component with its guidance", async () => {
  const result = await client.callTool({ name: "horizonui_catalog", arguments: {} }) as CallToolResult;
  const text = result.content[0].type === "text" ? result.content[0].text : "";
  for (const name of catalogs[0].components.keys()) ok(text.includes(`| ${name} | `), name);
  ok(text.includes("Choosing components"));
});

test("the approval decision updates the card", async () => {
  const action = { name: "approval.decided", surfaceId: "approval", sourceComponentId: "prompt", context: { requestId: "req-7f3a", decision: "allow-once", note: "" } };
  const result = await client.callTool({ name: "horizonui_action", arguments: { action } }) as CallToolResult;
  const messages = a2ui(result);
  validatePayload(catalogs, messages);
  ok(JSON.stringify(messages).includes("Running the migration"));
  const other = await client.callTool({ name: "horizonui_action", arguments: { action: { name: "run.rerun", surfaceId: "run", context: {} } } }) as CallToolResult;
  deepStrictEqual(other.content.map((c) => c.type), ["text"]);
});
