import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

/* Renders the A2UI fixtures (a2ui/fixtures) with @horizonloop/a2ui for scripts/a2ui-fixtures.mjs. */
const repo = resolve(import.meta.dirname, "../../..");
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  resolve: { alias: { "@horizonloop/ui": resolve(repo, "src/index.ts") } },
  server: { port: 5189, strictPort: true, fs: { allow: [repo] } },
});
