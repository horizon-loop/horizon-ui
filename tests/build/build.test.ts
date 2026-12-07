import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import { cleanup, render } from "@testing-library/react";
import { createElement, useRef } from "react";
import { HorizonProvider } from "../../src";
import { createAgent } from "../../src/agent";

// dist is built once by tests/global-setup.ts.

test("library artifacts exist", () => {
  expect(existsSync("dist/index.js")).toBe(true);
  expect(existsSync("dist/horizon-ui.css")).toBe(true);
  expect(existsSync("dist/types/index.d.ts")).toBe(true);
});

const esm = () => ["dist/index.js", "dist/client.js", "dist/shared.js", ...readdirSync("dist/chunks").map((f) => `dist/chunks/${f}`)];

test("react and the runtime dependencies are external (R98)", () => {
  const js = esm().map((f) => readFileSync(f, "utf8")).join("\n");
  for (const dep of ["react", "radix-ui", "lucide-react", "clsx", "tailwind-merge"]) expect(js, dep).toMatch(new RegExp(`from\\s*["']${dep}["']`));
  expect(js).not.toMatch(/from\s*["']@radix-ui\//);
});

test("only client.js is a client boundary; index.js takes the server-safe exports from shared.js", () => {
  for (const f of esm()) expect(readFileSync(f, "utf8").startsWith('"use client";'), f).toBe(f === "dist/client.js");
  const from = (file: string) => readFileSync("dist/index.js", "utf8").match(new RegExp(`export \\{([^}]*)\\} from "\\./${file}"`))![1].split(",").map((s) => s.trim()).filter(Boolean);
  expect(from("shared.js")).toEqual(expect.arrayContaining(["cn", "Icons", "FileIcon", "highlight"]));
  expect(from("client.js")).toEqual(expect.arrayContaining(["Button", "HorizonProvider", "toast"]));
  expect(from("client.js")).not.toContain("cn");
});

// What an app loads for an entry: the file and the chunks it imports, transitively.
function loadedFiles(entry: string): string[] {
  const seen = new Set<string>();
  const visit = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    for (const m of readFileSync(file, "utf8").matchAll(/from\s*"\.\/(chunks\/[^"]+|\.\.\/chunks\/[^"]+|[^"/]+\.js)"/g)) {
      const rel = m[1].replace(/^\.\.\//, "");
      visit(rel.startsWith("chunks/") ? `dist/${rel}` : `${file.slice(0, file.lastIndexOf("/"))}/${rel}`);
    }
  };
  visit(entry);
  return [...seen];
}
const loadedGzip = (entry: string) => loadedFiles(entry).reduce((n, f) => n + gzipSync(readFileSync(f)).length, 0);

test("@horizonloop/ui/agent is its own client entry in the export map", () => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  expect(pkg.exports["./agent"]).toEqual({ types: "./dist/types/agent/index.d.ts", import: "./dist/agent.js" });
  expect(readFileSync("dist/agent.js", "utf8").startsWith('"use client";')).toBe(true);
  expect(existsSync("dist/types/agent/index.d.ts")).toBe(true);
});

test("@horizonloop/ui/behaviors is a client entry that shares the components' agent context", () => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  expect(pkg.exports["./behaviors"]).toEqual({ types: "./dist/types/behaviors.d.ts", import: "./dist/behaviors.js" });
  const js = readFileSync("dist/behaviors.js", "utf8");
  expect(js.startsWith('"use client";')).toBe(true);
  // Built apart, so client.js splits nothing out for it; both copies take the agent context from the same global symbol.
  expect(js).not.toMatch(/from "\.\/(chunks|client)/);
  for (const file of ["dist/behaviors.js", ...loadedFiles("dist/client.js")]) if (readFileSync(file, "utf8").includes("createContext(null)")) expect(readFileSync(file, "utf8"), file).toMatch(/Symbol\.for\("horizonui\.agent\.context"\)/);
  expect(js).toMatch(/Symbol\.for\("horizonui\.agent\.context"\)/);
  expect(existsSync("dist/types/behaviors.d.ts")).toBe(true);
});

test("a component built with dist/behaviors.js joins the bridge of the package's provider", async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false;
  const file = "../../dist/behaviors.js";
  const { useAgentNode } = (await import(/* @vite-ignore */ file)) as typeof import("../../src/behaviors");
  const agent = createAgent();
  function Thing() {
    const el = useRef<HTMLButtonElement>(null);
    useAgentNode(() => ({ kind: "Button", element: el, label: "Built apart" }));
    return createElement("button", { ref: el }, "Built apart");
  }
  render(createElement(HorizonProvider, { agent }, createElement(Thing)));
  await new Promise((r) => setTimeout(r, 0));
  expect(agent.snapshot()).toEqual([expect.objectContaining({ component: "Button", label: "Built apart" })]);
  cleanup();
});

test("the bridge stays out of the root entry, which grows by at most 3 KB gzip for the registration hooks", () => {
  // 154,366 bytes: dist/client.js and its chunks at 0.4.13, before the bridge. Components hand the bridge raw facts
  // (src/lib/useAgentNode.ts); the actions are in dist/agent.js. 39 kinds register (31 by default, 8 opt-in), about 2.9 KB.
  expect(loadedGzip("dist/client.js")).toBeLessThanOrEqual(154_366 + 3 * 1024);
  expect(readFileSync("dist/client.js", "utf8")).not.toMatch(/names nothing on the page/);
  expect(readFileSync("dist/client.js", "utf8")).not.toMatch(/from "\.\/agent\.js"/);
});

test("dist/agent.js stays under 14 KB gzip once an app's bundler minifies it [budget]", () => {
  // Built apart from client.js: it takes components from "@horizonloop/ui" and splits nothing out of the root entry.
  expect(readFileSync("dist/agent.js", "utf8")).toMatch(/from "@horizonloop\/ui"/);
  // esbuild runs in its own process: its JS API refuses jsdom's TextEncoder.
  const code = execFileSync("node_modules/.bin/esbuild", ["dist/agent.js", "--minify", "--format=esm", "--log-level=error"]);
  expect(gzipSync(code).length).toBeLessThan(14 * 1024);
});
