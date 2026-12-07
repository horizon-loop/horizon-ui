/* A2UI message streams as OpenUI Lang programs, at build time only (no client converts at run time):
 * scripts/openui-fixtures.ts turns the A2UI fixtures into openui/fixtures with it. answerProgram came from the A2UI bench's
 * OpenUI arm (scripts/a2ui-bench/openui.tsx on branch openui-dev), which scored scripted scenarios with it.
 *
 * OpenUI Lang has no data model, so data bindings are resolved against the stream's final data and written in place;
 * template children are expanded once per item; child references become component nodes; A2UI events become
 * @ToAssistant(name, context). Two A2UI function calls have a fixed result in the fixtures' locale and are written as that
 * text (formatCurrency, formatDate, as @a2ui/web_core formats them in de-DE). An input's checks become OpenUI validation
 * rules; a Button's checks have no OpenUI form and are left out. Anything else without an OpenUI Lang form throws. */
import { DataModel } from "@a2ui/web_core";
import { createFormatCurrencyImplementation, createFormatDateImplementation } from "@a2ui/web_core/catalogs/basic/v1";
import { jsonToOpenUI, type ElementNode } from "@openuidev/lang-core";
import { COMPONENT_META, catalogDocument, type ComponentName, type Schema } from "../packages/a2ui/src/index";
import { horizonOpenUILibrary } from "../packages/a2ui/src/openui";

/** The locale the A2UI fixtures are shot in (scripts/a2ui-fixtures.mjs), so a converted value reads as on their shots. */
export const LOCALE = "de-DE";

interface A2uiComponent {
  id: string;
  component: string;
  [prop: string]: unknown;
}

/** One surface of an A2UI stream: its components (a later message's component replaces an earlier one with its id) and
 * the data it ends with. */
