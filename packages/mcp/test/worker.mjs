/* The hosted server end to end, locally: starts dist-worker/worker.js (npm run build:worker first) in `wrangler dev`
 * (workerd, no Cloudflare account), connects the SDK's Streamable HTTP client, calls every tool and reads every
 * resource, then checks what only the Worker does: render absent, 413 past 256 KB, the anonymous limit's 401.
 * Prints the time per tool call as an upper bound on its CPU time (loopback HTTP included), which decides whether the
 * Free plan's 10 ms is enough.
 * Usage: node test/worker.mjs */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { tsImport } from "tsx/esm/api";
import { checkReports } from "./a2ui-cases.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = join(HERE, "..");
assert.ok(existsSync(join(PKG, "dist-worker/worker.js")), "dist-worker/worker.js is missing: npm run build:worker first.");

const ts = { parentURL: import.meta.url, tsconfig: join(HERE, "../../../tsconfig.json") };
const { SCENARIOS } = await tsImport("../../../site/src/a2ui/live/scenarios.ts", ts);
const { scenarioMessages } = await tsImport("../../../site/src/a2ui/live/agent.ts", ts);
const messages = scenarioMessages(SCENARIOS[0], "worker");

const port = await new Promise((resolve) => {
  const s = createServer().listen(0, () => {
    const { port } = s.address();
    s.close(() => resolve(port));
  });
});
const state = mkdtempSync(join(tmpdir(), "hz-worker-"));
// Placeholder sign-in secrets: nothing here talks to GitHub. --local-upstream keeps request URLs on this address
// (wrangler dev would otherwise rewrite them to the route's host, mcp.horizonui.dev, over http).
const wrangler = spawn("npx", [
  "wrangler", "dev", "--port", String(port), "--ip", "127.0.0.1", "--local-upstream", `127.0.0.1:${port}`, "--persist-to", state,
  "--var", "GITHUB_CLIENT_ID:local", "--var", "GITHUB_CLIENT_SECRET:local", "--var", "COOKIE_ENCRYPTION_KEY:local-test-key-0123456789abcdef0123",
], { cwd: PKG, env: { ...process.env, WRANGLER_SEND_METRICS: "false", CI: "1" }, stdio: ["ignore", "pipe", "pipe"], detached: true });
let log = "";
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error(`wrangler dev did not start in 60 s:\n${log}`)), 60_000);
  const onData = (chunk) => {
    log += chunk;
    if (/Ready on/.test(log)) {
      clearTimeout(timer);
      resolve();
    }
  };
  wrangler.stdout.on("data", onData);
  wrangler.stderr.on("data", onData);
  wrangler.on("exit", (code) => reject(new Error(`wrangler dev exited (${code}):\n${log}`)));
});
const BASE = `http://127.0.0.1:${port}`;
console.log(`wrangler dev on ${BASE}`);

/* Under wrangler dev the client picks its own CF-Connecting-IP (Cloudflare sets it in production): the tool calls each
 * come from a fresh address so the anonymous limit is checked on its own below. */
let address = 0;
const freshIp = (url, init) => {
  const headers = new Headers(init?.headers);
  headers.set("cf-connecting-ip", `10.1.${(++address >> 8) & 255}.${address & 255}`);
  return fetch(url, { ...init, headers });
};

const client = new Client({ name: "horizonui-worker-test", version: "0.0.0" });
const textOf = (r) => r.content.filter((c) => c.type === "text").map((c) => c.text).join("\n");
const timings = new Map();
async function call(name, args) {
  const started = performance.now();
  const result = await client.callTool({ name, arguments: args });
  const ms = performance.now() - started;
  timings.set(name, [...(timings.get(name) ?? []), ms]);
  console.log(`${result.isError ? "✗" : "✓"} ${name}(${JSON.stringify(args).slice(0, 60)}) ${ms.toFixed(1)} ms`);
  return result;
}
const post = (body, ip, init) => fetch(`${BASE}/mcp`, {
  method: "POST",
  headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "cf-connecting-ip": ip },
  body,
  ...init,
});

