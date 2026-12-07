/* Validates what an agent sent with the renderer's own checks: @horizonloop/a2ui's processor with A2UI strict validation,
 * the same path scripts/a2ui-scenarios-check.ts takes. The processor stops at the first problem, so each fault is also
 * looked for on its own: every message's own fields (explainMessage), every component's props (explainProp), the tree
 * each message leaves (structureFaults), in one pass, which is what a repair turn needs. The same checks and words as the
 * MCP server's validate_a2ui. */
import { RELAXED_VALIDATION, STRICT_VALIDATION, type ProcessableMessagePayload } from "@a2ui/web_core";
import {
  catalogFor, createHorizonProcessor, explainMessage, explainProp, horizonBasicCatalog, horizonCatalog, repairMessage, standInProp,
  structureFaults, type PropCatalog,
} from "@horizonloop/a2ui";
import { catalog, isObject } from "./catalog";
import { typeOf } from "./prompt";

/** Errors per message; past it, one "and N more" error stands for the rest. */
const MAX_PER_MESSAGE = 20;

/** The renderer's catalogs; a surface naming another is checked against HorizonUI's (and told it is unknown). */
const CATALOGS = [horizonCatalog, horizonBasicCatalog];

/** A JSON Pointer as the dotted field a model reads: `/createSurface/catalogId` → `createSurface.catalogId`. */
const field = (pointer: string) => pointer.slice(1).split("/").map((k) => k.replace(/~1/g, "/").replace(/~0/g, "~")).join(".");

/** The update a message carries (createSurface, updateComponents…): the key beside `version`. */
const kindOf = (m: unknown) => (isObject(m) ? Object.keys(m).find((k) => k !== "version") : undefined);
const messageLabel = (m: unknown, i: number) => `message ${i + 1}${kindOf(m) ? ` (${kindOf(m)})` : ""}`;

export interface ValidationError {
  message: string;
  /** The component the error is about, when there is one. */
  componentId?: string;
  /** JSON Pointer into the message array: `/2/updateComponents/components/4/tone`. */
  path?: string;
}

export interface ValidationResult {
  ok: boolean;
  errors: ValidationError[];
  /** The parsed messages. */
  messages: unknown[];
  /** What was repaired on the way in, such as `messages` sent as JSON text. Empty when the input was well-formed. */
  normalized: string[];
}

export interface ValidateOptions {
  /** A2UI strict validation: no orphan or dangling components, a root, only catalog components. Default true. */
  strict?: boolean;
}

/** Messages from a JSON array, a `{ "messages": [...] }` envelope, one message object, or JSONL text. A `messages` field
 * holding JSON text (some models stringify large tool arguments) is unwrapped. */
export function parseMessages(input: unknown): unknown[] {
  return parse(input).messages;
}

function parse(input: unknown): { messages: unknown[]; normalized: string[] } {
  let value = input;
  if (typeof input === "string") {
    const text = input.trim().replace(/^```(?:json|jsonl)?\s*\n([\s\S]*?)\n?```$/, "$1").trim();
    try {
      value = JSON.parse(text);
    } catch (error) {
      const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) throw new Error(`Not JSON: ${error instanceof Error ? error.message : String(error)}`);
      value = lines.map((line, i) => {
        try {
          return JSON.parse(line);
        } catch (lineError) {
          throw new Error(`Line ${i + 1} is not JSON: ${lineError instanceof Error ? lineError.message : String(lineError)}`);
        }
      });
    }
  }
  if (Array.isArray(value)) return { messages: value, normalized: [] };
  if (isObject(value) && Array.isArray(value.messages)) return { messages: value.messages, normalized: [] };
  if (isObject(value) && "version" in value) return { messages: [value], normalized: [] };
  if (isObject(value) && typeof value.messages === "string") {
    let inner: unknown;
    try {
      inner = JSON.parse(value.messages);
    } catch (error) {
      throw new Error(`"messages" is a string that is not JSON (${error instanceof Error ? error.message : String(error)}); send the array itself: {"messages": [{...}, ...]}`);
    }
    const messages = Array.isArray(inner) ? inner : isObject(inner) && Array.isArray(inner.messages) ? inner.messages : undefined;
    if (messages) return { messages, normalized: ["messages was JSON text, not an array"] };
  }
  // Say what arrived: a model that wrapped the messages ({"parameters": {"messages": ...}}) can fix it from this alone.
  const got = isObject(value) ? `an object with ${Object.keys(value).length ? `the keys ${Object.keys(value).join(", ")}` : "no keys"}` : value === null ? "null" : typeof value;
  throw new Error(`Expected an array of A2UI messages, {"messages": [...]} with messages at the top level, one message or JSONL; got ${got}`);
}

