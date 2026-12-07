/* What is wrong with a component's prop, read from the catalog's zod schema (compiled by @a2ui/web_core), worded for the
 * agent that sent it. Used by @horizonloop/mcp's validate_a2ui and @horizonloop/a2ui-agent's validate().
 *
 * Zod's own report misleads on the catalog's value-or-binding unions: a plain object fails the binding branch's
 * refinement ("Either '@path' or 'path' must be provided") and zod reports that branch alone, hiding the real fault in
 * the object branch. So a failing union is explained by the branch the value's shape matches; a union of literals is one
 * line ("expected one of 0, 1, 2, got 5"); objects and arrays are explained field by field. */

/** A catalog as these functions read it: components by name, each with the zod schema of its props. */
export interface PropCatalog {
  components: ReadonlyMap<string, { schema: unknown }>;
}

/** One fault in a prop's value: its JSON Pointer, and what the catalog expects there. */
export interface PropIssue {
  path: string;
  message: string;
}

/** Just the parts of a zod 3 schema this reads; the catalog's schemas come from @a2ui/web_core's own zod. Exported (with
 * the helpers below) for check.ts, not from the package. */
export interface ZodLike {
  _def: {
    typeName: string;
    innerType?: ZodLike;
    schema?: ZodLike;
    out?: ZodLike;
    options?: ZodLike[];
    type?: ZodLike;
    value?: unknown;
    values?: unknown[];
    unknownKeys?: string;
  };
  shape?: Record<string, ZodLike>;
  safeParse(value: unknown): { success: true } | { success: false; error: { issues: ZodIssue[] } };
}

interface ZodIssue {
  code: string;
  path: (string | number)[];
  message: string;
  expected?: unknown;
  received?: unknown;
  options?: unknown[];
  keys?: string[];
  unionErrors?: { issues: ZodIssue[] }[];
}

export const isPlainObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
export const show = (v: unknown) => (v === undefined ? "nothing" : JSON.stringify(v)?.slice(0, 80) ?? String(v));
export const pointer = (base: string, key: string | number) => `${base}/${String(key).replace(/~/g, "~0").replace(/\//g, "~1")}`;

/** A component's props: its catalog schema is a zod object. */
function propSchemas(catalog: PropCatalog, component: string): Record<string, ZodLike> | undefined {
  return (catalog.components.get(component)?.schema as ZodLike | undefined)?.shape;
}

/** The props a catalog component takes; undefined when the catalog has no such component. */
export function catalogPropNames(catalog: PropCatalog, component: string): string[] | undefined {
  const shape = propSchemas(catalog, component);
  return shape && Object.keys(shape);
}

/** Every fault in `value` given as prop `prop` of `component`, each with its JSON Pointer under `path` and what the
 * catalog expects there (`expected one of "low", "medium", "high", got "extreme"`). A plain object given to a
 * value-or-binding prop is judged by the branch its keys match. Empty when the value is valid; undefined when the
 * catalog has no such component or prop. */
export function explainProp(catalog: PropCatalog, component: string, prop: string, value: unknown, path = ""): PropIssue[] | undefined {
  const shape = propSchemas(catalog, component);
  return shape && Object.hasOwn(shape, prop) ? explainValue(shape[prop], value, path) : undefined;
}

/** A value prop `prop` of `component` accepts, to stand in for a faulty one while the rest of a payload is checked:
 * undefined when the prop may be left out (or nothing simple fits), else a data binding where it takes one, else the
 * simplest value of its type. */
export function standInProp(catalog: PropCatalog, component: string, prop: string): unknown {
  const shape = propSchemas(catalog, component);
  return shape && Object.hasOwn(shape, prop) ? standInValue(shape[prop]) : undefined;
}

/** The schema under its wrappers: optional, default, nullable, refinements and pipelines (their output side). */
export function unwrap(s: ZodLike): ZodLike {
  for (;;) {
    const d = s._def;
    const inner = d.innerType ?? (d.typeName === "ZodEffects" ? d.schema : d.typeName === "ZodPipeline" ? d.out : undefined);
    if (!inner) return s;
    s = inner;
  }
}

/** The literal values of a union made only of literals (a catalog `enum` of numbers), else undefined. */
function literals(options: ZodLike[]): unknown[] | undefined {
  const values = options.map(unwrap).map((o) => (o._def.typeName === "ZodLiteral" ? [o._def.value] : o._def.typeName === "ZodEnum" ? o._def.values : undefined));
  return values.every(Boolean) ? values.flat() : undefined;
}

/** Whether a branch could take this kind of value at all. */
function kindMatches(branch: ZodLike, value: unknown): boolean {
  const t = branch._def.typeName;
  switch (typeof value) {
    case "string": return t === "ZodString" || t === "ZodEnum" || (t === "ZodLiteral" && typeof branch._def.value === "string");
    case "number": return t === "ZodNumber" || (t === "ZodLiteral" && typeof branch._def.value === "number");
    case "boolean": return t === "ZodBoolean" || (t === "ZodLiteral" && typeof branch._def.value === "boolean");
    default: return Array.isArray(value) ? t === "ZodArray" || t === "ZodTuple" : isPlainObject(value) && (t === "ZodObject" || t === "ZodRecord");
  }
}

/** The one union branch the value is meant for: for an object, the branch that knows most of its keys (so
 * `{tool, risk}` goes to the action object, `{path}` to the binding); otherwise the one branch of its kind. */
