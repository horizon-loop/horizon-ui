/* OpenUI Lang conformance, program level (spec/language.md, Appendix B; details in openui/spec-1.0/README.md): load a
 * fixture folder's library.json, parse a case batch or streamed, summarize the result as the canonical JSON and compare it
 * with expected.json. scripts/openui-fixtures.ts writes HorizonUI's expected.json with it, and
 * tests/openui/conformance.test.ts runs every case of openui/spec-1.0 and openui/fixtures through it.
 *
 * The summary and comparison follow OpenUI's reference runner, packages/lang-core/src/__tests__/conformance.test.ts at
 * the commit in openui/UPSTREAM.json (MIT, Copyright (c) Thesys Inc.). The library is rebuilt from library.json alone, as
 * every port loads it: each component's prop keys, with the reactive mark on the props whose signature prints
 * `$binding<…>`. */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import * as z from "zod/v4";
import {
  createLibrary, createParser, createStore, createStreamingParser, defineComponent, evaluate, evaluateRoot, markReactive,
  mergeStatements, parseStructuredRules, validate,
  type EvaluationContext, type Library, type LibraryJSONSchema, type OpenUIError, type ParseResult,
} from "@openuidev/lang-core";

type Dict = Record<string, unknown>;

/** A fixture folder's library.json (a lang-core LibrarySpec), ready to parse and evaluate with. */
export interface FixtureLibrary {
  root: string;
  schema: LibraryJSONSchema;
  library: Library;
  functions: Dict;
  actionParams: Record<string, string[]>;
}

/** The canonical result of Appendix B, plus `state` (the state defaults). */
export interface Canonical {
  root: unknown;
  errors: { code: string; statementId?: string }[];
  unresolved: string[];
  orphans: string[];
  incomplete: boolean;
  state: Dict;
}

/** Loads `library.json` from a fixture folder. `implementations` supplies its functions (they have no code in the file). */
export const loadLibrary = (dir: string, implementations: Record<string, (args: Dict) => unknown> = {}): FixtureLibrary =>
  libraryOf(readFileSync(join(dir, "library.json"), "utf8"), implementations);

/** The library a LibrarySpec's JSON text describes. */
export function libraryOf(text: string, implementations: Record<string, (args: Dict) => unknown> = {}): FixtureLibrary {
  const spec = JSON.parse(text) as {
    root: string;
    schema: LibraryJSONSchema & { $defs: Record<string, { properties?: Dict }> };
    components: Record<string, { signature: string; description: string }>;
  };
  const schema = spec.schema;
  const library: Library = {
    ...createLibrary({
      components: Object.entries(spec.components).map(([name, { signature, description }]) => {
        const bindable = new Set([...signature.matchAll(/(\w+)\??: \$binding</g)].map((m) => m[1]));
        const props = Object.keys(schema.$defs[name]?.properties ?? {}).map((key) => {
          const s = z.any();
          if (bindable.has(key)) markReactive(s);
          return [key, s];
        });
        return defineComponent({ name, description, props: z.object(Object.fromEntries(props)), component: null });
      }),
      root: spec.root,
    }),
    toJSONSchema: () => schema,
  };
  const functions = Object.fromEntries(Object.entries(schema.functions ?? {}).map(([name, f]) => [name, { ...f, fn: implementations[name] }]));
  const actionParams = Object.fromEntries(
    Object.entries(schema.actions ?? {}).map(([name, a]) => [name, Object.keys(a.params.properties ?? {})]),
  );
  return { root: spec.root, schema, library, functions, actionParams };
}

export const parseProgram = (lib: FixtureLibrary, text: string): ParseResult => createParser(lib.schema, lib.root).parse(text);

/** Pushes each chunk, then ends the stream (language.md, section 4). */
export function parseStream(lib: FixtureLibrary, chunks: string[]): ParseResult {
  const parser = createStreamingParser(lib.schema, lib.root);
  chunks.forEach((chunk, i) => parser.push(chunk, i === chunks.length - 1));
  return parser.getResult(true);
}

const json = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const same = (a: unknown, b: unknown) => isDeepStrictEqual(json(a), json(b));

type Ev = (ast: unknown) => unknown;

function summarizeAction(lib: FixtureLibrary, s: Dict, ev: Ev): Dict {
  switch (s.type) {
    case "continue_conversation": return { action: "ToAssistant", args: s.context == null ? [s.message] : [s.message, s.context] };
    case "open_url": return { action: "OpenUrl", args: [s.url] };
    case "set": return { action: "Set", args: [s.target, ev(s.valueAST) ?? null] };
    case "reset": return { action: "Reset", args: s.targets };
    case "run": return { action: "Run", args: [s.statementId] };
    default: {
      const params = (s.params as Dict) ?? {};
      const keys = lib.actionParams[s.name as string] ?? Object.keys(params);
      return { action: s.name, args: keys.map((k) => summarize(lib, params[k], ev)) };
    }
  }
}

/** The tree summary: `{ type, props }` per component, null props left out, actions and bindings in their Appendix B form. */
function summarize(lib: FixtureLibrary, v: unknown, ev: Ev): unknown {
  if (v == null || typeof v !== "object") return v ?? null;
  if (Array.isArray(v)) return v.map((x) => summarize(lib, x, ev));
  const o = v as Dict;
  if (o.type === "element") {
    const props = Object.entries(o.props as Dict).map(([k, pv]) => [k, summarize(lib, pv, ev)]).filter(([, s]) => s !== null);
    return { type: o.typeName, props: Object.fromEntries(props) };
  }
  if (Array.isArray(o.steps)) return { actions: (o.steps as Dict[]).map((s) => summarizeAction(lib, s, ev)) };
  if (o.__reactive === "assign") return { $binding: o.target };
  return Object.fromEntries(Object.entries(o).map(([k, pv]) => [k, summarize(lib, pv, ev)]));
}