export interface A2uiSurface {
  id: string;
  components: A2uiComponent[];
  data: unknown;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** The one surface an A2UI message stream draws; throws for a stream with several. */
export function surfaceOf(name: string, messages: unknown[]): A2uiSurface {
  let id: string | undefined;
  const components = new Map<string, A2uiComponent>();
  const data = new DataModel();
  const add = (list: unknown) => {
    if (!Array.isArray(list)) return;
    for (const c of list) if (isRecord(c) && typeof c.id === "string" && typeof c.component === "string") components.set(c.id, c as A2uiComponent);
  };
  for (const m of messages) {
    if (!isRecord(m)) continue;
    const body = m.createSurface ?? m.updateComponents ?? m.updateDataModel;
    if (!isRecord(body) || typeof body.surfaceId !== "string") continue;
    if (id !== undefined && body.surfaceId !== id) throw new Error(`${name}: more than one surface (${id}, ${body.surfaceId})`);
    id = body.surfaceId;
    if (m.createSurface) {
      if (isRecord(body.dataModel)) data.set("/", body.dataModel);
      add(body.components);
    }
    if (m.updateComponents) add(body.components);
    if (m.updateDataModel) data.set(typeof body.path === "string" ? body.path : "/", body.value);
  }
  if (id === undefined) throw new Error(`${name}: no surface`);
  return { id: name, components: [...components.values()], data: data.get("/") };
}

const formatCurrency = createFormatCurrencyImplementation(LOCALE);
const formatDate = createFormatDateImplementation(LOCALE);

/** The function calls with a fixed result: the value as the A2UI renderer shows it. */
const CALLS: Record<string, (args: Record<string, unknown>) => unknown> = {
  formatCurrency: (args) => formatCurrency.execute(args, undefined as never),
  formatDate: (args) => formatDate.execute(args, undefined as never),
};

/** An A2UI check as OpenUI validation rules (language.md, section 5.4). The check's message has no OpenUI form: OpenUI's
 * validators word their own errors. */
function rulesOf(name: string, call: string, args: Record<string, unknown>): Record<string, unknown> {
  switch (call) {
    case "required": return { required: true };
    case "email": return { email: true };
    case "regex": return { pattern: args.pattern };
    case "length": return { ...(args.min === undefined ? {} : { minLength: args.min }), ...(args.max === undefined ? {} : { maxLength: args.max }) };
    case "numeric": return { numeric: true, ...(args.min === undefined ? {} : { min: args.min }), ...(args.max === undefined ? {} : { max: args.max }) };
    default: throw new Error(`${name}: the check ${call} has no OpenUI validation rule`);
  }
}

/** Whether a catalog component takes OpenUI validation rules (packages/a2ui/src/openui.tsx gives its inputs a `rules` prop). */
const takesRules = (component: string) => "rules" in (horizonOpenUILibrary.components[component]?.props.shape ?? {});

/** The surface as an OpenUI Lang program: each A2UI component becomes a statement named after its id. */
export function answerProgram(s: A2uiSurface): string {
  const byId = new Map(s.components.map((c) => [c.id, c]));
  const data: unknown = s.data ?? {};
  const names = new Set<string>();
  const statement = (id: string) => {
    let name = id === "root" ? "root" : id.replace(/[^A-Za-z0-9_]+(.)?/g, (_m, next: string | undefined) => (next ?? "").toUpperCase());
    if (!/^[A-Za-z_]/.test(name)) name = `c${name}`;
    for (let n = 2, base = name; names.has(name); n++) name = `${base}${n}`;
    names.add(name);
    return name;
  };
  const resolve = (path: string, scope: string): unknown => {
    const absolute = path.startsWith("/") ? path : `${scope}/${path}`;
    return absolute.split("/").slice(1).filter(Boolean).map((k) => k.replace(/~1/g, "/").replace(/~0/g, "~"))
      .reduce<unknown>((node, key) => (Array.isArray(node) ? node[Number(key)] : isRecord(node) ? node[key] : undefined), data);
  };
  const value = (v: unknown, scope: string): unknown => {
    if (Array.isArray(v)) return v.map((x) => value(x, scope));
    if (!isRecord(v)) return v;
    if (typeof v["@path"] === "string") return value(resolve(v["@path"], scope), scope);
    if (typeof v["@call"] === "string") {
      const call = CALLS[v["@call"]];
      if (!call) throw new Error(`${s.id}: a function call (${v["@call"]}) has no OpenUI Lang form`);
      return call(isRecord(v.args) ? (value(v.args, scope) as Record<string, unknown>) : {});
    }
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, value(x, scope)]));
  };
  const ast = (v: unknown): unknown => {
    if (typeof v === "string") return { k: "Str", v };
    if (typeof v === "number") return { k: "Num", v };
    if (typeof v === "boolean") return { k: "Bool", v };
    if (v === null || v === undefined) return { k: "Null" };
    if (Array.isArray(v)) return { k: "Arr", els: v.map(ast) };
    return { k: "Obj", entries: Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, ast(x)]) };
  };
  const action = (v: unknown, scope: string): unknown => {
    const resolved = value(v, scope);
    const event = isRecord(resolved) && isRecord(resolved.event) ? resolved.event : undefined;
    if (typeof event?.name !== "string") throw new Error(`${s.id}: only event actions have an OpenUI Lang form`);
    return { k: "Comp", name: "ToAssistant", args: [ast(event.name), ...(event.context === undefined ? [] : [ast(event.context)])] };
  };
  const rules = (checks: unknown, owner: string): Record<string, unknown> | undefined => {
    if (!Array.isArray(checks)) return undefined;
    const out: Record<string, unknown> = {};
    for (const check of checks) {
      const condition = isRecord(check) && isRecord(check.condition) ? check.condition : undefined;
      if (typeof condition?.["@call"] !== "string") throw new Error(`${s.id}: ${owner}'s check has no OpenUI validation rule`);
      Object.assign(out, rulesOf(`${s.id} ${owner}`, condition["@call"], isRecord(condition.args) ? condition.args : {}));
    }
    return out;
  };
  // A value as its catalog schema reads it: child references become component nodes, at any depth.
  const convert = (v: unknown, schema: Schema | undefined, scope: string): unknown => {
    const ref = schema?.$ref ?? "";
    if (/\/(Child|ComponentId)$/.test(ref)) return node(v, scope);
    if (ref.endsWith("/ChildList")) return Array.isArray(v) ? v.map((child) => node(child, scope)) : template(v, scope);
    if (ref.startsWith("#/$defs/")) return convert(v, catalogDocument.$defs[ref.slice("#/$defs/".length)], scope);
    if (isRecord(v) && typeof v["@path"] === "string") return value(v, scope);
    const shape = schema?.allOf?.find((x) => x.properties) ?? schema;
    if (Array.isArray(v) && shape?.items) return v.map((x) => convert(x, shape.items, scope));
    if (isRecord(v) && shape?.properties) {
      const props = shape.properties;
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, convert(x, props[k], scope)]));
    }
    return value(v, scope);
  };
  const node = (id: unknown, scope: string): ElementNode => {
    const c = typeof id === "string" ? byId.get(id) : undefined;
    if (!c) throw new Error(`${s.id}: no component ${String(id)}`);
    const def = catalogDocument.components[c.component];
    const schemas = (def?.allOf?.find((x) => x.properties) ?? def)?.properties ?? {};
    const actions = COMPONENT_META[c.component as ComponentName]?.actions ?? {};
    const props: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(c)) {
      if (k === "id" || k === "component" || k === "weight") continue;
      if (k === "@checks") {
        if (takesRules(c.component)) props.rules = rules(v, c.id);
        continue;
      }
      props[k] = k in actions ? action(v, scope) : convert(v, schemas[k], scope);
    }
    return { type: "element", typeName: c.component, statementId: statement(c.id), props, partial: false };
  };
  const template = (v: unknown, scope: string): ElementNode[] => {
    const path = isRecord(v) ? v.path : undefined;
    if (typeof path !== "string") throw new Error(`${s.id}: unknown children form`);
    const base = path.startsWith("/") ? path : `${scope}/${path}`;
    const items = resolve(path, scope);
    return (Array.isArray(items) ? items : []).map((_item, i) => node(isRecord(v) ? v.componentId : undefined, `${base}/${i}`));
  };
  return jsonToOpenUI(node("root", ""), horizonOpenUILibrary);
}
