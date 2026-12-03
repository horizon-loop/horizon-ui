import { defineConfig } from "vite";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildDocsData, llmsTxt } from "../scripts/docs-data";
import { componentMd, componentsManifest, docsIndexMd, llmsFull, readRuntimes } from "../scripts/agent-docs";
import { version as VERSION } from "../package.json";
import type { DocsData } from "../scripts/docs-data";
import { agentsSnippet, installMd } from "./src/shared/agent-install";

const SITE_URL = "https://horizonui.dev/";

/** Everything agents read, by output path: llms.txt and llms-full.txt, install.md, Getting started, a Markdown page per
 * component and the components manifest (scripts/agent-docs.ts). */
function agentFiles(data: DocsData): Map<string, string> {
  const runtimes = readRuntimes();
  const install = installMd(SITE_URL);
  const files = new Map<string, string>([
    ["llms.txt", llmsTxt(data, SITE_URL)],
    ["llms-full.txt", llmsFull(data, runtimes, SITE_URL, install)],
    ["install.md", install],
    ["agents-snippet.md", agentsSnippet(SITE_URL)],
    ["docs/index.md", docsIndexMd(SITE_URL)],
    ["docs/components.json", JSON.stringify(componentsManifest(data, runtimes, VERSION, SITE_URL), null, 2)],
  ]);
  for (const c of data.components) files.set(`docs/components/${c.slug}.md`, componentMd(c, runtimes, SITE_URL));
  return files;
}
const DOCS_ID = "virtual:hz-docs";

/** The docs app's data (scripts/docs-data.ts), rebuilt from src/ and the stories on every build and dev start, served as
 * `virtual:hz-docs`; the same data writes llms.txt at the site root. In dev, editing a component or a story refreshes it. */
function docsData(): Plugin {
  let data: DocsData | undefined;
  const get = () => (data ??= buildDocsData());
  return {
    name: "hz-docs-data",
    resolveId: (id) => (id === DOCS_ID ? `\0${DOCS_ID}` : undefined),
    load: (id) => (id === `\0${DOCS_ID}` ? `export default ${JSON.stringify(get())};` : undefined),
    buildStart() {
      data = undefined;
    },
    generateBundle() {
      for (const [fileName, source] of agentFiles(get())) this.emitFile({ type: "asset", fileName, source });
    },
    configureServer(server) {
      // The agent files, by path (dev reads the same map the build emits).
      server.middlewares.use((req, res, next) => {
        const path = decodeURIComponent((req.url ?? "").split("?")[0]).replace(/^\//, "");
        const file = /\.(md|txt|json)$/.test(path) && !path.startsWith("a2ui/") ? agentFiles(get()).get(path) : undefined;
        if (file === undefined) return next();
        res.setHeader("Content-Type", path.endsWith(".json") ? "application/json; charset=utf-8" : path.endsWith(".md") ? "text/markdown; charset=utf-8" : "text/plain; charset=utf-8");
        res.end(file);
      });
    },
    handleHotUpdate({ file, server }) {
      if (!/\/(src\/(components|icons)|\.design-sync\/previews)\//.test(file)) return;
      data = undefined;
      const mod = server.moduleGraph.getModuleById(`\0${DOCS_ID}`);
      if (mod) server.moduleGraph.invalidateModule(mod);
    },
  };
}

const CATALOG = resolve(__dirname, "../a2ui/catalog.json");
const CATALOG_PATH = "a2ui/v1/catalog.json";

/** The HorizonUI A2UI catalog (a2ui/catalog.json), published at its id, https://horizonui.dev/a2ui/v1/catalog.json. */
function a2uiCatalog(): Plugin {
  return {
    name: "hz-a2ui-catalog",
    generateBundle() {
      this.emitFile({ type: "asset", fileName: CATALOG_PATH, source: readFileSync(CATALOG, "utf8") });
    },
    configureServer(server) {
      server.middlewares.use(`/${CATALOG_PATH}`, (_req, res) => {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(readFileSync(CATALOG, "utf8"));
      });
    },
  };
}

/** The public website: a home page, the docs app, a kitchen sink of every component and the A2UI page. Static, relative
 * URLs, so it works from any sub-path (GitHub Pages serves it under /horizon-ui/). Components come from src/ through the
 * same alias the playground uses. */
export default defineConfig({
  root: resolve(__dirname),
  base: "./",
  plugins: [react(), docsData(), a2uiCatalog()],
  resolve: { alias: { "@horizonloop/ui": resolve(__dirname, "../src/index.ts") } },
  server: { port: 5190, fs: { allow: [resolve(__dirname, "..")] } },
  preview: { port: 4190 },
  build: {
    outDir: resolve(__dirname, "dist"),
    emptyOutDir: true,
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      input: {
        home: resolve(__dirname, "index.html"),
        docs: resolve(__dirname, "docs/index.html"),
        docsframe: resolve(__dirname, "docs/frame.html"),
        kitchensink: resolve(__dirname, "kitchensink/index.html"),
        privacy: resolve(__dirname, "privacy/index.html"),
        titanembed: resolve(__dirname, "embed/titan/index.html"),
        a2ui: resolve(__dirname, "a2ui/index.html"),
        agents: resolve(__dirname, "agents/index.html"),
        bench: resolve(__dirname, "a2ui/bench/index.html"),
      },
    },
  },
});
