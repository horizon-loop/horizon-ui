/* Writes site/src/docs/runtimes.json: which catalog components also exist in the sibling runtimes, and where.
 *
 *   GPUI     ../horizon-gpui/crates/<crate>/src/**.rs: a `pub struct <Name>` that is an element (implements Render or
 *            RenderOnce, or derives IntoElement); same name as the React component; the kitchensink crate is skipped.
 *   Compose  ../horizon-native/android/horizon/src: a `@Composable fun Hz<Name>(`.
 *   SwiftUI  ../horizon-native/ios/Sources/HorizonMobile: a `struct Hz<Name>…: View`.
 *
 * Mobile names are `Hz` + the React name, except the few in MOBILE_NAMES where the phone component has a shorter name for
 * the same thing. CI has neither sibling repo, so the JSON is committed: re-run this after a runtime gains or loses a
 * component (`npx tsx scripts/scan-runtimes.ts`, with both repos checked out next to this one) and commit the result. */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CATALOG } from "../site/src/shared/catalog";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const GPUI = resolve(ROOT, "../horizon-gpui");
const MOBILE = resolve(ROOT, "../horizon-native");
const OUT = join(ROOT, "site/src/docs/runtimes.json");

/** React name → mobile name (without the Hz prefix) where the phone library names the same component differently. */
const MOBILE_NAMES: Record<string, string> = {
  SegmentedControl: "Segmented",
  TextField: "Field",
  PromptComposer: "Composer",
  Toaster: "Toast",
};

function files(dir: string, ext: string, skip: (p: string) => boolean = () => false): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (skip(p)) return [];
    return statSync(p).isDirectory() ? files(p, ext, skip) : p.endsWith(ext) ? [p] : [];
  });
}

function head(repo: string): string {
  return execFileSync("git", ["-C", repo, "rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
}

for (const repo of [GPUI, MOBILE]) {
  if (!existsSync(repo)) throw new Error(`scan-runtimes: ${repo} is missing; check out the sibling repos next to horizon-ui`);
}

const rust = files(join(GPUI, "crates"), ".rs", (p) => /\/(kitchensink|target|tests|examples|benches)$/.test(p)).map((p) => ({ p, text: readFileSync(p, "utf8") }));
const kotlin = files(join(MOBILE, "android/horizon/src/main"), ".kt").map((p) => ({ p, text: readFileSync(p, "utf8") }));
const swift = files(join(MOBILE, "ios/Sources/HorizonMobile"), ".swift").map((p) => ({ p, text: readFileSync(p, "utf8") }));

const components: Record<string, { gpui?: string; compose?: { name: string; path: string }; swiftui?: { name: string; path: string } }> = {};
for (const name of CATALOG.flatMap((g) => g.components)) {
  const entry: (typeof components)[string] = {};
  const renders = new RegExp(`impl(?:<[^>]*>)?\\s+(?:gpui::)?(?:Render|RenderOnce)\\s+for\\s+${name}\\b`);
  const derived = new RegExp(`#\\[derive\\([^)]*\\bIntoElement\\b[^)]*\\)\\]\\s*pub struct ${name}\\b`);
  const def = rust.find((f) => derived.test(f.text)) ?? (rust.some((f) => renders.test(f.text)) ? rust.find((f) => new RegExp(`pub struct ${name}\\b`).test(f.text)) : undefined);
  if (def) entry.gpui = relative(GPUI, def.p);
  const hz = `Hz${MOBILE_NAMES[name] ?? name}`;
  const kt = kotlin.find((f) => new RegExp(`@Composable\\s+(?:public\\s+)?fun ${hz}\\(`).test(f.text));
  if (kt) entry.compose = { name: hz, path: relative(MOBILE, kt.p) };
  const sw = swift.find((f) => new RegExp(`struct ${hz}(?:<[^{]*>)?\\s*:\\s*View\\b`).test(f.text));
  if (sw) entry.swiftui = { name: hz, path: relative(MOBILE, sw.p) };
  if (Object.keys(entry).length) components[name] = entry;
}

const json = { scanned: { "horizon-gpui": head(GPUI), "horizon-native": head(MOBILE) }, components };
writeFileSync(OUT, `${JSON.stringify(json, null, 2)}\n`);
console.log(`scan-runtimes: ${Object.keys(components).length} components with a native counterpart → ${relative(ROOT, OUT)}`);
