import { existsSync, readFileSync } from "node:fs";

// dist is built once by tests/global-setup.ts.

test("library artifacts exist", () => {
  expect(existsSync("dist/index.js")).toBe(true);
  expect(existsSync("dist/horizon-ui.css")).toBe(true);
  expect(existsSync("dist/types/index.d.ts")).toBe(true);
});

test("react and the runtime dependencies are external (R98)", () => {
  const js = readFileSync("dist/index.js", "utf8");
  for (const dep of ["react", "radix-ui", "lucide-react", "clsx", "tailwind-merge"]) expect(js, dep).toMatch(new RegExp(`from\\s*["']${dep}["']`));
  expect(js).not.toMatch(/from\s*["']@radix-ui\//);
});
