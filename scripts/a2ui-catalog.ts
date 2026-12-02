/* The HorizonUI A2UI 1.0 catalog, generated from the component source.
 *
 *   a2ui/catalog.json                    the catalog document (https://horizonui.dev/a2ui/v1/catalog.json): the 18 A2UI basic
 *                                        components under their A2UI names and props, then the agent-facing HorizonUI components
 *                                        of scripts/a2ui-spec.ts with their web names and props. A HorizonUI component named
 *                                        like a basic one (Button, Card, Divider, Slider, Tabs, TextField) is one entry: the
 *                                        basic props plus the HorizonUI ones. The basic catalog's functions come along.
 *   packages/a2ui/src/catalog.gen.ts     the same document for @horizonloop/a2ui, the props each component's view receives,
 *                                        and which props are actions and two-way bindings.
 *
 * Descriptions, prop types, enum values and defaults come from the code through scripts/docs-data.ts and the TypeScript
 * checker, so the catalog cannot drift from the components; tests/a2ui/catalog.test.ts fails while the committed files are
 * stale. `npm run a2ui:catalog` rewrites them; `--check` only compares. */
import ts from "typescript";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDocsData, type ComponentDoc } from "./docs-data";
import { FAMILIES, HOST_ONLY, SPEC, catalogName, type CatalogDocument, type ComponentSpec, type Kind, type PropSpec, type Schema } from "./a2ui-spec";

export const CATALOG_ID = "https://horizonui.dev/a2ui/v1/catalog.json";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const CATALOG_PATH = join(ROOT, "a2ui/catalog.json");
export const GEN_PATH = join(ROOT, "packages/a2ui/src/catalog.gen.ts");
const BASIC_PATH = join(ROOT, "a2ui/spec/v1_0/basic_catalog.json");
const INSTRUCTIONS_PATH = join(ROOT, "a2ui/instructions.md");

const CT = (name: string) => ({ $ref: `common_types.json#/$defs/${name}` });
const DYNAMIC: Partial<Record<Kind, string>> = { string: "DynamicString", number: "DynamicNumber", boolean: "DynamicBoolean", stringList: "DynamicStringList" };

