/* Renders a component's first story, or A2UI messages, to PNG: the prebuilt render page (dist/render, see page.tsx) in a
 * headless browser driven by playwright-core. No browser is downloaded: it uses an installed Chrome, then Edge, then
 * any Chromium on the PATH or in the standard install folders, then Playwright's own Chromium if one was installed. */
import { existsSync } from "node:fs";
import { delimiter, join } from "node:path";
import { chromium, type Browser, type LaunchOptions } from "playwright-core";
import type { ComponentData } from "./data";
import type { RenderRequest, RenderTheme } from "./render/protocol";

export type { RenderTheme } from "./render/protocol";
export type RenderTarget = { component: ComponentData } | { messages: unknown[] };

export interface Shot {
  png: Buffer;
  /** CSS pixels; the PNG is twice as large (device scale 2). */
  width: number;
  height: number;
  /** What was drawn: "Button, story Variants" or "A2UI, 4 messages". */
  label: string;
}

export class BrowserNotFoundError extends Error {}

const PAGE = new URL("./render/index.html", import.meta.url);
/** Long enough for entry animations (the longest, Sparkline's draw-in, is 600 ms from mount). */
const SETTLE_MS = 650;
/** Taller content is cut here: past this an image costs more than it shows. */
const MAX_HEIGHT = 4000;
const DEFAULT_WIDTH = { story: 960, a2ui: 720 };

/** Chromium-family executables that exist on this machine, standard install paths first, then the PATH. */
function installedChromiums(): string[] {
  const env = process.env;
  let standard: string[];
  let names: string[];
  if (process.platform === "darwin") {
    const apps = ["Chromium.app/Contents/MacOS/Chromium", "Google Chrome.app/Contents/MacOS/Google Chrome", "Microsoft Edge.app/Contents/MacOS/Microsoft Edge"];
    standard = ["/Applications", join(env.HOME ?? "", "Applications")].flatMap((dir) => apps.map((app) => join(dir, app)));
    names = ["chromium", "google-chrome"];
  } else if (process.platform === "win32") {
    const roots = [env.PROGRAMFILES, env["PROGRAMFILES(X86)"], env.LOCALAPPDATA].filter((d): d is string => !!d);
    const exes = ["Chromium\\Application\\chrome.exe", "Google\\Chrome\\Application\\chrome.exe", "Microsoft\\Edge\\Application\\msedge.exe"];
    standard = roots.flatMap((dir) => exes.map((exe) => join(dir, exe)));
    names = ["chrome.exe", "chromium.exe", "msedge.exe"];
  } else {
    names = ["chromium", "chromium-browser", "google-chrome", "google-chrome-stable", "microsoft-edge", "microsoft-edge-stable"];
    standard = [...names.map((n) => `/usr/bin/${n}`), "/snap/bin/chromium"];
  }
  const onPath = (env.PATH ?? "").split(delimiter).filter(Boolean).flatMap((dir) => names.map((n) => join(dir, n)));
  return [...new Set([...standard, ...onPath])].filter((p) => existsSync(p));
}

async function launch(): Promise<Browser> {
  // `{}` last: the Chromium `npx playwright install chromium` downloads, if any.
  const attempts: LaunchOptions[] = [{ channel: "chrome" }, { channel: "msedge" }, ...installedChromiums().map((executablePath) => ({ executablePath })), {}];
  const failures: string[] = [];
  for (const options of attempts) {
    try {
      return await chromium.launch({ ...options, headless: true });
    } catch (e) {
      failures.push(`${options.channel ?? options.executablePath ?? "Playwright Chromium"}: ${(e instanceof Error ? e.message : String(e)).split("\n")[0]}`);
    }
  }
  throw new BrowserNotFoundError(
    "Rendering needs Chrome, Edge or Chromium, and none could be launched. Install Google Chrome, or run `npx playwright install chromium`, then try again.\n"
      + failures.map((f) => `- ${f}`).join("\n"),
  );
}

/** One browser for the process's lifetime, launched on the first shot; a page per shot. */
export class Renderer {
  #browser?: Promise<Browser>;

  async shot(target: RenderTarget, theme: RenderTheme, width?: number): Promise<Shot> {
    let request: RenderRequest;
    let label: string;
    let fixed: ComponentData["viewport"];
    if ("component" in target) {
      const c = target.component;
      if (!c.story) throw new Error(`${c.name} has no story to render.`);
      request = { kind: "story", component: c.name, story: c.story, theme };
      label = `${c.name}, story ${c.story}`;
      fixed = c.viewport;
    } else {
      request = { kind: "a2ui", messages: target.messages, theme };
      label = `A2UI, ${target.messages.length} message${target.messages.length === 1 ? "" : "s"}`;
    }
    const w = Math.round(width ?? fixed?.width ?? DEFAULT_WIDTH[request.kind]);
    const browser = await this.#launched();

    const context = await browser.newContext({ viewport: { width: w, height: fixed?.height ?? 800 }, deviceScaleFactor: 2 });
    try {
      const page = await context.newPage();
      const pageErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      await page.goto(PAGE.href);
      await page.waitForFunction(() => typeof window.hzRender === "function");
      const result = await page.evaluate((r) => {
        if (!window.hzRender) throw new Error("The render page did not load.");
        return window.hzRender(r);
      }, request);
      if (!result.ok) throw new Error([result.error, ...pageErrors].join("\n"));
      await page.waitForTimeout(SETTLE_MS);
      // Stories with a fixed size (overlays, full screens) keep it; the rest are cropped to their content.
      const contentHeight = await page.evaluate(() => document.getElementById("root")?.getBoundingClientRect().height ?? 0);
      const height = fixed?.height ?? Math.min(MAX_HEIGHT, Math.max(1, Math.ceil(contentHeight)));
      await page.setViewportSize({ width: w, height });
      const png = await page.screenshot({ type: "png" });
      return { png, width: w, height, label: `${label}, ${theme}` };
    } finally {
      await context.close();
    }
  }

  async close(): Promise<void> {
    const pending = this.#browser;
    this.#browser = undefined;
    const browser = await pending?.catch(() => undefined);
    await browser?.close();
  }

  async #launched(): Promise<Browser> {
    const pending = (this.#browser ??= launch());
    const browser = await pending.catch(() => undefined);
    if (browser?.isConnected()) return browser;
    // A failed launch is not kept, so a browser installed meanwhile is found on the next call; a crashed one is replaced.
    if (this.#browser === pending) this.#browser = browser ? launch() : undefined;
    return this.#browser ?? pending;
  }
}
