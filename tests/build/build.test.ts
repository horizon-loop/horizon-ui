import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";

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

// What an app loads for an entry: the file and the chunks it imports, transitively, gzipped.
function loadedGzip(entry: string): number {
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
  return [...seen].reduce((n, f) => n + gzipSync(readFileSync(f)).length, 0);
}

test("@horizonloop/ui/agent is its own client entry in the export map", () => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  expect(pkg.exports["./agent"]).toEqual({ types: "./dist/types/agent/index.d.ts", import: "./dist/agent.js" });
  expect(readFileSync("dist/agent.js", "utf8").startsWith('"use client";')).toBe(true);
  expect(existsSync("dist/types/agent/index.d.ts")).toBe(true);
});

test("the bridge stays out of the root entry, which grows by at most 2.5 KB gzip for the registration hooks", () => {
  // 154,366 bytes: dist/client.js and its chunks at 0.4.13, before the bridge. Components hand the bridge raw facts
  // (src/lib/useAgentNode.ts); the actions are in dist/agent.js. 33 kinds register, about 2.2 KB.
  expect(loadedGzip("dist/client.js")).toBeLessThanOrEqual(154_366 + 2.5 * 1024);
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
