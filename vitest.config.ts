import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@horizonloop\/ui\/agent$/, replacement: resolve(__dirname, "src/agent/index.ts") },
      { find: /^@horizonloop\/ui$/, replacement: resolve(__dirname, "src/index.ts") },
      // The agent kit (packages/a2ui-agent) imports the renderer package by name: test it against the source, not a build.
      { find: /^@horizonloop\/a2ui$/, replacement: resolve(__dirname, "packages/a2ui/src/index.ts") },
      { find: /^@horizonloop\/a2ui\/catalog\.json$/, replacement: resolve(__dirname, "a2ui/catalog.json") },
    ],
  },
  test: {
    globalSetup: ["tests/global-setup.ts"],
    environment: "jsdom",
    globals: true,
    setupFiles: ["tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});
