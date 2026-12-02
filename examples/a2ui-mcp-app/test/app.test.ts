/* The MCP App in Chromium, inside a sandboxed iframe under a minimal MCP Apps host (test/host.ts): each example's tool
 * result is drawn by @horizonloop/a2ui in light and dark with no console errors, and a decision on the approval card
 * travels app → host → server (`horizonui_action`) and back into the surface. Screenshots go to screenshots/a2ui-mcp-app/. */
import { deepStrictEqual, ok } from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium, type Browser, type Frame, type Page } from "playwright";
import type { CallToolResult, Client } from "@modelcontextprotocol/client";
import { APP_URI, fixtureNames } from "../src/server";
import { EXAMPLE_DIR, connectServer } from "./harness";

const SHOTS = fileURLToPath(new URL("../../../screenshots/a2ui-mcp-app/", import.meta.url));
let client: Client;
let browser: Browser;
let hostScript = "";
let appHtml = "";

before(async () => {
  client = await connectServer();
  const { contents } = await client.readResource({ uri: APP_URI });
  appHtml = "text" in contents[0] ? contents[0].text : "";
  const bundle = await build({ entryPoints: [`${EXAMPLE_DIR}test/host.ts`], bundle: true, format: "iife", write: false, target: "es2024", logLevel: "silent" });
  hostScript = bundle.outputFiles[0].text;
  browser = await chromium.launch();
  mkdirSync(SHOTS, { recursive: true });
});
after(async () => {
  await browser?.close();
  await client?.close();
});

/** Opens the host page and the app inside it with `result`; returns the page, the app's frame and the console errors. */
async function open(result: CallToolResult, theme: "light" | "dark"): Promise<{ page: Page; app: Frame; errors: string[] }> {
  const page = await browser.newPage({ viewport: { width: 760, height: 900 }, deviceScaleFactor: 2 });
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.exposeFunction("callServerTool", (params: { name: string; arguments?: Record<string, unknown> }) => client.callTool(params));
  await page.setContent(`<!doctype html><html><body style="margin:0;padding:20px"><script>${hostScript}</script></body></html>`);
  await page.evaluate(([html, r, t]) => window.openApp(html, r, t), [appHtml, result, theme] as const);
  const app = page.frames().find((f) => f !== page.mainFrame())!;
  await app.waitForSelector(`#surfaces[data-theme="${theme}"] [data-hz-theme="${theme}"]`);
  await page.waitForTimeout(200);
  return { page, app, errors };
}

for (const theme of ["light", "dark"] as const) {
  test(`every example renders in the app, ${theme}`, async () => {
    for (const name of fixtureNames()) {
      const result = await client.callTool({ name: "horizonui_example", arguments: { name } }) as CallToolResult;
      const { page, app, errors } = await open(result, theme);
      const text = await app.locator("#surfaces").innerText();
      ok(text.trim().length > 40, `${name}: the surface has content`);
      ok(!text.includes("could not be drawn"), `${name}: no error alert`);
      await page.locator("iframe").screenshot({ path: `${SHOTS}${name}-${theme}.png` });
      deepStrictEqual(errors, [], name);
      await page.close();
    }
  });
}

test("a decision on the approval card goes to the server and updates the card", async () => {
  const result = await client.callTool({ name: "horizonui_example", arguments: { name: "approval-card" } }) as CallToolResult;
  const { page, app, errors } = await open(result, "dark");
  await app.getByRole("button", { name: "Allow once" }).click();
  await app.getByText("Running the migration").waitFor();
  deepStrictEqual(await page.evaluate(() => window.appCalls), ["horizonui_action"]);
  ok(await app.getByText("Allowed once").count(), "the prompt shows the decision");
  await page.locator("iframe").screenshot({ path: `${SHOTS}approval-card-decided-dark.png` });
  deepStrictEqual(errors, []);
  await page.close();
});
