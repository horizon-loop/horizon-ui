import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";

const only = process.argv.slice(2); // optional section ids
const preview = spawn("npx", ["vite", "preview", "--config", "playground/vite.config.ts", "--strictPort"], { stdio: "pipe" });
let browser;
try {
  await new Promise((res, rej) => {
    preview.stdout.on("data", (d) => String(d).includes("4188") && res());
    preview.on("error", (e) => rej(new Error(`vite preview failed to start: ${e.message}`)));
    preview.on("exit", (c) => rej(new Error(`vite preview exited (${c}); is port 4188 busy or playground not built?`)));
  });
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  await page.goto("http://localhost:4188/?list=1");
  const all = JSON.parse(await page.locator("#section-ids").textContent());
  // Per-section viewport (SectionDef.viewport); anchored overlays-* sections stay tall, everything else is 1280x900.
  const viewports = JSON.parse(await page.locator("#section-viewports").textContent());
  const settle = JSON.parse(await page.locator("#section-settle").textContent());
  const viewportOf = (id) => viewports[id] ?? { width: 1280, height: id.startsWith("overlays-") ? 1500 : 900 };
  const unknown = only.filter((id) => !all.includes(id));
  if (unknown.length) throw new Error(`unknown section id(s): ${unknown.join(", ")} (known: ${all.join(", ")})`);
  const ids = only.length ? only : all;
  mkdirSync("screenshots", { recursive: true });
  for (const id of ids) {
    for (const theme of ["light", "dark"]) {
      // Anchored overlays flip/shift to stay inside the viewport; tall pages need a tall viewport to show them as designed.
      const vp = viewportOf(id);
      await page.setViewportSize(vp);
      await page.goto(`http://localhost:4188/?section=${id}&theme=${theme}${viewports[id] ? `&w=${vp.width}` : ""}`);
      const ready = await page.waitForSelector('[data-ready="true"], [data-ready="error"]');
      if ((await ready.getAttribute("data-ready")) === "error") throw new Error(`section "${id}" failed to render (data-ready=error)`);
      await page.waitForTimeout(settle[id] ?? 350); // let entry animations (and per-section timers, SectionDef.settleMs) settle
      await page.screenshot({ path: `screenshots/${id}-${theme}.png`, fullPage: true });
    }
  }
  console.log(`screenshots: ${ids.length * 2} → screenshots/`);
} catch (e) {
  console.error(`✗ ${e.message}`);
  process.exitCode = 1;
} finally {
  await browser?.close();
  preview.kill();
}
