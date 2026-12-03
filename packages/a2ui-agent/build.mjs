import { build } from "esbuild";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const catalogJson = fileURLToPath(new URL("../../a2ui/catalog.json", import.meta.url));

/* Two ESM entry points for Node. The catalog JSON is inlined from the repo's source of truth; the renderer packages the
 * validator runs on stay external (dependencies). dist/ starts empty: split chunks get new hashed names each build, and
 * stale ones would ship in the package. */
rmSync("dist", { recursive: true, force: true });
await build({
  entryPoints: ["src/index.ts", "src/cli.ts"],
  outdir: "dist",
  bundle: true,
  format: "esm",
  platform: "node",
  target: "node20",
  splitting: true,
  legalComments: "none",
  logLevel: "info",
  plugins: [{
    name: "catalog-and-externals",
    setup(b) {
      b.onResolve({ filter: /^@horizonloop\/a2ui\/catalog\.json$/ }, () => ({ path: catalogJson }));
      b.onResolve({ filter: /^(@horizonloop\/a2ui|@a2ui\/.*)$/ }, (args) => ({ path: args.path, external: true }));
    },
  }],
});
