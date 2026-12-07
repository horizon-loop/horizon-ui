/* One bench screen in its own browser, with its tools served on 127.0.0.1 to requests that carry the run's token, so an
 * agent's tool call is one short command. Shaped like UI SDK's harness (vercel-labs/ui, benchmarks/agent/harness/browser.mjs,
 * Apache-2.0): browser tools follow the Playwright MCP server's (an accessibility snapshot with refs, actions that answer
 * with the new snapshot); agent tools forward to the page's own bridge through page.evaluate. */
import { once } from "node:events";
import { appendFileSync, mkdirSync } from "node:fs";
import { createServer, type IncomingMessage } from "node:http";
import path from "node:path";
import { chromium, type Page } from "playwright";
import type { ToolDescription } from "./task";

/** Where a screen lives and the page globals it uses: its save list, and (agent arms) its bridge and tool descriptions. */
export interface ScreenSpec {
  url: string;
  /** A selector present once the screen has mounted. */
  ready: string;
  saves: string;
  agent?: { bridge: string; tools: string };
}

export interface Stats { calls: number; chars: number; done: boolean; saved: unknown[] }

type Tool = (...args: string[]) => Promise<unknown>;

function browserTools(page: Page): Record<string, Tool> {
  const snapshot = () => page.locator("body").ariaSnapshot({ mode: "ai" });
  const settled = async () => {
    await page.waitForTimeout(150);
    return snapshot();
  };
  return {
    snapshot,
    async click(ref) {
      await page.locator(`aria-ref=${ref}`).click({ timeout: 3000 });
      return settled();
    },
    async type(ref, text) {
      await page.locator(`aria-ref=${ref}`).fill(text, { timeout: 3000 });
      return settled();
    },
    async press(key) {
      await page.keyboard.press(key);
      return settled();
    },
  };
}

function agentTools(page: Page, bridge: string, tools: ToolDescription[]): Record<string, Tool> {
  const call = (name: string): Tool => (input) =>
    page.evaluate(([bridge, name, input]) => (window as unknown as Record<string, Record<string, (i: unknown) => unknown>>)[bridge][name](input),
      [bridge, name, input ? JSON.parse(input) : {}] as const);
  return Object.fromEntries(tools.map((tool) => [tool.name, call(tool.name)]));
}

async function body(request: IncomingMessage) {
  let text = "";
  for await (const chunk of request) text += chunk;
  return text;
}

export async function openScreen({ spec, tools, port, token, dir, headed = false, x = 0, width = 480 }: {
  spec: ScreenSpec; tools: "browser" | "agent"; port: number; token: string; dir: string; headed?: boolean; x?: number; width?: number;
}) {
  mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({
    headless: !headed,
    executablePath: process.env.CHROMIUM,
    args: headed ? [`--window-position=${x},0`, `--window-size=${width},960`] : [],
  });
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(spec.url);
  await page.waitForSelector(spec.ready);

  let described: ToolDescription[] | null = null;
  if (tools === "agent") {
    if (!spec.agent) throw new Error(`${spec.url} has no agent tools.`);
    described = await page.evaluate((name) => (window as unknown as Record<string, ToolDescription[] | undefined>)[name] ?? null, spec.agent.tools);
    if (!described) throw new Error(`${spec.url} exposes no ${spec.agent.tools}: the page has no bridge.`);
  }
  const available = described && spec.agent ? agentTools(page, spec.agent.bridge, described) : browserTools(page);
  const started = Date.now();
  const stats: Stats = { calls: 0, chars: 0, done: false, saved: [] };

  async function answer(text: string) {
    const { tool, args = [] } = JSON.parse(text || "{}") as { tool: string; args?: string[] };
    const at = Date.now();
    stats.calls++;
    if (tool === "done") {
      stats.saved = await page.evaluate((name) => (window as unknown as Record<string, unknown[] | undefined>)[name] ?? [], spec.saves);
      stats.done = true;
      return "Done.";
    }
    let result: unknown;
    try {
      if (!Object.hasOwn(available, tool)) throw new Error(`Unknown tool ${tool}. Tools: ${[...Object.keys(available), "done"].join(", ")}`);
      result = await available[tool](...args);
    } catch (error) {
      result = { error: String((error as Error)?.message ?? error).split("\n")[0] };
    }
    const out = typeof result === "string" ? result : JSON.stringify(result);
    stats.chars += out.length;
    appendFileSync(path.join(dir, "calls.jsonl"), `${JSON.stringify({ at: at - started, ms: Date.now() - at, tool, args, chars: out.length })}\n`);
    return out;
  }

  const server = createServer(async (request, response) => {
    if (request.headers.authorization !== `Bearer ${token}`) {
      response.writeHead(401).end("Unauthorized.");
      return;
    }
    try {
      response.end(await answer(await body(request)));
    } catch {
      response.writeHead(400).end("Bad request.");
    }
  });
  server.listen(port, "127.0.0.1");
  await once(server, "listening");

  return {
    stats,
    tools: described,
    async close() {
      server.close();
      await browser.close();
    },
  };
}
