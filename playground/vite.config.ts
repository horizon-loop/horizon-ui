import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  root: resolve(__dirname),
  plugins: [react()],
  resolve: { alias: { "@horizonloop/ui": resolve(__dirname, "../src/index.ts") } },
  build: { outDir: resolve(__dirname, "dist"), emptyOutDir: true },
  server: { port: 5188 },
  preview: { port: 4188 },
});