function branchFor(options: ZodLike[], value: unknown): ZodLike | undefined {
  const candidates = options.filter((o) => kindMatches(unwrap(o), value));
  if (!isPlainObject(value)) return candidates.length === 1 ? candidates[0] : undefined;
  const keys = Object.keys(value);
  const scored = candidates.map((o) => ({ o, score: keys.filter((k) => k in (unwrap(o).shape ?? {})).length }));
  const best = Math.max(0, ...scored.map((s) => s.score));
  const top = scored.filter((s) => s.score === best);
  return best > 0 && top.length === 1 ? top[0].o : candidates.length === 1 ? candidates[0] : undefined;
}

/** Every issue with `value` against `schema`, under `path`. Empty when the value is valid. */
export function explainValue(schema: ZodLike, value: unknown, path: string): PropIssue[] {
  const result = schema.safeParse(value);
  if (result.success) return [];
  // Missing: every union branch would say so in its own type.
  if (value === undefined) return [{ path, message: "required" }];
  const s = unwrap(schema);
  const d = s._def;
  let found: PropIssue[] = [];
  if (d.typeName === "ZodUnion" && d.options) {
    const values = literals(d.options);
    if (values) return [{ path, message: `expected one of ${values.map(show).join(", ")}, got ${show(value)}` }];
    const branch = branchFor(d.options, value);
    if (branch) found = explainValue(branch, value, path);
  } else if (d.typeName === "ZodEnum" && d.values) {
    return [{ path, message: `expected one of ${d.values.map(show).join(", ")}, got ${show(value)}` }];
  } else if (d.typeName === "ZodObject" && s.shape && isPlainObject(value)) {
    for (const [key, field] of Object.entries(s.shape)) found.push(...explainValue(field, value[key], pointer(path, key)));
    const unknown = Object.keys(value).filter((k) => !(k in s.shape!));
    if (d.unknownKeys === "strict" && unknown.length) {
      found.push({ path, message: `${unknown.map((k) => `"${k}"`).join(", ")} ${unknown.length === 1 ? "is not a key" : "are not keys"} here; allowed: ${Object.keys(s.shape).join(", ")}` });
    }
  } else if (d.typeName === "ZodArray" && d.type && Array.isArray(value)) {
    value.forEach((item, i) => found.push(...explainValue(d.type!, item, pointer(path, i))));
  }
  // Nothing more precise (a refinement on the whole value, a length limit, a type mismatch): zod's own issues.
  return found.length ? found : describe(result.error.issues, path);
}

/** Zod issues in the same words: literal alternatives merged, a missing value as "required". */
function describe(issues: ZodIssue[], base: string): PropIssue[] {
  const out: PropIssue[] = [];
  const literalsAt = new Map<string, { expected: unknown[]; received: unknown }>();
  const visit = (issue: ZodIssue) => {
    const path = issue.path.reduce<string>((p, k) => pointer(p, k), base);
    switch (issue.code) {
      case "invalid_union":
        issue.unionErrors?.forEach((e) => e.issues.forEach(visit));
        return;
      case "invalid_literal": {
        const entry = literalsAt.get(path) ?? { expected: [], received: issue.received };
        entry.expected.push(issue.expected);
        literalsAt.set(path, entry);
        return;
      }
      case "invalid_enum_value":
        out.push({ path, message: `expected one of ${(issue.options ?? []).map(show).join(", ")}, got ${show(issue.received)}` });
        return;
      case "invalid_type":
        out.push({ path, message: issue.received === "undefined" ? `required (${issue.expected})` : `expected ${issue.expected}, got ${issue.received}` });
        return;
      case "unrecognized_keys":
        out.push({ path, message: `${(issue.keys ?? []).map((k) => `"${k}"`).join(", ")} ${issue.keys?.length === 1 ? "is not a key" : "are not keys"} here` });
        return;
      default:
        out.push({ path, message: issue.message });
    }
  };
  issues.forEach(visit);
  for (const [path, { expected, received }] of literalsAt) {
    out.push({ path, message: `expected ${expected.length === 1 ? "" : "one of "}${expected.map(show).join(", ")}, got ${show(received)}` });
  }
  // A union reports the same issue once per branch.
  const seen = new Set<string>();
  return out.filter((i) => !seen.has(`${i.path}|${i.message}`) && seen.add(`${i.path}|${i.message}`));
}

/** A value `schema` accepts: undefined when the value may be left out, else a data binding where the prop takes one,
 * else the simplest value of its type. Undefined when nothing simple fits. */
export function standInValue(schema: ZodLike): unknown {
  const ok = (v: unknown) => schema.safeParse(v).success;
  if (ok(undefined)) return undefined;
  for (const v of [{ path: "/" }, "", 0, false, []]) if (ok(v)) return v;
  const s = unwrap(schema);
  const d = s._def;
  const candidates = d.typeName === "ZodUnion" ? (d.options ?? []).map(standInValue)
    : d.typeName === "ZodLiteral" ? [d.value]
    : d.typeName === "ZodEnum" ? [d.values?.[0]]
    : d.typeName === "ZodObject" && s.shape ? [Object.fromEntries(Object.entries(s.shape).map(([k, f]) => [k, standInValue(f)]).filter(([, v]) => v !== undefined))]
    : [];
  return candidates.find((v) => v !== undefined && ok(v));
}