type Component = Record<string, unknown> & { id?: unknown; component?: unknown };

interface ProcessorError { message: string; path?: string; details?: { path?: string; message?: string }[] }

function asProcessorError(error: unknown): ProcessorError {
  if (!(error instanceof Error)) return { message: String(error) };
  const path = "path" in error && typeof error.path === "string" ? error.path : undefined;
  const details = "details" in error && Array.isArray(error.details)
    ? error.details.filter(isObject).map((d) => ({ path: typeof d.path === "string" ? d.path : undefined, message: typeof d.message === "string" ? d.message : undefined }))
    : undefined;
  return { message: error.message, path, details };
}

/** A component's props in the catalog, `allOf` parts merged; `@checks` for inputs. */
function catalogProps(name: string): Record<string, unknown> {
  const def = catalog.components[name];
  if (!def) return {};
  const parts = Array.isArray(def.allOf) ? def.allOf : [def];
  const out: Record<string, unknown> = {};
  for (const part of parts) {
    if (!isObject(part)) continue;
    if (typeof part.$ref === "string" && part.$ref.endsWith("/Checkable")) out["@checks"] = { type: "array" };
    if (isObject(part.properties)) Object.assign(out, part.properties);
  }
  return out;
}

/** One error per bad prop, worded for a model: the prop (or the field inside it), what is wrong and what the catalog
 * wants. `cat`, the surface's catalog, explains a prop from its schema; without it, or for keys the schema doesn't
 * have, the renderer's message is reworded. */
function componentErrors(c: Component, base: string, error: ProcessorError, cat: PropCatalog | undefined, prefix = ""): ValidationError[] {
  const id = typeof c.id === "string" ? c.id : undefined;
  const name = typeof c.component === "string" ? c.component : "?";
  const who = `${name} "${id ?? "?"}"`;
  if (!error.details?.length) return [{ message: `${who}: ${prefix}${error.message}`, componentId: id, path: base + (error.path?.replace(/^\/components\/\d+/, "") ?? "") }];
  const explained = new Set<string>();
  return error.details.flatMap((d) => {
    const prop = d.path?.split("/")[1] ?? "";
    const unknownKey = d.message?.match(/Unrecognized key\(s\) in object: (.*)$/)?.[1];
    if (unknownKey) {
      const known = Object.keys(catalogProps(name)).filter((k) => k !== "component");
      return [{ message: `${who}: ${prefix}${unknownKey} ${unknownKey.includes(",") ? "are not props" : "is not a prop"} of ${name}; its props are ${known.join(", ")}`, componentId: id, path: base }];
    }
    if (explained.has(prop)) return [];
    const issues = cat && prop ? explainProp(cat, name, prop, c[prop], `${base}/${prop}`) : undefined;
    if (issues?.length) {
      explained.add(prop);
      // The field the issue is about, from the prop down: "action.risk".
      const field = (path: string) => path.slice(base.length + 1).split("/").map((k) => k.replace(/~1/g, "/").replace(/~0/g, "~")).join(".");
      return issues.map((x) => ({ message: `${who}: ${prefix}${field(x.path)}: ${x.message}`, componentId: id, path: x.path }));
    }
    const schema = catalogProps(name)[prop];
    const expected = schema === undefined ? "" : `; expected ${typeOf(schema)}`;
    const got = prop && prop in c ? `, got ${JSON.stringify(c[prop])?.slice(0, 80)}` : "";
    const what = d.message === "Invalid input" || !d.message ? `invalid value${got}${expected}` : `${d.message}${d.message.includes("received") ? "" : expected}`;
    const hint = prop === "id" ? " (use letters, digits and _ only, not starting with a digit: cpuStat, cpu_stat)" : "";
    return [{ message: `${who}: ${prefix}${prop || "props"}: ${what}${hint}`, componentId: id, path: base + (d.path ?? "") }];
  });
}

