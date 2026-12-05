/* Browser bundles for pages with no bundler: one IIFE per package that sets a window global, served from npm's CDNs
 * (jsDelivr, unpkg). React comes from window.React and window.ReactDOM (react.global.js sets both), so every bundle on a
 * page shares one React. Each bundle's third-party licences go in a <name>.LICENSES.txt beside it, read from the
 * packages esbuild bundled, and integrity.json lists every file's SRI hash for <script integrity>. */
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

/** Modules that resolve to a global the page already has, mapped to the expression that reads it. */
export const REACT_GLOBALS = {
  react: "window.React",
  "react-dom": "window.ReactDOM",
  "react-dom/client": "window.ReactDOM",
  // react.js sets window.ReactJSXRuntime; a page with a React of its own may not, so fall back to createElement.
  "react/jsx-runtime":
    "window.ReactJSXRuntime || (function (R) { function jsx(type, props, key) { return R.createElement(type, key === undefined ? props : Object.assign({}, props, { key: key })); } return { Fragment: R.Fragment, jsx: jsx, jsxs: jsx }; })(window.React)",
};

const globalsPlugin = (globals) => {
  const names = Object.keys(globals);
  const filter = new RegExp(`^(${names.map((name) => name.replace(/[/.]/g, "\\$&")).join("|")})$`);
  return {
    name: "globals",
    setup(b) {
      b.onResolve({ filter }, (args) => ({ path: args.path, namespace: "global" }));
      b.onLoad({ filter: /.*/, namespace: "global" }, (args) => {
        const expression = globals[args.path];
        // A global missing at load names the script tag it needs, instead of failing later inside a component.
        return { contents: `var g = ${expression}; if (!g) throw new Error("${args.path} is not on the page: load react.global.js first (and horizon-ui.global.js for @horizonloop/ui)"); module.exports = g;`, loader: "js" };
      });
    },
  };
};

/** The package a bundled file belongs to: its node_modules folder, or null for the package's own sources. */
const packageRoot = (file) => {
  const parts = file.split("/");
  const at = parts.lastIndexOf("node_modules");
  if (at < 0) return null;
  const length = parts[at + 1].startsWith("@") ? 3 : 2;
  return parts.slice(0, at + length).join("/");
};

const LICENCE_FILE = /^(licen[cs]e|copying|notice)(\.|-|$)/i;

/** Every bundled package with its licence text, sorted by name. */
const licences = (metafile, cwd) => {
  const roots = new Set();
  for (const input of Object.keys(metafile.inputs)) {
    const root = packageRoot(resolve(cwd, input.replace(/^[a-z-]+:/, "")));
    if (root) roots.add(root);
  }
  const seen = new Map();
  for (const root of roots) {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    const key = `${pkg.name}@${pkg.version}`;
    if (seen.has(key)) continue;
    const texts = readdirSync(root).filter((file) => LICENCE_FILE.test(file)).sort().map((file) => readFileSync(join(root, file), "utf8").trim());
    // A few packages (react-remove-scroll-bar) ship no licence file: name the licence and author from package.json.
    if (texts.length === 0) {
      if (!pkg.license) throw new Error(`${key} (${relative(cwd, root)}) names no licence`);
      const author = typeof pkg.author === "string" ? pkg.author : pkg.author?.name;
      texts.push(`${pkg.license} licence, per its package.json${author ? `; author: ${author}` : ""}. The package ships no licence file.`);
    }
    seen.set(key, { key, license: pkg.license ?? "see text", texts });
  }
  return [...seen.values()].sort((a, b) => a.key.localeCompare(b.key));
};

/**
 * Builds `entry` as a minified IIFE at `outfile` that sets `window[globalName]` (when given), with `globals` mapping
 * modules to window globals, and writes the bundled packages' licences beside it.
 */
export async function browserBundle({ entry, outfile, globalName, globals = {}, banner, cwd = process.cwd() }) {
  mkdirSync(dirname(outfile), { recursive: true });
  const licencesFile = outfile.replace(/\.js$/, ".LICENSES.txt");
  const result = await build({
    entryPoints: [entry],
    outfile,
    bundle: true,
    format: "iife",
    globalName,
    platform: "browser",
    target: "es2022",
    jsx: "automatic",
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: Object.keys(globals).length ? [globalsPlugin(globals)] : [],
    banner: { js: `/*! ${banner} Third-party licences: ${licencesFile.split("/").pop()} */` },
    // `var X = (() => …)()` is a window property in a classic script only; set it explicitly for module scripts too.
    footer: globalName ? { js: `window.${globalName}=${globalName};` } : undefined,
    legalComments: "eof",
    metafile: true,
    logLevel: "info",
  });
  const list = licences(result.metafile, cwd);
  writeFileSync(
    licencesFile,
    `Third-party software bundled in ${outfile.split("/").pop()}:\n\n` +
      list.map(({ key, license, texts }) => `== ${key} (${license})\n\n${texts.join("\n\n")}\n`).join("\n"),
  );
  if (!existsSync(outfile)) throw new Error(`${outfile} was not written`);
}

/** dist/browser/integrity.json: `sha384-…` for every file under `dir` (scripts, CSS, fonts), by path relative to it. */
export function writeIntegrity(dir) {
  const files = {};
  const walk = (at) => {
    for (const name of readdirSync(at).sort()) {
      const path = join(at, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(js|css|woff2)$/.test(name)) files[relative(dir, path)] = `sha384-${createHash("sha384").update(readFileSync(path)).digest("base64")}`;
    }
  };
  walk(dir);
  writeFileSync(join(dir, "integrity.json"), `${JSON.stringify(files, null, 2)}\n`);
}