/** The canonical result at stream end: no query has returned yet, so a query reads its defaults and a mutation is idle. */
export function canonical(lib: FixtureLibrary, result: ParseResult): Canonical {
  const store = createStore();
  store.initialize(result.stateDeclarations ?? {}, {});
  const ctx: EvaluationContext = {
    getState: (name) => store.get(name) ?? null,
    resolveRef: (name) => {
      const q = result.queryStatements.find((s) => s.statementId === name);
      if (q) return q.defaultsAST ? evaluate(q.defaultsAST, ctx) : null;
      return result.mutationStatements.some((s) => s.statementId === name) ? { status: "idle", data: null, error: null } : null;
    },
    functions: lib.functions as EvaluationContext["functions"],
    actions: lib.schema.actions,
  };
  const runtimeErrors: OpenUIError[] = [];
  const tree = evaluateRoot(result, { ctx, library: lib.library, store, errors: runtimeErrors });
  const errors = [...result.meta.errors, ...runtimeErrors].map(({ code, statementId }) => (statementId === undefined ? { code } : { code, statementId }));
  return json({
    root: summarize(lib, tree, (ast) => evaluate(ast as never, ctx)),
    errors,
    unresolved: result.meta.unresolved,
    orphans: result.meta.orphaned,
    incomplete: result.meta.incomplete,
    state: result.stateDeclarations ?? {},
  });
}

/** Each expected entry claims its own actual entry that agrees on the keys it lists (entries listing more keys first), so an
 * `errors` entry without `statementId` matches any statement. */
function claims(expected: Dict[], actual: object[]): boolean {
  const pool = [...actual] as Dict[];
  return [...expected]
    .sort((a, b) => Object.keys(b).length - Object.keys(a).length)
    .every((e) => {
      const i = pool.findIndex((a) => Object.entries(e).every(([k, v]) => same(v, a[k] ?? null)));
      return i !== -1 && pool.splice(i, 1).length === 1;
    });
}

const asSet = (xs: unknown) => (Array.isArray(xs) ? [...new Set(xs)].sort() : xs);
const COMPARE: Record<string, (want: unknown, got: unknown) => boolean> = {
  root: same,
  errors: (w, g) => (w as Dict[]).length === (g as Dict[]).length && claims(w as Dict[], g as Dict[]),
  unresolved: (w, g) => same(asSet(w), asSet(g)),
  orphans: (w, g) => same(asSet(w), asSet(g)),
  incomplete: same,
  state: same,
  statements: same,
};
const OPTIONAL = new Set(["state", "statements"]);

/** The differences between expected.json and an actual result, as lines; empty when they agree. */
export function compare(expected: Dict, actual: Dict): string[] {
  return Object.entries(COMPARE)
    .filter(([k, ok]) => (k in expected || !OPTIONAL.has(k)) && !ok(expected[k], actual[k]))
    .map(([k]) => `${k}: expected ${JSON.stringify(expected[k])}, got ${JSON.stringify(actual[k])}`);
}

const dirs = (path: string) => readdirSync(path, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();

/** Every case of a fixture folder, as `<area>/<case>`. */
export const cases = (root: string): string[] => dirs(root).flatMap((area) => dirs(join(root, area)).map((name) => `${area}/${name}`));

/** Runs one case at program level: program, streamed (streamed and batch must both match), editing or validation. Returns
 * the differences; empty when the case passes. */
export function runCase(lib: FixtureLibrary, dir: string): string[] {
  const file = (name: string) => (existsSync(join(dir, name)) ? readFileSync(join(dir, name), "utf8") : undefined);
  const validation = file("validation.json");
  if (validation) {
    const { cases: checks } = JSON.parse(validation) as { cases: { rules: unknown; value: unknown; valid: boolean }[] };
    return checks.flatMap(({ rules, value, valid }, i) => {
      const error = validate(value, parseStructuredRules(rules));
      return (error === undefined) === valid ? [] : [`case ${i} ${JSON.stringify(rules)} ${JSON.stringify(value)}: got ${JSON.stringify(error)}`];
    });
  }
  const expected = JSON.parse(file("expected.json")!) as Dict;
  const chunks = file("chunks.json");
  if (chunks) {
    const parts = JSON.parse(chunks) as string[];
    return [
      ...compare(expected, { ...canonical(lib, parseStream(lib, parts)) }).map((d) => `streamed ${d}`),
      ...compare(expected, { ...canonical(lib, parseProgram(lib, parts.join(""))) }).map((d) => `batch ${d}`),
    ];
  }
  const input = file("input.oui")!;
  const patch = file("patch.oui");
  if (patch === undefined) return compare(expected, { ...canonical(lib, parseProgram(lib, input)) });
  const merged = mergeStatements(input, patch);
  const statements = merged.split("\n").flatMap((l) => /^(\$?\w+)\s*=(?!=)/.exec(l)?.[1] ?? []);
  return compare(expected, { ...canonical(lib, parseProgram(lib, merged)), statements });
}
