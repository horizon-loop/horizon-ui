import { build } from "esbuild";
import { copyFileSync, mkdirSync } from "node:fs";

/* Two ESM entry points; HorizonUI, the A2UI renderer and OpenUI stay external (peer and runtime dependencies). */
await build({
  entryPoints: ["src/index.ts", "src/openui.tsx"],
  outdir: "dist",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  jsx: "automatic",
  splitting: true,
  external: ["react", "react-dom", "react/jsx-runtime", "@horizonloop/ui", "@a2ui/*", "@openuidev/*", "zod", "zod/*", "lucide-react"],
  legalComments: "none",
  logLevel: "info",
});
mkdirSync("dist", { recursive: true });
copyFileSync("../../a2ui/catalog.json", "dist/catalog.json");