try {
  await client.connect(new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), { fetch: freshIp }));
  const version = client.getServerVersion();
  assert.equal(version?.name, "horizonui");
  console.log(`✓ initialize: ${version.name} ${version.version}`);
  assert.match(client.getInstructions() ?? "", /npx -y @horizonloop\/mcp/);

  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ["get_component", "get_install", "get_tokens", "search_components", "validate_a2ui"]);
  console.log("✓ tools: five, render absent");

  assert.match(textOf(await call("search_components", { query: "approval" })), /\*\*PermissionPrompt\*\*/);
  assert.match(textOf(await call("search_components", { query: "diff", family: "AI" })), /DiffReview/);
  assert.match(textOf(await call("get_component", { name: "Toolbar" })), /## Props\n\n\| Prop \| Type \| Default \| Description \|/);
  assert.match(textOf(await call("get_component", { name: "toolbar", runtime: "compose" })), /## Compose \(Kotlin, horizon-native\)/);
  assert.ok((await call("get_component", { name: "Toolbarr" })).isError);
  const gpui = textOf(await call("get_install", { framework: "gpui" }));
  assert.match(gpui, /Cargo\.toml/);
  assert.match(gpui, /tag = "v0\.4\.4"/);
  assert.ok((await call("get_install", { framework: "flutter" })).isError);
  const tokens = textOf(await call("get_tokens", {}));
  for (const h of ["Colors", "Spacing", "Radius", "Text", "Shadow"]) assert.match(tokens, new RegExp(`## ${h}`));
  assert.match(textOf(await call("get_tokens", { category: "radius" })), /\| card \| 12px \|/);
  assert.match(textOf(await call("validate_a2ui", { messages })), /^ok: /);
  assert.match(textOf(await call("validate_a2ui", { messages: messages.map((m) => JSON.stringify(m)).join("\n") })), /^ok: /);
  const broken = await call("validate_a2ui", {
    messages: [
      { version: "1.0", createSurface: { surfaceId: "s", catalogId: "https://horizonui.dev/a2ui/v1/catalog.json" } },
      { version: "1.0", updateComponents: { surfaceId: "s", components: [{ id: "root", component: "Column", children: ["w"] }, { id: "w", component: "FooWidget" }] } },
    ],
  });
  assert.match(textOf(broken), /component "w" \(FooWidget\)/);
  await checkReports(call, textOf);
  const render = await client.callTool({ name: "render", arguments: { target: "Button" } }).catch((e) => ({ isError: true, content: [{ type: "text", text: String(e) }] }));
  assert.ok(render.isError, "render answered on the hosted server");
  console.log("✓ render: unknown tool");

  const { resources } = await client.listResources();
  assert.ok(resources.some((r) => r.uri === "horizonui://components/permission-prompt"));
  assert.ok(JSON.parse((await client.readResource({ uri: "horizonui://catalog" })).contents[0].text).components.PermissionPrompt);
  assert.match((await client.readResource({ uri: "horizonui://components/toolbar" })).contents[0].text, /^# Toolbar/);
  assert.match((await client.readResource({ uri: "horizonui://getting-started" })).contents[0].text, /^# HorizonUI: getting started/);
  console.log(`✓ resources: ${resources.length} listed, catalog, component page, getting started`);

  // Warm timings: two rounds to warm up, then five measured calls of each tool's typical call.
  const typical = {
    search_components: { query: "command palette" },
    get_component: { name: "DiffReview" },
    get_install: { framework: "react" },
    get_tokens: {},
    validate_a2ui: { messages },
  };
  for (let i = 0; i < 2; i++) for (const [name, args] of Object.entries(typical)) await client.callTool({ name, arguments: args });
  for (const [name, args] of Object.entries(typical)) {
    for (let i = 0; i < 5; i++) {
      const started = performance.now();
      await client.callTool({ name, arguments: args });
      timings.set(name, [...timings.get(name), performance.now() - started]);
    }
  }

  // 300 KB: refused by its Content-Length, and again when streamed without one.
  const big = JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "validate_a2ui", arguments: { messages: "x".repeat(300 * 1024) } } });
  assert.equal((await post(big, "10.2.0.1")).status, 413);
  const stream = new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(big)); c.close(); } });
  assert.equal((await post(stream, "10.2.0.1", { duplex: "half" })).status, 413);
  console.log("✓ 413 on 300 KB (declared and streamed)");

  // Signed out: 20 tool calls a minute from one address; the 21st is told to sign in.
  const toolCall = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_tokens", arguments: { category: "radius" } } });
  for (let i = 1; i <= 20; i++) {
    const res = await post(toolCall, "10.3.0.1");
    if (res.status !== 200) assert.fail(`anonymous call ${i}: ${res.status} ${(await res.text()).slice(0, 500)}`);
  }
  const refused = await post(toolCall, "10.3.0.1");
  assert.equal(refused.status, 401);
  const challenge = refused.headers.get("www-authenticate") ?? "";
  const metadataUrl = /resource_metadata="([^"]+)"/.exec(challenge)?.[1];
  assert.ok(metadataUrl, `no resource_metadata in ${challenge}`);
  const metadata = await (await fetch(metadataUrl)).json();
  assert.equal(metadata.resource, `${BASE}/mcp`);
  const issuer = await (await fetch(`${metadata.authorization_servers[0]}/.well-known/oauth-authorization-server`)).json();
  assert.ok(issuer.authorization_endpoint && issuer.registration_endpoint);
  assert.equal((await post(toolCall, "10.3.0.2")).status, 200);
  console.log("✓ anonymous limit: calls 1-20 answered, the 21st gets 401 naming the OAuth metadata; another address goes on");

  const health = await (await fetch(`${BASE}/`)).json();
  assert.deepEqual(health.tools, ["search_components", "get_component", "get_install", "get_tokens", "validate_a2ui"]);

  // The consent page: HorizonUI markup, the app's own name escaped, the form posting the handle, the stylesheet served.
  const registered = await (await fetch(`${BASE}/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ client_name: "Evil <img src=x onerror=alert(1)>", redirect_uris: ["http://127.0.0.1:33418/callback"], token_endpoint_auth_method: "none", grant_types: ["authorization_code"], response_types: ["code"] }),
  })).json();
  const pkce = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("v".repeat(50)))).toString("base64url");
  const consent = await fetch(`${BASE}/authorize?${new URLSearchParams({ response_type: "code", client_id: registered.client_id, redirect_uri: "http://127.0.0.1:33418/callback", state: "s", code_challenge: pkce, code_challenge_method: "S256", resource: `${BASE}/mcp` })}`);
  assert.equal(consent.status, 200);
  const page = await consent.text();
  assert.match(page, /data-hz-theme="dark"/);
  assert.match(page, /Evil &lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(page, /<img src=x/);
  assert.match(page, /name="handle" value="[^"]+"/);
  assert.match(page, /<button type="submit"[^>]*value="approve" name="decision"/);
  const stylesheet = /<link rel="stylesheet" href="([^"]+)"/.exec(page)?.[1];
  const styles = await fetch(`${BASE}${stylesheet}`);
  assert.equal(styles.headers.get("content-type"), "text/css; charset=utf-8");
  assert.match(await styles.text(), /\.hz-root/);
  console.log(`✓ consent page: HorizonUI, app name escaped, stylesheet at ${stylesheet}`);

  console.log("\nTime per call, upper bound on CPU (loopback HTTP and JSON included):");
  console.log("| Tool | First | Median warm | Max warm |\n| --- | --- | --- | --- |");
  for (const [name, all] of timings) {
    const warm = all.slice(-5).sort((a, b) => a - b);
    console.log(`| ${name} | ${all[0].toFixed(1)} ms | ${warm[2].toFixed(1)} ms | ${warm[4].toFixed(1)} ms |`);
  }
} finally {
  await client.close().catch(() => undefined);
  // npx, wrangler and workerd share the group started above; on Linux a signal to npx alone leaves them running.
  // Signalling a group that has already exited throws ESRCH, which is fine here.
  const killGroup = (signal) => {
    try {
      process.kill(-wrangler.pid, signal);
    } catch {}
  };
  const exited = wrangler.exitCode !== null || wrangler.signalCode !== null
    ? Promise.resolve()
    : new Promise((resolve) => wrangler.once("exit", resolve));
  killGroup("SIGTERM");
  const killer = setTimeout(() => killGroup("SIGKILL"), 5_000);
  await exited;
  clearTimeout(killer);
  rmSync(state, { recursive: true, force: true });
}
