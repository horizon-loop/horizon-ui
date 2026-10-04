import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
  resolve: { alias: { "@horizonloop/ui": resolve(__dirname, "src/index.ts") } },
  test: {
    globalSetup: ["tests/global-setup.ts"],
    environment: "jsdom",
    globals: true,
    setupFiles: ["tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});
