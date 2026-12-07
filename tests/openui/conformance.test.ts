/* OpenUI Lang conformance at program level (openui/README.md): OpenUI's own spec 1.0 cases and HorizonUI's, every case
 * through scripts/openui-conformance.ts, which follows OpenUI's reference runner. Also: openui/library.json and
 * openui/fixtures are what the generators write, and UPSTREAM.json names the lang-core that wrote them. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { COMPONENT_META } from "../../packages/a2ui/src/catalog.gen";
import { cases, loadLibrary, runCase } from "../../scripts/openui-conformance";
import { renderSpec, SPEC_PATH } from "../../scripts/openui-spec";
import { FIXTURES_DIR, staleFixtures } from "../../scripts/openui-fixtures";

const SPEC_CASES = "openui/spec-1.0";

const SUITES: { dir: string; functions: Record<string, (args: Record<string, unknown>) => unknown> }[] = [
  // spec-1.0's library has one function and no code for it (spec-1.0/README.md, "The test library"): the runner supplies it.
  { dir: SPEC_CASES, functions: { Upper: ({ text }) => String(text ?? "").toUpperCase() } },
  { dir: FIXTURES_DIR, functions: {} },
];

describe.each(SUITES)("$dir", ({ dir, functions }) => {
  const lib = loadLibrary(dir, functions);
  test.each(cases(dir))("%s", (id) => {
    expect(runCase(lib, join(dir, id))).toEqual([]);
  });
});

test("the suite holds every spec case and nine HorizonUI programs, each streamed three ways", () => {
  expect(cases(SPEC_CASES)).toHaveLength(59);
  expect(cases(FIXTURES_DIR).filter((id) => id.startsWith("program/"))).toHaveLength(9);
  expect(cases(FIXTURES_DIR).filter((id) => id.startsWith("streaming/"))).toHaveLength(27);
});

test("openui/library.json is horizonOpenUILibrary.toSpec() (run `npm run openui:spec`)", () => {
  expect(readFileSync(SPEC_PATH, "utf8")).toBe(renderSpec());
});

test("library.json marks every two-way prop bindable: the ports find them by `$binding<…>` in the signature", () => {
  const spec = JSON.parse(readFileSync(SPEC_PATH, "utf8")) as { components: Record<string, { signature: string }> };
  const unmarked = Object.entries(COMPONENT_META).flatMap(([name, meta]) =>
    meta.bound.filter((prop) => !new RegExp(`[(,\\s]${prop}\\??: \\$binding<`).test(spec.components[name].signature)).map((prop) => `${name}.${prop}`));
  expect(unmarked).toEqual([]);
});

test("openui/fixtures is what the A2UI fixtures convert to (run `npm run openui:fixtures`)", () => {
  expect(staleFixtures()).toEqual([]);
}, 60_000);

test("UPSTREAM.json names the installed lang-core, the one that wrote expected.json", () => {
  const upstream = JSON.parse(readFileSync("openui/UPSTREAM.json", "utf8")) as { langCore: string };
  const installed = JSON.parse(readFileSync("node_modules/@openuidev/lang-core/package.json", "utf8")) as { version: string };
  expect(upstream.langCore).toBe(installed.version);
});