const squash = (s: string) => s.replace(/\s+/g, " ").trim();
function firstSentence(text: string): string {
  const m = squash(text).match(/^.*?(?<!\be\.g|\bi\.e)[.!?](?=\s+[A-Z`"]|$)/);
  return (m ? m[0] : squash(text)).trim();
}

/** Everything one generated component needs besides its JSON definition. */
export interface ComponentMeta {
  /** Action props, with the arguments the renderer attaches as metadata.extensions.horizonui. */
  actions: Record<string, string[]>;
  /** Two-way props: the renderer writes them through the binder's setter. */
  bound: string[];
  /** The web prop each catalog prop reads, where the names differ. */
  from: Record<string, string>;
}

/* ------------------------------------------------------------------ TypeScript → JSON Schema */

class Deriver {
  readonly checker: ts.TypeChecker;
  private readonly exports: Map<string, ts.Symbol>;
  readonly defs: Record<string, Schema> = {};
  private readonly active = new Map<ts.Type, { name: string; recursive: boolean }>();

  constructor() {
    const cfg = ts.parseJsonConfigFileContent(ts.readConfigFile(join(ROOT, "tsconfig.json"), ts.sys.readFile).config, ts.sys, ROOT);
    const program = ts.createProgram([join(ROOT, "src/index.ts")], { ...cfg.options, types: [], noEmit: true });
    this.checker = program.getTypeChecker();
    const index = program.getSourceFile(join(ROOT, "src/index.ts"))!;
    this.exports = new Map(this.checker.getExportsOfModule(this.checker.getSymbolAtLocation(index)!).map((s) => [s.name, s]));
  }

  /** The props type of an exported component. */
  propsType(name: string): ts.Type | undefined {
    const alias = this.exports.get(name);
    if (!alias) return undefined;
    const sym = alias.flags & ts.SymbolFlags.Alias ? this.checker.getAliasedSymbol(alias) : alias;
    const decl = sym.valueDeclaration ?? sym.declarations?.[0];
    if (!decl) return undefined;
    const param = this.checker.getTypeOfSymbolAtLocation(sym, decl).getCallSignatures()[0]?.getParameters()[0];
    return param ? this.checker.getTypeOfSymbol(param) : undefined;
  }

  propType(props: ts.Type, name: string): { type: ts.Type; node?: ts.TypeNode } | undefined {
    const p = props.getProperty(name);
    if (!p) return undefined;
    const d = p.getDeclarations()?.[0];
    const node = d && (ts.isPropertySignature(d) || ts.isPropertyDeclaration(d)) ? d.type : undefined;
    return { type: this.checker.getTypeOfSymbol(p), node };
  }

  isNode(type: ts.Type, node?: ts.TypeNode): boolean {
    if (node && /\bReact(Node|Element)\b/.test(node.getText())) return true;
    return /\bReact(Node|Element)\b|JSX\.Element/.test(this.checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation));
  }

  private parts(type: ts.Type): ts.Type[] {
    return (type.isUnion() ? type.types : [type]).filter((t) => !(t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void)));
  }

  literals(type: ts.Type): (string | number)[] | undefined {
    const parts = this.parts(type);
    if (parts.length > 1 && parts.every((t) => t.isStringLiteral())) return parts.map((t) => (t as ts.StringLiteralType).value);
    if (parts.length > 1 && parts.every((t) => t.isNumberLiteral())) return parts.map((t) => (t as ts.NumberLiteralType).value);
    return undefined;
  }

  isFunction(type: ts.Type): boolean {
    const parts = this.parts(type);
    return parts.length > 0 && parts.every((t) => t.getCallSignatures().length > 0);
  }

  /** The JSON Schema of a TypeScript type, as an agent writes it: React nodes are text, functions are dropped, recursive
   * object types go to the catalog's $defs. */
  schema(type: ts.Type, node?: ts.TypeNode, propName?: string): Schema | undefined {
    if (this.isFunction(type)) return undefined;
    if (this.isNode(type, node)) {
      return propName === "icon" ? { type: "string", description: "Icon name from the HorizonUI icon set." } : { type: "string" };
    }
    const lit = this.literals(type);
    if (lit) return { type: typeof lit[0] === "number" ? "number" : "string", enum: lit };
    const parts = this.parts(type);
    if (!parts.length) return undefined;
    if (parts.every((t) => t.flags & ts.TypeFlags.BooleanLike)) return { type: "boolean" };
    const t = parts.find((p) => !(p.flags & ts.TypeFlags.BooleanLike) || parts.length === 1)!;
    if (t.flags & ts.TypeFlags.StringLike) return { type: "string" };
    if (t.flags & ts.TypeFlags.NumberLike) return { type: "number" };
    if (t.flags & ts.TypeFlags.BooleanLike) return { type: "boolean" };
    if (this.checker.isArrayType(t)) {
      const item = this.checker.getTypeArguments(t as ts.TypeReference)[0];
      const items = item && this.schema(item);
      return items ? { type: "array", items } : { type: "array" };
    }
    if (t.getSymbol()?.name === "Date") return { type: "string", description: "ISO 8601 date-time." };
    if (t.flags & ts.TypeFlags.Object) return this.object(t);
    return undefined;
  }

  private object(t: ts.Type): Schema {
    const seen = this.active.get(t);
    if (seen) {
      seen.recursive = true;
      return { $ref: `#/$defs/${seen.name}` };
    }
    const name = t.aliasSymbol?.name ?? t.getSymbol()?.name ?? "Object";
    const entry = { name, recursive: false };
    this.active.set(t, entry);
    const properties: Record<string, Schema> = {};
    const required: string[] = [];
    for (const p of this.checker.getPropertiesOfType(t)) {
      const d = p.getDeclarations()?.[0];
      const node = d && (ts.isPropertySignature(d) || ts.isPropertyDeclaration(d)) ? d.type : undefined;
      const s = this.schema(this.checker.getTypeOfSymbol(p), node, p.name);
      if (!s) continue;
      const doc = squash(ts.displayPartsToString(p.getDocumentationComment(this.checker)));
      properties[p.name] = doc && !s.description ? { ...s, description: firstSentence(doc) } : s;
      if (!(p.flags & ts.SymbolFlags.Optional)) required.push(p.name);
    }
    this.active.delete(t);
    const hasIndex = this.checker.getIndexInfosOfType(t).length > 0;
    const out: Schema = Object.keys(properties).length || !hasIndex
      ? { type: "object", properties, ...(required.length ? { required } : {}), additionalProperties: false }
      : { type: "object" };
    if (!entry.recursive) return out;
    this.defs[name] = out;
    return { $ref: `#/$defs/${name}` };
  }
}

/** Applies `fields` overrides: a dot path walks properties, stepping into array items on the way. */
function applyFields(schema: Schema, fields: Record<string, Schema | false>, where: string): Schema {
  const out = structuredClone(schema);
  for (const [path, value] of Object.entries(fields)) {
    const keys = path.split(".");
    let cur: Schema = out;
    for (let i = 0; i < keys.length; i++) {
      while (cur.type === "array" && cur.items) cur = cur.items;
      const props = cur.properties;
      if (!props || !(keys[i] in props)) throw new Error(`a2ui: ${where}: no field "${path}"`);
      if (i < keys.length - 1) {
        cur = props[keys[i]];
      } else if (value !== false) {
        props[keys[i]] = value;
      } else {
        delete props[keys[i]];
        const required = (cur.required ?? []).filter((r) => r !== keys[i]);
        if (required.length) cur.required = required;
        else delete cur.required;
      }
    }
  }
  return out;
}

/** The literal of a default as written in the code, when it is one. */
function literalDefault(text: string | undefined): unknown {
  if (text === undefined) return undefined;
  if (/^(true|false|-?\d+(\.\d+)?)$/.test(text)) return JSON.parse(text);
  if (/^"[^"]*"$/.test(text)) return JSON.parse(text);
  return undefined;
}

/* ------------------------------------------------------------------ components */

function objectPart(def: Schema): Schema {
  return def.allOf?.find((p) => p.properties) ?? def;
}

function horizonComponent(web: string, name: string, spec: ComponentSpec, doc: ComponentDoc, d: Deriver, basic: Schema | undefined): { def: Schema; meta: ComponentMeta } {
  const propsType = d.propsType(web);
  if (!propsType) throw new Error(`a2ui: ${web} is not exported from src/index.ts`);
  const basicObj = basic && objectPart(basic);
  const basicProps = basicObj?.properties ?? {};

  // Every documented prop is mapped, skipped or host-only.
  const named = new Set(Object.entries(spec.props).flatMap(([k, v]) => [k, typeof v === "object" && v.from ? v.from : k]));
  const unmapped = doc.props.map((p) => p.name).filter((p) => !named.has(p) && !HOST_ONLY.test(p) && !(p in basicProps));
  if (unmapped.length) throw new Error(`a2ui: ${name} has props the catalog neither maps nor skips: ${unmapped.join(", ")} (scripts/a2ui-spec.ts)`);

  const { component: _component, ...basicRest } = structuredClone(basicProps);
  const properties: Record<string, Schema> = basicRest;
  const required = (basicObj?.required ?? []).filter((r) => r !== "component" && !(spec.optional ?? []).includes(r));
  const meta: ComponentMeta = { actions: {}, bound: [], from: {} };

  // Basic props named like a web prop take its enum values too, unless the spec leaves the web prop out.
  for (const [prop, schema] of Object.entries(properties)) {
    const webProp = spec.props[prop] === false ? undefined : doc.props.find((p) => p.name === prop);
    const values = schema.enum;
    if (webProp?.values && values) schema.enum = [...values, ...webProp.values.filter((v) => !values.includes(v))];
  }
  if (basicObj) {
    for (const prop of Object.keys(properties)) {
      if (properties[prop].$ref === CT("Action").$ref) meta.actions[prop] = [];
      if (["value", "checked"].includes(prop) && DYNAMIC_REF.test(properties[prop].$ref ?? "")) meta.bound.push(prop);
    }
  }

  for (const [prop, raw] of Object.entries(spec.props)) {
    if (raw === false) continue;
    const ps: PropSpec = raw === true ? {} : raw;
    const source = ps.from ?? prop;
    const docProp = doc.props.find((p) => p.name === source);
    const typed = d.propType(propsType, source);
    if (!docProp && !ps.kind) throw new Error(`a2ui: ${name}.${prop}: "${source}" is not a documented prop; give it a kind`);
    if (prop in properties) throw new Error(`a2ui: ${name}.${prop} is already a basic prop`);
    if (source !== prop) meta.from[prop] = source;

    const kind: Kind = ps.kind ?? inferKind(prop, typed, d);
    let schema: Schema;
    if (DYNAMIC[kind]) schema = CT(DYNAMIC[kind]!);
    else if (kind === "enum") {
      const values = docProp?.values ?? (typed && d.literals(typed.type));
      if (!values) throw new Error(`a2ui: ${name}.${prop}: no enum values`);
      schema = { type: typeof values[0] === "number" ? "number" : "string", enum: values };
    } else if (kind === "child") schema = CT("ComponentId");
    else if (kind === "children") schema = CT("ChildList");
    else if (kind === "action") schema = CT("Action");
    else if (kind === "icon") schema = { type: "string" };
    else {
      const derived = ps.schema ?? (typed && d.schema(typed.type, typed.node));
      if (!derived) throw new Error(`a2ui: ${name}.${prop}: cannot derive a schema from ${docProp?.type}`);
      schema = ps.fields ? applyFields(derived, ps.fields, `${name}.${prop}`) : derived;
    }

    // Prop docs written for developers about demos and defaults do not help an agent.
    const docText = docProp?.description && !/\bdemo\b|`null`|^Default\b/i.test(docProp.description) ? firstSentence(docProp.description) : undefined;
    const description = ps.description ?? docText;
    const def = kind === "enum" || kind === "boolean" || kind === "number" ? literalDefault(docProp?.demo ? undefined : docProp?.default) : undefined;
    const body: Schema = ps.bindable ? { oneOf: [schema, CT("DataBinding")] } : { ...schema };
    if (schema.$ref) {
      properties[prop] = { $ref: schema.$ref, ...(description ? { description } : {}) };
    } else {
      properties[prop] = { ...(description ? { description } : {}), ...body };
    }
    if (def !== undefined && !ps.bindable) properties[prop].default = def;
    if (ps.required) required.push(prop);
    if (kind === "action") meta.actions[prop] = ps.args ?? [];
    if (ps.bind) meta.bound.push(prop);
  }

  // The summary's first clause says what the component is; the rest is how it looks, which the agent does not choose.
  const summary = doc.summary.replace(/`/g, "'").replace(/\s*[:;].*$/, ".").replace(/\.\.$/, ".");
  // Like the basic components, any component may take a flex weight inside a Row or Column.
  if (!properties.weight) properties.weight = { $ref: "#/$defs/Weight" };
  const obj: Schema = { type: "object", properties: { component: { const: name }, ...properties }, required: ["component", ...required] };
  const checkable = spec.checkable || !!basic?.allOf;
  const description = `${summary} ${spec.use}`;
  const def: Schema = checkable
    ? { type: "object", description, allOf: [CT("Checkable"), obj] }
    : { type: "object", description, properties: obj.properties, required: obj.required };
  if (spec.allowedParents) def.allowedParents = spec.allowedParents;
  if (spec.allowedChildren) def.allowedChildren = spec.allowedChildren;
  return { def, meta };
}

const DYNAMIC_REF = /\/\$defs\/Dynamic(String|Number|Boolean|StringList)$/;

function inferKind(prop: string, typed: { type: ts.Type; node?: ts.TypeNode } | undefined, d: Deriver): Kind {
  if (!typed) return "string";
  const { type, node } = typed;
  if (d.isFunction(type)) return /^on[A-Z]/.test(prop) ? "action" : "data";
  if (d.isNode(type, node)) return prop === "children" ? "children" : "string";
  if (d.literals(type)) return "enum";
  const s = d.schema(type, node);
  if (s?.type === "string") return "string";
  if (s?.type === "number") return "number";
  if (s?.type === "boolean") return "boolean";
  if (s?.type === "array" && s.items?.type === "string" && !s.items.enum) return "stringList";
  return "data";
}

/** Metadata of a basic component: its actions and two-way props. */
function basicMeta(def: Schema): ComponentMeta {
  const meta: ComponentMeta = { actions: {}, bound: [], from: {} };
  for (const [prop, s] of Object.entries(objectPart(def).properties ?? {})) {
    if (s.$ref === CT("Action").$ref) meta.actions[prop] = [];
    if (prop === "value" && (DYNAMIC_REF.test(s.$ref ?? "") || s.allOf)) meta.bound.push(prop);
  }
  return meta;
}

/* ------------------------------------------------------------------ catalog */

export interface A2uiCatalog {
  catalog: CatalogDocument;
  meta: Record<string, ComponentMeta>;
}

export function buildA2uiCatalog(): A2uiCatalog {
  const basic: CatalogDocument = JSON.parse(readFileSync(BASIC_PATH, "utf8"));
  const docs = new Map(buildDocsData().components.map((c) => [c.name, c]));
  const d = new Deriver();
  const components: Record<string, Schema> = {};
  const meta: Record<string, ComponentMeta> = {};

  /** Builds the HorizonUI component `web` (its docs and source name) under its catalog name. */
  const horizon = (web: string) => {
    const doc = docs.get(web);
    if (!doc) throw new Error(`a2ui: ${web} is not in the docs catalog`);
    const spec = SPEC[web];
    if (!spec) throw new Error(`a2ui: ${web} has no entry in scripts/a2ui-spec.ts`);
    const name = catalogName(web);
    if (!!spec.basic !== name in basic.components) throw new Error(`a2ui: ${web}: \`basic\` must be set exactly when the basic catalog has a ${name}`);
    return horizonComponent(web, name, spec, doc, d, spec.basic ? basic.components[name] : undefined);
  };
  const webOf = new Map(Object.keys(SPEC).map((web) => [catalogName(web), web]));

  for (const [name, def] of Object.entries(basic.components)) {
    const web = webOf.get(name);
    if (web) {
      const built = horizon(web);
      components[name] = built.def;
      meta[name] = built.meta;
    } else {
      components[name] = def;
      meta[name] = basicMeta(def);
    }
  }
  for (const { components: names } of FAMILIES) {
    for (const web of names) {
      if (catalogName(web) in components) continue;
      const built = horizon(web);
      components[web] = built.def;
      meta[web] = built.meta;
    }
  }
  const extra = Object.keys(SPEC).filter((n) => !FAMILIES.some((f) => f.components.includes(n)));
  if (extra.length) throw new Error(`a2ui: specs without a family: ${extra.join(", ")}`);

  const { anyComponent: _anyComponent, anyFunction: _anyFunction, ...basicDefs } = basic.$defs;
  const catalog: CatalogDocument = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: CATALOG_ID,
    title: "HorizonUI",
    description: "The HorizonUI catalog: the A2UI basic components and HorizonUI's agent-facing components (layout, actions, inputs, data, feedback, navigation and AI), drawn with HorizonUI on every platform.",
    catalogId: CATALOG_ID,
    protocolVersion: "1.0",
    instructions: readFileSync(INSTRUCTIONS_PATH, "utf8").trim(),
    components,
    functions: basic.functions,
    $defs: {
      ...basicDefs,
      ...Object.fromEntries(Object.entries(d.defs).sort(([a], [b]) => a.localeCompare(b))),
      anyComponent: { oneOf: Object.keys(components).map((n) => ({ $ref: `#/components/${n}` })) },
      anyFunction: { oneOf: Object.keys(basic.functions).map((n) => ({ $ref: `#/functions/${n}` })) },
    },
  };
  return { catalog, meta };
}

