/* Checks the bridge's WebMCP tools in a real browser: Chromium with the WebMCP testing flag, the playground's bench screen
 * with `?agent=noguards&webmcp`. Lists the tools through document.modelContext.getTools(), runs act through
 * executeTool(), and checks that the cleanup registerTools returns removes them.
 *
 *   node scripts/agent-bench/webmcp-check.mjs        (CHROMIUM=<path> for a browser of your own) */
import { spawn } from "node:child_process";
import path from "node:path";
import { chromium } from "playwright";

const root = path.join(import.meta.dirname, "..", "..");
const port = 5470;
const vite = spawn("npx", ["vite", "--config", "playground/vite.config.ts", "--port", String(port), "--strictPort"], { cwd: root, stdio: "ignore" });
const fail = (message) => { console.error(`webmcp-check: ${message}`); vite.kill(); process.exit(1); };
for (let i = 0; i < 120; i++) {
  if (await fetch(`http://localhost:${port}`).then(() => true, () => false)) break;
  await new Promise((r) => setTimeout(r, 500));
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ["--enable-features=WebMCPTesting"] });
const page = await browser.newPage();
await page.goto(`http://localhost:${port}/?section=screens-agent-bench&agent=noguards&webmcp`);
await page.waitForSelector('[data-ready="true"]');
const names = await page.evaluate(async () => {
  await new Promise((r) => setTimeout(r, 100));
  const tools = await document.modelContext?.getTools?.();
  return tools ? tools.map((t) => t.name) : null;
});
if (!names) fail("this browser has no document.modelContext.getTools (WebMCP off?)");
if (names.join() !== "act,query,snapshot") fail(`tools are ${names.join(", ")}, expected act, query, snapshot`);
const result = await page.evaluate(async () => {
  const act = (await document.modelContext.getTools()).find((t) => t.name === "act");
  const out = await document.modelContext.executeTool(act, JSON.stringify({ steps: [{ ref: "Project name", action: "setValue", args: ["Atlas"] }] }));
  return typeof out === "string" ? JSON.parse(out) : out;
});
const value = await page.inputValue('input[id]');
if (value !== "Atlas") fail(`act through executeTool didn't set the field: ${JSON.stringify(result).slice(0, 300)}`);
const after = await page.evaluate(async () => {
  window.__horizonUnregister();
  await new Promise((r) => setTimeout(r, 100));
  return (await document.modelContext.getTools()).map((t) => t.name);
});
if (after.length) fail(`tools still registered after the cleanup: ${after.join(", ")}`);
console.log("webmcp-check: act, query and snapshot registered; act ran through executeTool; the cleanup removed them.");
await browser.close();
vite.kill();
process.exit(0);
