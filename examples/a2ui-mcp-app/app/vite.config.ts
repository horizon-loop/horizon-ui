import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import { resolve } from "node:path";

/* The MCP App as one self-contained HTML file (dist/index.html): MCP hosts load it into a sandboxed srcdoc iframe with
 * no base URL, so every script, style and font is inlined. @horizonloop/a2ui and @horizonloop/ui build from this
 * checkout (the stylesheet is the root `npm run css` output); one React for the app and the renderer. */
const repo = resolve(import.meta.dirname, "../../..");
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react(), viteSingleFile()],
  resolve: {
    alias: {
      "@horizonloop/ui": resolve(repo, "src/index.ts"),
      "@horizonloop/a2ui": resolve(repo, "packages/a2ui/src/index.ts"),
    },
    dedupe: ["react", "react-dom"],
  },
  build: { outDir: resolve(import.meta.dirname, "../dist"), emptyOutDir: true, chunkSizeWarningLimit: 4000 },
});