/* ------------------------------------------------------------------ TypeScript for @horizonloop/a2ui */

/** The TypeScript type of a prop as a component view receives it from the renderer (the A2UI binder's resolved form). */
function tsType(s: Schema | undefined, defs: Record<string, Schema>): string {
  if (!s) return "unknown";
  if (s.$ref) {
    const ref: string = s.$ref;
    const name = ref.slice(ref.lastIndexOf("/") + 1);
    const map: Record<string, string> = {
      DynamicString: "string", DynamicNumber: "number", DynamicBoolean: "boolean", DynamicStringList: "string[]", DynamicValue: "unknown",
      ComponentId: "ChildRef", Child: "ChildRef", ChildList: "ChildRef[]", Action: "HzAction", Weight: "number", DataBinding: "never",
    };
    if (map[name]) return map[name];
    if (ref.startsWith("#/$defs/") && defs[name]) return name;
    return "unknown";
  }
  if (s.oneOf) {
    const types = s.oneOf.map((o) => tsType(o, defs)).filter((t) => t !== "never");
    return [...new Set(types)].join(" | ") || "unknown";
  }
  if (s.allOf) return tsType(s.allOf[0], defs);
  if (s.enum) return s.enum.map((v) => JSON.stringify(v)).join(" | ");
  if (s.type === "string") return "string";
  if (s.type === "number" || s.type === "integer") return "number";
  if (s.type === "boolean") return "boolean";
  if (s.type === "array") {
    const item = tsType(s.items, defs);
    return `${/[|&]/.test(item) ? `(${item})` : item}[]`;
  }
  if (s.type === "object") {
    if (!s.properties) return "Record<string, unknown>";
    const req = new Set<string>(s.required ?? []);
    const fields = Object.entries(s.properties).map(([k, v]) => `${k}${req.has(k) ? "" : "?"}: ${tsType(v, defs)}`);
    const open = s.additionalProperties === false ? "" : "; [key: string]: unknown";
    return `{ ${fields.join("; ")}${open} }`;
  }
  return "unknown";
}

