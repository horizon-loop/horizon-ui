/* Renders every A2UI fixture (a2ui/fixtures/*.json) with @horizonloop/a2ui in Chromium, light and dark, from a production
 * build, and saves screenshots/a2ui/<fixture>-<theme>.png. Fails on any console error or warning, or a page error. Needs
 * dist/horizon-ui.css (npm run css). Usage: npm run a2ui:fixtures [-- <fixture> ...] */
import { chromium } from "playwright";
import { build, preview } from "vite";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

if (!existsSync("dist/horizon-ui.css")) {
  console.error("✗ dist/horizon-ui.css is missing: run npm run css first");
  process.exit(1);
}
const only = process.argv.slice(2);
// Fixtures framed unlike the preview page's 760 column with 24 padding: the A2UI specification's contact form, as
// horizon-gpui's kitchensink story (and horizon-zgx's reference) frames it.
const FRAMES = { "contact-form": { maxWidth: "560px", padding: "16px" } };
// The locale DateTimeInput's browser input formats in (`24.12.2026`), pinned so shots don't follow the machine: the
// native parity runs pin the same (scripts/a2ui-parity.py: HORIZON_LOCALE). German, not English: on macOS Chromium
// formats in the system's own locale, region settings and all, when the asked-for language is the system's.
const LOCALE = "de-DE";
const configFile = "packages/a2ui/preview/vite.config.ts";
const outDir = mkdtempSync(join(tmpdir(), "hz-a2ui-preview-"));
await build({ configFile, logLevel: "error", build: { outDir, emptyOutDir: true } });
const server = await preview({ configFile, logLevel: "error", build: { outDir }, preview: { port: 4189, strictPort: true } });
let browser;
const problems = [];
try {
  const base = server.resolvedUrls.local[0];
  browser = await chromium.launch({ args: [`--lang=${LOCALE}`] });
  const page = await browser.newPage({ viewport: { width: 808, height: 900 }, deviceScaleFactor: 2, locale: LOCALE });
  page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && problems.push(`console ${m.type()}: ${m.text()}`));
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  await page.goto(base);
  const all = JSON.parse(await page.locator("#fixture-ids").textContent());
  const unknown = only.filter((f) => !all.includes(f));
  if (unknown.length) throw new Error(`unknown fixture(s): ${unknown.join(", ")} (known: ${all.join(", ")})`);
  mkdirSync("screenshots/a2ui", { recursive: true });
  for (const name of only.length ? only : all) {
    for (const theme of ["light", "dark"]) {
      const before = problems.length;
      await page.goto(`${base}?fixture=${name}&theme=${theme}`);
      await page.waitForSelector('#root[data-ready="true"]');
      if (FRAMES[name]) await page.locator("#root > div > div").evaluate((el, frame) => Object.assign(el.style, frame), FRAMES[name]);
      await page.waitForTimeout(700); // entry animations
      const path = `screenshots/a2ui/${name}-${theme}.png`;
      await page.screenshot({ path, fullPage: true });
      console.log(`${problems.length > before ? "✗" : "✓"} ${path}`);
    }
  }
  if (problems.length) throw new Error(`${problems.length} problem(s):\n${problems.join("\n")}`);
} catch (e) {
  console.error(`✗ ${e.message}`);
  process.exitCode = 1;
} finally {
  await browser?.close();
  await server.close();
  rmSync(outDir, { recursive: true, force: true });
}
