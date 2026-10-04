import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

/** The public website: a home page and a kitchen sink of every component. Static, relative URLs, so it works from any
 * sub-path (GitHub Pages serves it under /horizon-ui/). Components come from src/ through the same alias the playground uses. */
export default defineConfig({
  root: resolve(__dirname),
  base: "./",
  plugins: [react()],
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
        kitchensink: resolve(__dirname, "kitchensink/index.html"),
      },
    },
  },
});
