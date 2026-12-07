/* @horizonloop/ui for pages with no bundler, in dist/browser/:
 *   react.global.js       window.React, window.ReactDOM (with createRoot), window.ReactJSXRuntime
 *   horizon-ui.global.js  window.HorizonUI, on react.global.js's React
 *   horizon-ui-agent.global.js  window.HorizonUIAgent: the agent bridge (createAgent); works with horizon-ui.global.js
 *                         because components find a bridge by Symbol.for, not through a shared module
 *   horizon-ui.css        the stylesheet with its fonts as files in fonts/, for a Content Security Policy without data:
 *   integrity.json        each file's SRI hash
 * dist/horizon-ui.css (fonts inline) works there too where the policy allows data: fonts. @horizonloop/a2ui's build adds
 * a2ui.global.js (window.HorizonA2UI) on the same globals. Runs after `npm run css`. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { REACT_GLOBALS, browserBundle, writeIntegrity } from "./browser-bundle.mjs";

const version = (name) => JSON.parse(readFileSync(name === "." ? "package.json" : `node_modules/${name}/package.json`, "utf8")).version;

await browserBundle({
  entry: "scripts/browser/react.mjs",
  outfile: "dist/browser/react.global.js",
  banner: `React ${version("react")} and React DOM ${version("react-dom")} (MIT, Meta Platforms), production builds: window.React, window.ReactDOM, window.ReactJSXRuntime.`,
});
await browserBundle({
  entry: "src/index.ts",
  outfile: "dist/browser/horizon-ui.global.js",
  globalName: "HorizonUI",
  globals: REACT_GLOBALS,
  banner: `@horizonloop/ui ${version(".")} (Apache-2.0, HorizonLoop SRL): window.HorizonUI. Load react.global.js first, and horizon-ui.css.`,
});

await browserBundle({
  entry: "src/agent/index.ts",
  outfile: "dist/browser/horizon-ui-agent.global.js",
  globalName: "HorizonUIAgent",
  // AgentConfirm takes PermissionPrompt from horizon-ui.global.js, which loads first.
  globals: { ...REACT_GLOBALS, "@horizonloop/ui": "window.HorizonUI" },
  banner: `@horizonloop/ui/agent ${version(".")} (Apache-2.0, HorizonLoop SRL): window.HorizonUIAgent, the agent bridge. Load horizon-ui.global.js first; pass createAgent()'s bridge to HorizonUI.HorizonProvider's agent prop.`,
});

/* The fonts out of the data: URIs, named by family and subset (the latin-ext subset's range starts at U+0100). */
mkdirSync("dist/browser/fonts", { recursive: true });
const fonts = [];
const css = readFileSync("dist/horizon-ui.css", "utf8").replace(/@font-face\s*{[^}]*}/g, (face) => {
  const family = /font-family:\s*"([^"]+)"/.exec(face)?.[1];
  const data = /url\(data:font\/woff2;base64,([^)]+)\)/.exec(face)?.[1];
  if (!family || !data) return face;
  const subset = /unicode-range:\s*U\+0100/.test(face) ? "latin-ext" : "latin";
  const file = `${family.toLowerCase().replace(/ variable$/, "").replace(/\s+/g, "-")}-${subset}.woff2`;
  writeFileSync(`dist/browser/fonts/${file}`, Buffer.from(data, "base64"));
  fonts.push(file);
  return face.replace(/url\(data:font\/woff2;base64,[^)]+\)/, `url(fonts/${file})`);
});
if (fonts.length !== 4) throw new Error(`expected 4 embedded font faces in dist/horizon-ui.css, found ${fonts.length}`);
writeFileSync("dist/browser/horizon-ui.css", css);
console.log(`browser: horizon-ui.css with ${fonts.join(", ")}`);
writeIntegrity("dist/browser");