/** At most MAX_PER_MESSAGE errors per message (by the message index their path starts with), then one "and N more". */
function capPerMessage(errors: ValidationError[]): ValidationError[] {
  const out: ValidationError[] = [];
  const counts = new Map<string, { n: number; more?: ValidationError }>();
  for (const e of errors) {
    const i = e.path?.match(/^\/(\d+)/)?.[1];
    if (i === undefined) {
      out.push(e);
      continue;
    }
    const entry = counts.get(i) ?? { n: 0 };
    counts.set(i, entry);
    entry.n++;
    if (entry.n <= MAX_PER_MESSAGE) out.push(e);
    else if (!entry.more) {
      entry.more = { message: "", path: `/${i}` };
      out.push(entry.more);
    }
  }
  for (const [i, { n, more }] of counts) if (more) more.message = `message ${Number(i) + 1}: and ${n - MAX_PER_MESSAGE} more`;
  return out;
}

function getPointer(root: unknown, pointer: string): unknown {
  if (pointer === "/" || pointer === "") return root;
  return pointer.split("/").slice(1).map((k) => k.replace(/~1/g, "/").replace(/~0/g, "~"))
    .reduce<unknown>((node, key) => (Array.isArray(node) ? node[Number(key)] : isObject(node) ? node[key] : undefined), root);
}

function setPointer(model: Record<string, unknown>, pointer: string | undefined, value: unknown): Record<string, unknown> {
  if (!pointer || pointer === "/") return isObject(value) ? structuredClone(value) : {};
  const keys = pointer.split("/").slice(1).map((k) => k.replace(/~1/g, "/").replace(/~0/g, "~"));
  const last = keys.pop() ?? "";
  let node: Record<string, unknown> = model;
  for (const key of keys) {
    const next = node[key];
    if (isObject(next)) node = next;
    else {
      const fresh: Record<string, unknown> = {};
      node[key] = fresh;
      node = fresh;
    }
  }
  if (value === null) delete node[last];
  else node[last] = structuredClone(value);
  return model;
}

const isolated = { ...STRICT_VALIDATION, allowOrphanComponents: true, allowDanglingReferences: true, allowMissingRoot: true };
// The sequence pass once faults are reported: the tree and unknown types are structureFaults' and the component checks',
// so the processor looks past them to what is left (a cycle, a child a container does not accept).
const pastReported = { ...isolated, allowUnknownElements: true };

/** Checks one component's props; with `data`, checks its absolute bindings against the values they point at. Returns
 * the error and the component as checked (bindings replaced), so the error can quote the value that failed. */
function checkComponent(c: Component, surfaceCatalog: string, data?: unknown): { error: ProcessorError; checked: Component } | undefined {
  let component = c;
  if (data !== undefined) {
    let bound = false;
    component = Object.fromEntries(Object.entries(c).map(([k, v]) => {
      const path = isObject(v) && typeof v["@path"] === "string" ? v["@path"] : undefined;
      const value = path?.startsWith("/") ? getPointer(data, path) : undefined;
      if (value === undefined || value === null) return [k, v];
      bound = true;
      return [k, value];
    }));
    if (!bound) return undefined;
  }
  try {
    createHorizonProcessor(undefined, { validationConfig: isolated }).processMessages([
      { version: "1.0", createSurface: { surfaceId: "check", catalogId: surfaceCatalog } },
      { version: "1.0", updateComponents: { surfaceId: "check", components: [component] } },
    ] as ProcessableMessagePayload);
    return undefined;
  } catch (error) {
    return { error: asProcessorError(error), checked: component };
  }
}

