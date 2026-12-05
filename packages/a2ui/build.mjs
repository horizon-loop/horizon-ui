import { build } from "esbuild";
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { REACT_GLOBALS, browserBundle, writeIntegrity } from "../../scripts/browser-bundle.mjs";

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

/* For pages with no bundler: dist/browser/a2ui.global.js sets window.HorizonA2UI, on the React and HorizonUI globals of
 * @horizonloop/ui's react.global.js and horizon-ui.global.js. The A2UI renderer and zod are bundled in. */
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
await browserBundle({
  entry: "src/index.ts",
  outfile: "dist/browser/a2ui.global.js",
  globalName: "HorizonA2UI",
  globals: { ...REACT_GLOBALS, "@horizonloop/ui": "window.HorizonUI" },
  banner: `@horizonloop/a2ui ${version} (Apache-2.0, HorizonLoop SRL): window.HorizonA2UI. Load react.global.js and horizon-ui.global.js of @horizonloop/ui ${version} first.`,
});
writeIntegrity("dist/browser");