import { existsSync, readdirSync, readFileSync } from "node:fs";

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
