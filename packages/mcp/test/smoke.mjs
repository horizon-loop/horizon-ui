/* End-to-end check of the built package (npm run build first): starts dist/cli.js as an MCP client would, over stdio,
 * calls every tool and reads every resource. Renders need Chrome, Edge or Chromium installed.
 * Usage: node test/smoke.mjs [out-dir]   (writes mcp-button.png and mcp-surface.png there; default the OS temp dir) */
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { tsImport } from "tsx/esm/api";
import { checkReports } from "./a2ui-cases.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(process.argv[2] ?? tmpdir());

// A real scenario from the live A2UI demo, streamed the way the demo streams it.
// The repo's tsconfig: it covers site/ (JSX, the @horizonloop/ui path); the package's covers only its own sources.
const ts = { parentURL: import.meta.url, tsconfig: join(HERE, "../../../tsconfig.json") };
const { SCENARIOS } = await tsImport("../../../site/src/a2ui/live/scenarios.ts", ts);
const { scenarioMessages } = await tsImport("../../../site/src/a2ui/live/agent.ts", ts);
const scenario = SCENARIOS[0];
const messages = scenarioMessages(scenario, "smoke");

const client = new Client({ name: "horizonui-smoke", version: "0.0.0" });
await client.connect(new StdioClientTransport({ command: process.execPath, args: [join(HERE, "../dist/cli.js")], stderr: "inherit" }));

const textOf = (r) => r.content.filter((c) => c.type === "text").map((c) => c.text).join("\n");
async function call(name, args) {
  const started = Date.now();
  const result = await client.callTool({ name, arguments: args });
  console.log(`${result.isError ? "✗" : "✓"} ${name}(${JSON.stringify(args).slice(0, 60)}) ${Date.now() - started} ms`);
  return result;
}
function savePng(result, file) {
  const image = result.content.find((c) => c.type === "image");
  assert.ok(image, `no image: ${textOf(result)}`);
  assert.equal(image.mimeType, "image/png");
  const png = Buffer.from(image.data, "base64");
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  const path = join(OUT, file);
  writeFileSync(path, png);
  console.log(`  ${path}: ${png.length} bytes, ${png.readUInt32BE(16)}×${png.readUInt32BE(20)} px (${textOf(result)})`);
}

try {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ["get_component", "get_install", "get_tokens", "render", "search_components", "validate_a2ui"]);

  const search = await call("search_components", { query: "approval" });
  assert.match(textOf(search), /\*\*PermissionPrompt\*\*/);
  const family = await call("search_components", { query: "diff", family: "AI" });
  assert.match(textOf(family), /DiffReview/);

  const toolbar = await call("get_component", { name: "Toolbar" });
  assert.match(textOf(toolbar), /^# Toolbar/);
  assert.match(textOf(toolbar), /## Props\n\n\| Prop \| Type \| Default \| Description \|/);
  const compose = await call("get_component", { name: "toolbar", runtime: "compose" });
  assert.match(textOf(compose), /## Compose \(Kotlin, horizon-native\)/);
  const missing = await call("get_component", { name: "Toolbarr" });
  assert.ok(missing.isError);

  const gpui = await call("get_install", { framework: "gpui" });
  assert.match(textOf(gpui), /Cargo\.toml/);
  assert.match(textOf(gpui), /tag = "v0\.4\.5"/);
  const unknown = await call("get_install", { framework: "flutter" });
  assert.ok(unknown.isError);
  assert.match(textOf(unknown), /`react`/);

  const tokens = await call("get_tokens", {});
  for (const h of ["Colors", "Spacing", "Radius", "Text", "Shadow"]) assert.match(textOf(tokens), new RegExp(`## ${h}`));
  const radius = await call("get_tokens", { category: "radius" });
  assert.match(textOf(radius), /\| card \| 12px \|/);

  const valid = await call("validate_a2ui", { messages });
  assert.match(textOf(valid), /^ok: /, textOf(valid));
  const jsonl = await call("validate_a2ui", { messages: messages.map((m) => JSON.stringify(m)).join("\n") });
  assert.match(textOf(jsonl), /^ok: /, textOf(jsonl));
  const broken = await call("validate_a2ui", {
    messages: [
      { version: "1.0", createSurface: { surfaceId: "s", catalogId: "https://horizonui.dev/a2ui/v1/catalog.json" } },
      { version: "1.0", updateComponents: { surfaceId: "s", components: [{ id: "root", component: "Column", children: ["w"] }, { id: "w", component: "FooWidget" }] } },
    ],
  });
  assert.match(textOf(broken), /component "w" \(FooWidget\)/, textOf(broken));
  console.log(`  ${textOf(broken).split("\n").pop()}`);
  await checkReports(call, textOf);

  savePng(await call("render", { target: "Button", theme: "dark" }), "mcp-button.png");
  savePng(await call("render", { target: messages, theme: "light" }), "mcp-surface.png");
  const notFound = await call("render", { target: "NoSuchThing" });
  assert.ok(notFound.isError);

  const { resources } = await client.listResources();
  assert.ok(resources.some((r) => r.uri === "horizonui://components/permission-prompt"));
  const catalog = await client.readResource({ uri: "horizonui://catalog" });
  assert.ok(JSON.parse(catalog.contents[0].text).components.PermissionPrompt);
  const page = await client.readResource({ uri: "horizonui://components/toolbar" });
  assert.match(page.contents[0].text, /^# Toolbar/);
  const start = await client.readResource({ uri: "horizonui://getting-started" });
  assert.match(start.contents[0].text, /^# HorizonUI: getting started/);
  console.log(`✓ resources: ${resources.length} listed, catalog, component page, getting started`);
} finally {
  await client.close();
}
