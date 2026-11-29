import { defineConfig } from "vite";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { buildDocsData, llmsTxt } from "../scripts/docs-data";
import type { DocsData } from "../scripts/docs-data";

const SITE_URL = "https://horizon-loop.github.io/horizon-ui/";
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
      this.emitFile({ type: "asset", fileName: "llms.txt", source: llmsTxt(get(), SITE_URL) });
    },
    configureServer(server) {
      server.middlewares.use("/llms.txt", (_req, res) => {
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        res.end(llmsTxt(get(), SITE_URL));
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

/** The public website: a home page, the docs app and a kitchen sink of every component. Static, relative URLs, so it works
 * from any sub-path (GitHub Pages serves it under /horizon-ui/). Components come from src/ through the same alias the
 * playground uses. */
export default defineConfig({
  root: resolve(__dirname),
  base: "./",
  plugins: [react(), docsData()],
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
      },
    },
  },
});