/** A message's components: inline in createSurface or in updateComponents, with the key they sit under and the surface. */
function componentList(m: unknown): { components: unknown[]; key: "createSurface" | "updateComponents"; surface: string } | undefined {
  if (!isObject(m)) return undefined;
  for (const key of ["createSurface", "updateComponents"] as const) {
    const body = m[key];
    if (isObject(body) && Array.isArray(body.components)) return { components: body.components, key, surface: typeof body.surfaceId === "string" ? body.surfaceId : "" };
  }
  return undefined;
}

/** Validates A2UI messages for the HorizonUI catalog the way the renderer will: `{ ok, errors }`, each error with the
 * component id and a JSON Pointer to the bad value when there is one. Input: see `parseMessages`. */
export function validate(input: unknown, { strict = true }: ValidateOptions = {}): ValidationResult {
  let messages: unknown[];
  let normalized: string[];
  try {
    ({ messages, normalized } = parse(input));
  } catch (error) {
    return { ok: false, errors: [{ message: error instanceof Error ? error.message : String(error) }], messages: [], normalized: [] };
  }
  const errors: ValidationError[] = [];
  const seen = new Set<string>();
  const add = (e: ValidationError) => {
    const key = `${e.componentId ?? ""}|${e.message}`;
    if (!seen.has(key)) {
      seen.add(key);
      errors.push(e);
    }
  };

  // The data model each surface ends with, to check bound props against.
  const models = new Map<string, Record<string, unknown>>();
  const catalogs = new Map<string, unknown>();
  for (const m of messages) {
    if (!isObject(m)) continue;
    if (isObject(m.createSurface) && typeof m.createSurface.surfaceId === "string") {
      catalogs.set(m.createSurface.surfaceId, m.createSurface.catalogId);
      models.set(m.createSurface.surfaceId, isObject(m.createSurface.dataModel) ? structuredClone(m.createSurface.dataModel) : {});
    }
    const u = m.updateDataModel;
    if (isObject(u) && typeof u.surfaceId === "string") {
      models.set(u.surfaceId, setPointer(models.get(u.surfaceId) ?? {}, typeof u.path === "string" ? u.path : undefined, u.value));
    }
  }
  const surfaceCatalog = (surface: string) => catalogFor(CATALOGS, catalogs.get(surface));

  // Every message's own fields: version, surface, catalog, unknown keys.
  const repaired = new Set<number>();
  messages.forEach((m, i) => {
    const faults = explainMessage(m, CATALOGS);
    if (faults.length) repaired.add(i);
    for (const f of faults) add({ message: `${messageLabel(m, i)}: ${f.path ? `${field(f.path)}: ` : ""}${f.message}`, path: `/${i}${f.path}` });
  });

  // Every component on its own: all bad props at once, then the same props with their bound data.
  let componentCount = 0;
  // "message/component" index → the props reported for it.
  const failed = new Map<string, string[]>();
  messages.forEach((m, i) => {
    const list = componentList(m);
    if (!list) return;
    const cat = surfaceCatalog(list.surface);
    list.components.forEach((c, j) => {
      if (!isObject(c)) return;
      componentCount++;
      const base = `/${i}/${list.key}/components/${j}`;
      const own = checkComponent(c, cat.id);
      if (own) {
        componentErrors(c, base, own.error, cat).forEach(add);
        const details = own.error.details ?? [];
        const unknown = details.flatMap((d) => d.message?.match(/Unrecognized key\(s\) in object: (.*)$/)?.[1].split(",").map((k) => k.trim().replace(/^'|'$/g, "")) ?? []);
        const invalid = details.map((d) => d.path?.split("/")[1] ?? "").filter(Boolean);
        failed.set(`${i}/${j}`, [...unknown, ...invalid]);
        return;
      }
      const withData = checkComponent(c, cat.id, models.get(list.surface) ?? {});
      if (withData) componentErrors(withData.checked, base, withData.error, cat, "with its bound data: ").forEach(add);
    });
  });

  // The tree each message leaves: a root, a component for every child id, every component reachable from the root.
  if (strict) {
    for (const [i, faults] of structureFaults(messages, CATALOGS)) {
      for (const f of faults) {
        const path = `/${i}${f.path}`;
        const inComponent = /^\/(?:createSurface|updateComponents)\/components\/\d+(\/.*)?$/.exec(f.path);
        add(f.componentId === undefined
          ? { message: `${messageLabel(messages[i], i)}: ${f.message}`, path }
          : { message: `${f.component ?? "?"} "${f.componentId}": ${inComponent?.[1] ? `${field(inComponent[1])}: ` : ""}${f.message}`, componentId: f.componentId, path });
      }
    }
  }

  // The whole sequence, in order, as the renderer gets it, for what the checks above do not cover (a cycle, a child a
  // container does not accept, a surface sent twice). Reported faults are repaired first: messages' own fields, props
  // given valid stand-ins (a data binding, the simplest value, or nothing); the tree and unknown types are let through.
  // With nothing reported yet, it is the renderer's strict check itself.
  const patched = structuredClone(messages);
  for (const i of repaired) patched[i] = repairMessage(patched[i], CATALOGS);
  for (const [key, props] of failed) {
    const [i, j] = key.split("/").map(Number);
    const list = componentList(patched[i]);
    const c = list?.components[j];
    if (!list || !isObject(c)) continue;
    for (const prop of props) {
      if (prop === "id" || prop === "component") continue;
      const value = typeof c.component === "string" ? standInProp(surfaceCatalog(list.surface), c.component, prop) : undefined;
      if (value === undefined) delete c[prop];
      else c[prop] = value;
    }
  }
  const config = !strict ? RELAXED_VALIDATION : errors.length ? pastReported : STRICT_VALIDATION;
  const processor = createHorizonProcessor(undefined, { validationConfig: config });
  for (const [i, m] of patched.entries()) {
    try {
      processor.processMessages([m] as ProcessableMessagePayload);
    } catch (error) {
      const e = asProcessorError(error);
      const list = componentList(m);
      const index = Number(e.path?.match(/^\/components\/(\d+)/)?.[1] ?? Number.NaN);
      const target = list?.components[index];
      if (list && isObject(target)) {
        // A component whose props were already reported: what remains is the same problem.
        if (!failed.has(`${i}/${index}`)) componentErrors(target, `/${i}/${list.key}/components/${index}`, e, surfaceCatalog(list.surface)).forEach(add);
      } else {
        const kind = kindOf(m);
        // The renderer's paths start at the message ("/version") or at its update ("/surfaceId").
        const at = e.path && kind ? (e.path === "/version" || e.path.startsWith(`/${kind}/`) ? e.path : `/${kind}${e.path}`) : "";
        const named = e.message.match(/[Cc]omponent '([^']+)'/)?.[1];
        add({ message: `${messageLabel(m, i)}: ${e.message}`, componentId: named, path: `/${i}${at}` });
      }
      // Later messages depend on this one; their errors would only repeat it.
      break;
    }
  }
  if (!componentCount && !errors.length) errors.push({ message: "No components: send them in updateComponents (or inline in createSurface); the surface has nothing to show" });
  const reported = capPerMessage(byPosition(errors));
  return { ok: reported.length === 0, errors: reported, messages, normalized };
}

/** Message and component index an error's path points into: the message's own fields before its components. */
function position(e: ValidationError): [number, number] {
  const at = /^\/(\d+)(?:\/(?:createSurface|updateComponents)\/components\/(\d+))?/.exec(e.path ?? "");
  return at ? [Number(at[1]), Number(at[2] ?? -1)] : [Number.POSITIVE_INFINITY, 0];
}

/** Errors in the order of the input, message by message and component by component (a stable sort). */
function byPosition(errors: ValidationError[]): ValidationError[] {
  return errors.sort((a, b) => {
    const [am, ac] = position(a);
    const [bm, bc] = position(b);
    return am - bm || ac - bc;
  });
}
