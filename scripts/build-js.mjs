import { build } from "esbuild";
import { readFileSync, rmSync, writeFileSync } from "node:fs";

/* Two entries sharing chunks: dist/client.js (src/index.ts, the whole API) under "use client", and dist/shared.js
 * (src/shared.ts) with the exports that run anywhere. dist/behaviors.js (src/behaviors.ts, @horizonloop/ui/behaviors) is
 * built apart, under "use client": the hooks are small, and splitting them out of client.js would cost the root entry
 * more in chunk overhead than the copy costs. useAgentNode's contexts sit on globalThis, so both copies share them. dist/agent.js (src/agent/index.ts, @horizonloop/ui/agent: the agent
 * bridge, which touches the DOM) is built apart, under "use client" too, and takes components from "@horizonloop/ui", so it
 * splits nothing out of client.js and an app that never imports it loads none of it. dist/index.js takes those from shared.js and the rest from
 * client.js, so React Server Components get client references for the components and the real `cn`, `Icons` and
 * friends. Bundlers without Server Components ignore the directive. */
for (const old of ["dist/index.js", "dist/client.js", "dist/shared.js", "dist/agent.js", "dist/behaviors.js", "dist/chunks"]) rmSync(old, { recursive: true, force: true });
const result = await build({
  entryPoints: { client: "src/index.ts", shared: "src/shared.ts" },
  outdir: "dist",
  chunkNames: "chunks/[name]-[hash]",
  splitting: true,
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

const exportsOf = (file) => result.metafile.outputs[file].exports;
const all = exportsOf("dist/client.js");
const shared = exportsOf("dist/shared.js");
const stray = shared.filter((name) => !all.includes(name));
if (stray.length) throw new Error(`src/shared.ts exports ${stray.join(", ")}, missing from src/index.ts`);

writeFileSync("dist/client.js", `"use client";\n${readFileSync("dist/client.js", "utf8")}`);
const list = (names) => names.map((n) => `  ${n},`).join("\n");
writeFileSync(
  "dist/index.js",
  `export {\n${list(shared)}\n} from "./shared.js";\nexport {\n${list(all.filter((n) => !shared.includes(n)))}\n} from "./client.js";\n`,
);
await build({
  entryPoints: { behaviors: "src/behaviors.ts" },
  outdir: "dist",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  jsx: "automatic",
  external: ["react", "react-dom", "react/jsx-runtime"],
  legalComments: "none",
  banner: { js: '"use client";' },
  logLevel: "info",
});
await build({
  entryPoints: { agent: "src/agent/index.ts" },
  outdir: "dist",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  jsx: "automatic",
  external: ["@horizonloop/ui", "react", "react-dom", "react/jsx-runtime"],
  legalComments: "none",
  banner: { js: '"use client";' },
  logLevel: "info",
});
// dist/meta.json lists every bundled input (kept for inspecting bundle size). The runtime dependencies are external (R98) and listed in THIRD_PARTY_NOTICES.md by hand.
writeFileSync("dist/meta.json", JSON.stringify(result.metafile));
