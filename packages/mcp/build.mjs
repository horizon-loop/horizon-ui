/* Builds the self-contained package: everything it answers from is generated here, so the published server works
 * offline and matches the HorizonUI version it ships with.
 *
 *   dist/data.json        components (pages, props, first story), install steps, tokens, A2UI catalog (scripts/data.ts)
 *   dist/server.js        the MCP server on stdio; dist/cli.js the bin (server by default, plus shot and validate)
 *   dist/render/          the render page: HorizonUI, the A2UI renderer and every story in one classic script
 *   dist-worker/worker.js with --worker: the hosted server (src/worker.ts) for Cloudflare Workers, everything bundled,
 *                         data.json and its pages' stylesheet (src/pages.css) included; wrangler.jsonc deploys it as
 *                         is. Not part of the npm package.
 *
 * HorizonUI and @horizonloop/a2ui are bundled from their sources; the MCP SDK, playwright-core and zod stay external
 * (the package's dependencies). Needs the repo's dist/horizon-ui.css (npm run build at the root). */
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tsImport } from "tsx/esm/api";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const DIST = join(HERE, "dist");
const CSS = join(ROOT, "dist/horizon-ui.css");
const PREVIEWS = join(ROOT, ".design-sync/previews");

if (!existsSync(CSS)) throw new Error(`${CSS} is missing: build @horizonloop/ui first (npm run build at the repo root).`);

rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, "render"), { recursive: true });

const { buildMcpData } = await tsImport("./scripts/data.ts", import.meta.url);
const data = buildMcpData();
writeFileSync(join(DIST, "data.json"), JSON.stringify(data));
console.log(`data: ${data.components.length} components, ${data.install.length} install guides, ${data.tokens.colors.length} colors`);

const alias = {
  "@horizonloop/ui": join(ROOT, "src/index.ts"),
  "@horizonloop/a2ui": join(ROOT, "packages/a2ui/src/index.ts"),
};
const define = { "process.env.NODE_ENV": '"production"' };

await build({
  entryPoints: { server: "src/server.ts", cli: "src/cli.ts" },
  outdir: DIST,
  absWorkingDir: HERE,
  bundle: true,
  splitting: true,
  format: "esm",
  platform: "node",
  target: "node20",
  // Smaller package; names kept so stack traces stay readable.
  minifyWhitespace: true,
  minifySyntax: true,
  jsx: "automatic",
  alias,
  define,
  external: ["@modelcontextprotocol/sdk", "@modelcontextprotocol/sdk/*", "playwright-core", "zod", "zod/*"],
  // Bundled CommonJS (React) calls require(); ESM output has none unless one is made.
  banner: { js: 'import { createRequire as __hzCreateRequire } from "node:module"; const require = __hzCreateRequire(import.meta.url);' },
  legalComments: "none",
  logLevel: "info",
});
for (const bin of ["server.js", "cli.js"]) chmodSync(join(DIST, bin), 0o755);

/* hz:stories: every preview module, keyed by component name; the page picks the story by its export name. */
const stories = {
  name: "hz-stories",
  setup(b) {
    b.onResolve({ filter: /^hz:stories$/ }, () => ({ path: "hz:stories", namespace: "hz-stories" }));
    b.onLoad({ filter: /.*/, namespace: "hz-stories" }, () => {
      const names = readdirSync(PREVIEWS).filter((f) => f.endsWith(".tsx")).map((f) => f.slice(0, -4)).sort();
      return {
        contents: [
          ...names.map((n, i) => `import * as S${i} from ${JSON.stringify(join(PREVIEWS, `${n}.tsx`))};`),
          `export const STORIES = { ${names.map((n, i) => `${JSON.stringify(n)}: S${i}`).join(", ")} };`,
        ].join("\n"),
        loader: "js",
        resolveDir: PREVIEWS,
      };
    });
  },
};

await build({
  entryPoints: ["src/render/page.tsx"],
  outfile: join(DIST, "render/render.js"),
  absWorkingDir: HERE,
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "es2022",
  jsx: "automatic",
  minify: true,
  alias,
  define,
  plugins: [stories],
  legalComments: "none",
  logLevel: "info",
});
copyFileSync(join(HERE, "src/render/index.html"), join(DIST, "render/index.html"));
copyFileSync(CSS, join(DIST, "render/horizon-ui.css"));

if (process.argv.includes("--worker")) {
  /* hz:data: data.json as one string literal parsed at startup (JSON.parse is faster than an object literal this size). */
  const hzData = {
    name: "hz-data",
    setup(b) {
      b.onResolve({ filter: /^hz:data$/ }, () => ({ path: "hz:data", namespace: "hz-data" }));
      b.onLoad({ filter: /.*/, namespace: "hz-data" }, () => ({ contents: `export default JSON.parse(${JSON.stringify(JSON.stringify(data))});`, loader: "js" }));
    },
  };
  /* hz:pages-css: HorizonUI's stylesheet with the utilities the sign-in pages use, and its content hash (the URL the
   * Worker serves it at). */
  const pagesCssFile = join(tmpdir(), `hz-pages-${process.pid}.css`);
  execFileSync(join(ROOT, "node_modules/.bin/tailwindcss"), ["-i", "src/pages.css", "-o", pagesCssFile, "--minify"], { cwd: HERE, stdio: "inherit" });
  const pagesCss = readFileSync(pagesCssFile, "utf8");
  rmSync(pagesCssFile);
  const hzPagesCss = {
    name: "hz-pages-css",
    setup(b) {
      b.onResolve({ filter: /^hz:pages-css$/ }, () => ({ path: "hz:pages-css", namespace: "hz-pages-css" }));
      b.onLoad({ filter: /.*/, namespace: "hz-pages-css" }, () => ({
        contents: `export const css = ${JSON.stringify(pagesCss)}; export const hash = ${JSON.stringify(createHash("sha256").update(pagesCss).digest("hex").slice(0, 12))};`,
        loader: "js",
      }));
    },
  };
  // Written over in place, not cleared first: a running `wrangler dev` keeps the file open and reloads on change.
  const WORKER = join(HERE, "dist-worker");
  await build({
    entryPoints: { worker: "src/worker.ts" },
    outdir: WORKER,
    absWorkingDir: HERE,
    bundle: true,
    format: "esm",
    platform: "neutral",
    mainFields: ["module", "main"],
    // "node" picks lit's server build (its DOM shim): @a2ui/web_core defines custom elements at import, and Workers
    // have no HTMLElement. Nothing bundled imports a node: module (esbuild would fail on it with platform neutral).
    conditions: ["workerd", "worker", "node", "import"],
    target: "es2022",
    minifyWhitespace: true,
    minifySyntax: true,
    jsx: "automatic",
    alias,
    define,
    external: ["cloudflare:*"],
    plugins: [hzData, hzPagesCss],
    legalComments: "none",
    logLevel: "info",
  });
}
