import { build } from "esbuild";
import { writeFileSync } from "node:fs";

const result = await build({
  entryPoints: ["src/index.ts"],
  outfile: "dist/index.js",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  jsx: "automatic",
  external: ["react", "react-dom", "react/jsx-runtime", "react-dom/client", "radix-ui", "lucide-react", "clsx", "tailwind-merge"],
  legalComments: "none",
  metafile: true,
  logLevel: "info",
});
// dist/meta.json lists every bundled input (kept for inspecting bundle size). The runtime dependencies are external (R98) and listed in THIRD_PARTY_NOTICES.md by hand.
writeFileSync("dist/meta.json", JSON.stringify(result.metafile));