export function renderGenerated({ catalog, meta }: A2uiCatalog): string {
  const defs = catalog.$defs;
  const L: string[] = [
    "/* GENERATED by scripts/a2ui-catalog.ts from the component source; do not edit. `npm run a2ui:catalog` rewrites it. */",
    "/* eslint-disable */",
    "",
    "/** A child component, as the renderer hands it to a view; render it with the view's `child()`. */",
    "export type ChildRef = unknown;",
    "/** An action prop: fires the action. `args` travel as metadata.extensions.horizonui. */",
    "export type HzAction = (args?: Record<string, unknown>) => void;",
    "/** Props every checkable view receives from the renderer's validation. */",
    "export interface CheckState { isValid?: boolean; validationErrors?: string[] }",
    "/** A node of the catalog's JSON Schema. */",
    "export interface Schema {",
    "  $ref?: string; type?: string; const?: string; enum?: (string | number)[]; description?: string; default?: unknown;",
    "  properties?: Record<string, Schema>; required?: string[]; items?: Schema; oneOf?: Schema[]; allOf?: Schema[];",
    "  additionalProperties?: boolean | Schema; allowedParents?: string[]; allowedChildren?: string[]; [keyword: string]: unknown;",
    "}",
    "/** An A2UI 1.0 catalog document. */",
    "export interface CatalogDocument { components: Record<string, Schema>; functions: Record<string, Schema>; $defs: Record<string, Schema>; [field: string]: unknown }",
    "",
  ];
  for (const [name, def] of Object.entries(defs)) {
    if (name === "anyComponent" || name === "anyFunction" || name === "Weight") continue;
    L.push(`export type ${name} = ${tsType(def, defs)};`);
  }
  L.push("");
  for (const [name, def] of Object.entries(catalog.components)) {
    const obj = objectPart(def);
    const checkable = !!def.allOf;
    const lines: string[] = [];
    for (const [prop, s] of Object.entries(obj.properties ?? {})) {
      if (prop === "component") continue;
      const t = tsType(s, defs);
      lines.push(`  ${prop}?: ${t};`);
      if (meta[name].bound.includes(prop)) lines.push(`  set${prop[0].toUpperCase()}${prop.slice(1)}?: (value: ${t}) => void;`);
    }
    L.push(`export interface ${name}Props${checkable ? " extends CheckState" : ""} {`, ...lines, "}");
  }
  L.push("", "export interface CatalogProps {", ...Object.keys(catalog.components).map((n) => `  ${n}: ${n}Props;`), "}", "");
  const horizonNames = new Set(Object.keys(SPEC).map(catalogName));
  const basicOnly = Object.keys(catalog.components).filter((n) => !horizonNames.has(n));
  const families = [{ family: "Basic", components: basicOnly }, ...FAMILIES.map((f) => ({ family: f.family, components: f.components.map(catalogName) }))];
  L.push("/** The catalog's components by family: the A2UI basic components HorizonUI has no counterpart for, then HorizonUI's. */");
  L.push(`export const FAMILIES: readonly { family: string; components: readonly ComponentName[] }[] = ${JSON.stringify(families)};`, "");
  L.push("export type ComponentName = keyof CatalogProps;", "");
  L.push("/** Action props (with the arguments their renderer attaches), two-way props, and the web prop each catalog prop reads. */");
  L.push(`export const COMPONENT_META: Record<ComponentName, { actions: Record<string, readonly string[]>; bound: readonly string[]; from: Record<string, string> }> = ${JSON.stringify(meta)};`, "");
  L.push("/** The catalog document (a2ui/catalog.json). */");
  L.push(`export const catalogDocument: CatalogDocument = ${JSON.stringify(catalog)};`, "");
  return L.join("\n");
}

export const renderCatalogJson = (catalog: CatalogDocument) => JSON.stringify(catalog, null, 2) + "\n";

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const built = buildA2uiCatalog();
  const files: [string, string][] = [[CATALOG_PATH, renderCatalogJson(built.catalog)], [GEN_PATH, renderGenerated(built)]];
  if (process.argv.includes("--check")) {
    const stale = files.filter(([p, text]) => {
      try { return readFileSync(p, "utf8") !== text; } catch { return true; }
    });
    if (stale.length) {
      console.error(`a2ui: stale, run npm run a2ui:catalog: ${stale.map(([p]) => p.slice(ROOT.length + 1)).join(", ")}`);
      process.exitCode = 1;
    }
  } else {
    for (const [p, text] of files) writeFileSync(p, text);
    console.log(`a2ui: ${Object.keys(built.catalog.components).length} components → a2ui/catalog.json, packages/a2ui/src/catalog.gen.ts`);
  }
}
