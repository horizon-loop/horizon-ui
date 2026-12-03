/* JSON Schemas for what an agent sends: one A2UI 1.0 message array drawn from the HorizonUI catalog. The catalog's component
 * schemas reference the A2UI common types by file; here everything is resolved into one self-contained document so that
 * structured-output APIs and plain validators can use it. */
import { catalog, catalogId, isObject, pickComponents, type Schema } from "./catalog";

export type { Schema } from "./catalog";

export interface SchemaOptions {
  /** Only these catalog components (default: all). Layout components such as Column must be listed when wanted. */
  components?: readonly string[];
}

const DRAFT = "https://json-schema.org/draft/2020-12/schema";
const COMMON = "common_types.json#/$defs/";
const LOCAL = "#/$defs/";
const ID_PATTERN = "^[A-Za-z_][A-Za-z0-9_]*$";
// Catalog keywords that are not JSON Schema; validators in strict mode reject them.
const NON_STANDARD: Record<string, true> = { allowedChildren: true, allowedParents: true, returnType: true, requiresUserActivation: true, if: true, then: true, else: true };

const ref = (name: string): Schema => ({ $ref: `${LOCAL}${name}` });
const dynamic = (literal: Schema, description: string): Schema => ({ description, oneOf: [literal, ref("DataBinding"), ref("FunctionCall")] });
const closed = (properties: Schema, required: string[], description?: string): Schema =>
  ({ type: "object", ...(description ? { description } : {}), properties, required, additionalProperties: false });

/** The A2UI 1.0 common types (a2ui/spec/v1_0/common_types.json) the catalog references, as local definitions. */
function commonDefs(): Record<string, Schema> {
  const functionNames = Object.keys(catalog.functions);
  return {
    // A2UI requires UAX #31 identifiers; this ASCII subset is what models should write.
    ComponentId: { type: "string", pattern: ID_PATTERN, description: "The id of a component on the same surface: letters, digits and _." },
    Child: { type: "string", pattern: ID_PATTERN, description: "The id of the child component." },
    ChildList: {
      description: "Child component ids, or a template that repeats one component for each item of a data-model list.",
      oneOf: [
        { type: "array", items: ref("ComponentId") },
        closed({ componentId: ref("ComponentId"), path: { type: "string", description: "JSON Pointer to the list in the data model." } }, ["componentId", "path"]),
      ],
    },
    DataBinding: closed({ "@path": { type: "string", description: "JSON Pointer into the data model; relative inside a template." } }, ["@path"],
      "A binding to a value in the surface's data model."),
    DynamicString: dynamic({ type: "string" }, "A string, a binding or a function call."),
    DynamicNumber: dynamic({ type: "number" }, "A number, a binding or a function call."),
    DynamicBoolean: dynamic({ type: "boolean" }, "A boolean, a binding or a function call."),
    DynamicStringList: dynamic({ type: "array", items: { type: "string" } }, "A list of strings, a binding or a function call."),
    DynamicValue: {
      description: "Any literal value, a binding or a function call.",
      oneOf: [
        { type: "string" }, { type: "number" }, { type: "boolean" }, { type: "array" },
        { type: "object", propertyNames: { not: { pattern: "^@([^@]|$)" } }, not: { anyOf: [{ required: ["@path"] }, { required: ["@call"] }] } },
        ref("DataBinding"), ref("FunctionCall"),
      ],
    },
    FunctionCall: {
      description: "A call to a catalog function: {\"@call\": name, \"args\": {...}}.",
      oneOf: [...functionNames.map((name) => ref(`fn_${name}`)), ref("fn_index")],
    },
    ...Object.fromEntries(functionNames.map((name) => [`fn_${name}`, functionSchema(name)])),
    fn_index: closed({ "@call": { const: "@index" }, args: closed({ offset: ref("DynamicNumber") }, []) }, ["@call"],
      "The 0-based index of the current item inside a template."),
    CheckRule: closed({
      condition: { description: "A binding or function call that must be true.", oneOf: [ref("DataBinding"), ref("FunctionCall")] },
      message: { type: "string", description: "Shown when the condition is false." },
    }, ["condition"]),
    Checks: { type: "array", description: "Validation rules for the input.", items: ref("CheckRule") },
    Action: {
      description: "What happens on interaction: an event sent to the agent, or a renderer function call.",
      oneOf: [
        closed({
          event: closed({
            name: { type: "string" },
            userMessage: ref("DynamicString"),
            context: { type: "object", description: "Key-value pairs sent with the event; values are literals or bindings.", additionalProperties: ref("DynamicValue") },
          }, ["name"]),
        }, ["event"]),
        closed({ functionCall: ref("FunctionCall") }, ["functionCall"]),
      ],
    },
    AccessibilityAttributes: closed({
      label: ref("DynamicString"),
      description: ref("DynamicString"),
      live: { type: "string", enum: ["off", "polite", "assertive"] },
      hidden: ref("DynamicBoolean"),
    }, []),
  };
}

function rewriteRef(target: string): string {
  if (target.startsWith(COMMON)) return `${LOCAL}${target.slice(COMMON.length)}`;
  if (target.startsWith("#/functions/")) return `${LOCAL}fn_${target.slice("#/functions/".length)}`;
  return target;
}

/** A catalog schema node with local refs and only standard keywords. Walks keywords, never property names or values. */
function clean(node: unknown): unknown {
  if (!isObject(node)) return node;
  let n = node;
  // A prop-level allOf that only adds if/then refinements to one schema (DateTimeInput min/max): keep that schema.
  if (Array.isArray(n.allOf)) {
    const parts = n.allOf.filter((p) => isObject(p) && !("if" in p));
    if (parts.length === 1 && isObject(parts[0])) {
      const { allOf: _, ...rest } = n;
      n = { ...parts[0], ...rest };
    }
  }
  const out: Schema = {};
  for (const [key, value] of Object.entries(n)) {
    if (Object.hasOwn(NON_STANDARD, key)) continue;
    if (key === "$ref" && typeof value === "string") out.$ref = rewriteRef(value);
    else if ((key === "properties" || key === "$defs" || key === "patternProperties") && isObject(value)) {
      out[key] = Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clean(v)]));
    } else if (["items", "additionalProperties", "not", "propertyNames", "contains"].includes(key)) out[key] = clean(value);
    else if (["oneOf", "anyOf", "allOf", "prefixItems"].includes(key) && Array.isArray(value)) out[key] = value.map(clean);
    // Function args close with unevaluatedProperties; their anyOf only adds `required`, so additionalProperties is equivalent.
    else if (key === "unevaluatedProperties") {
      if (value === false) out.additionalProperties = false;
    } else out[key] = value;
  }
  return out;
}

function functionSchema(name: string): Schema {
  const cleaned = clean(catalog.functions[name]);
  return isObject(cleaned) ? { ...cleaned, additionalProperties: false } : {};
}

/** One component as a closed object: the A2UI envelope (id, accessibility) plus the catalog's props, `allOf` flattened.
 * Order matters: constrained decoders emit properties in schema order, so `id` and `component` come first in every
 * branch, or a decoder that has written `"component"` second can only continue in branches that put it there. */
function componentSchema(name: string, accessibility: boolean): Schema {
  const def = catalog.components[name];
  const parts = Array.isArray(def.allOf) ? def.allOf : [def];
  const properties: Schema = { id: ref("ComponentId"), component: { const: name } };
  const required = new Set(["id", "component"]);
  let checkable = false;
  for (const part of parts) {
    if (!isObject(part)) continue;
    if (part.$ref === `${COMMON}Checkable`) {
      checkable = true;
      continue;
    }
    const cleaned = clean(part);
    if (isObject(cleaned) && isObject(cleaned.properties)) Object.assign(properties, cleaned.properties);
    if (Array.isArray(part.required)) for (const r of part.required) if (typeof r === "string") required.add(r);
  }
  if (checkable) properties["@checks"] = ref("Checks");
  if (accessibility) properties["@accessibility"] = ref("AccessibilityAttributes");
  const description = typeof def.description === "string" ? def.description : undefined;
  return closed(properties, [...required], description);
}

function messageDefs(names: string[], accessibility: boolean): Record<string, Schema> {
  const version = { const: "1.0" };
  const surfaceId = { type: "string", description: "The surface's id, unique for the conversation." };
  const defs: Record<string, Schema> = {
    Message: { description: "One A2UI 1.0 message.", oneOf: [ref("CreateSurface"), ref("UpdateComponents"), ref("UpdateDataModel"), ref("DeleteSurface")] },
    CreateSurface: closed({
      version,
      createSurface: closed({
        surfaceId,
        catalogId: { const: catalogId },
        sendDataModel: { type: "boolean", description: "Send the surface's data model to the agent with every action." },
        dataModel: { type: "object", description: "The initial data model.", additionalProperties: true },
        components: { type: "array", minItems: 1, items: ref("Component"), description: "The components, inline; or send them in updateComponents." },
      }, ["surfaceId", "catalogId"], "Creates a surface; send it once, before anything else for that surface."),
    }, ["version", "createSurface"]),
    UpdateComponents: closed({
      version,
      updateComponents: closed({
        surfaceId,
        components: { type: "array", minItems: 1, items: ref("Component") },
      }, ["surfaceId", "components"], "Adds or replaces components by id. One component has the id \"root\"."),
    }, ["version", "updateComponents"]),
    UpdateDataModel: closed({
      version,
      updateDataModel: closed({
        surfaceId,
        path: { type: "string", description: "JSON Pointer to the value to set; \"/\" or omitted for the whole model." },
        value: { description: "The new value; null deletes it." },
      }, ["surfaceId", "value"], "Sets a value in the surface's data model."),
    }, ["version", "updateDataModel"]),
    DeleteSurface: closed({ version, deleteSurface: closed({ surfaceId }, ["surfaceId"]) }, ["version", "deleteSurface"]),
    Component: { description: "A component: {\"id\", \"component\": name, ...props}; children are ids.", oneOf: names.map(ref) },
  };
  const shared = { ...commonDefs(), ...Object.fromEntries(Object.entries(catalog.$defs).filter(([k]) => !k.startsWith("any")).map(([k, v]) => [k, clean(v)])) };
  for (const [key, value] of Object.entries(shared)) {
    if (key in defs || names.includes(key)) throw new Error(`Schema definition name clash: ${key}`);
    if (isObject(value)) defs[key] = value;
  }
  for (const name of names) defs[name] = componentSchema(name, accessibility);
  return defs;
}

/** The definitions `root` reaches, so trimmed schemas carry only what they use. */
function reachable(root: unknown, defs: Record<string, Schema>): Record<string, Schema> {
  const seen = new Set<string>();
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) node.forEach(visit);
    else if (isObject(node)) {
      for (const [key, value] of Object.entries(node)) {
        if (key === "$ref" && typeof value === "string" && value.startsWith(LOCAL)) {
          const name = value.slice(LOCAL.length);
          if (!seen.has(name)) {
            seen.add(name);
            visit(defs[name]);
          }
        } else visit(value);
      }
    }
  };
  visit(root);
  return Object.fromEntries(Object.entries(defs).filter(([k]) => seen.has(k)));
}

function messagesArray(): Schema {
  return { type: "array", minItems: 1, description: "A2UI 1.0 messages, in order.", items: ref("Message") };
}

/** JSON Schema (draft 2020-12) for one A2UI 1.0 message array built from the HorizonUI catalog. Components are a `oneOf`
 * over the catalog, each closed to its own props. Bindings, function calls and checks are typed as in the A2UI spec;
 * `DateTimeInput` min/max format checks and the `length`/`numeric` "min or max" rule are left to the validator. */
export function messageSchema(options: SchemaOptions = {}): Schema {
  const defs = messageDefs(pickComponents(options.components), true);
  const root = messagesArray();
  return { $schema: DRAFT, title: "HorizonUI A2UI messages", ...root, $defs: reachable(root, defs) };
}

/** The same messages wrapped as `{ "messages": [...] }`: structured-output APIs and tool inputs need an object root. */
export function envelopeSchema(options: SchemaOptions = {}): Schema {
  const defs = messageDefs(pickComponents(options.components), true);
  const root = closed({ messages: messagesArray() }, ["messages"]);
  return { $schema: DRAFT, title: "HorizonUI A2UI messages", ...root, $defs: reachable(root, defs) };
}

/** Marks a node that strict mode cannot express: free-form JSON (data values, open objects, untyped arguments). */
const FREE = null;
// `pattern` stays: OpenAI's strict mode supports it, and it keeps component ids valid identifiers.
const STRICT_KEEP: Record<string, true> = { type: true, description: true, enum: true, pattern: true, items: true, properties: true, required: true, additionalProperties: true, anyOf: true, $ref: true };

/** A variant of `envelopeSchema()` that meets OpenAI's strict structured outputs: no oneOf/allOf/not/const/format/min*,
 * every object closed, every property required (optional ones nullable). Free-form JSON that strict mode cannot describe
 * (the data model, `updateDataModel.value`, event context, open row objects, untyped function arguments) is sent as a
 * string of JSON text in a sibling property named `<prop>Json`. Decode the model's output with `fromStrict()`.
 * Component `@accessibility` is left out to keep answers short. Inter-component rules (ids that exist, one root, the
 * children a ButtonGroup or FormField accepts) are beyond JSON Schema: `validate()` checks them. */
export function strictSchema(options: StrictSchemaOptions = {}): Schema {
  const descriptions = options.descriptions ?? true;
  const defs = messageDefs(pickComponents(options.components), false);
  const out: Record<string, Schema> = {};
  const memo = new Map<string, "pending" | boolean>();

  const nullable = (s: Schema): Schema => {
    const { description, ...rest } = s;
    const branches = Array.isArray(rest.anyOf) && Object.keys(rest).length === 1 ? rest.anyOf : [rest];
    return { ...(typeof description === "string" ? { description } : {}), anyOf: [...branches, { type: "null" }] };
  };

  const convert = (node: unknown): Schema | typeof FREE => {
    if (!isObject(node)) return FREE;
    const description = typeof node.description === "string" ? { description: node.description } : {};
    if (typeof node.$ref === "string") {
      const name = node.$ref.slice(LOCAL.length);
      const state = memo.get(name);
      if (state === undefined) {
        memo.set(name, "pending");
        const converted = convert(defs[name]);
        if (converted) out[name] = converted;
        memo.set(name, converted !== FREE);
        if (converted === FREE) return FREE;
      } else if (state === false) return FREE;
      return { ...description, $ref: node.$ref };
    }
    if ("const" in node) {
      const value = node.const;
      return { type: typeof value === "number" ? "number" : typeof value === "boolean" ? "boolean" : "string", ...description, enum: [value] };
    }
    if (Array.isArray(node.enum)) {
      const type = node.type ?? (node.enum.every((v) => typeof v === "string") ? "string" : undefined);
      return { ...(type ? { type } : {}), ...description, enum: node.enum };
    }
    const alternatives = node.oneOf ?? node.anyOf;
    // `anyOf` entries that only add `required` (function args) are constraints, not alternatives.
    const typed = Array.isArray(alternatives) ? alternatives.filter((a) => isObject(a) && Object.keys(a).some((k) => k !== "required")) : [];
    if (typed.length) {
      const branches = typed.map(convert);
      if (branches.some((b) => b === FREE)) return FREE;
      if (branches.length === 1 && branches[0]) return { ...branches[0], ...description };
      return { ...description, anyOf: branches };
    }
    switch (node.type) {
      case "string": case "number": case "integer": case "boolean":
        return { type: node.type, ...description, ...(typeof node.pattern === "string" ? { pattern: node.pattern } : {}) };
      case "array": {
        const items = node.items === undefined ? FREE : convert(node.items);
        return items === FREE ? FREE : { type: "array", ...description, items };
      }
      case "object": {
        if (node.additionalProperties !== false || !isObject(node.properties)) return FREE;
        const required = new Set(Array.isArray(node.required) ? node.required : []);
        const properties: Schema = {};
        for (const [key, value] of Object.entries(node.properties)) {
          const converted = convert(value);
          const name = converted === FREE ? `${key}Json` : key;
          const schema = converted === FREE
            ? { type: "string", description: `${isObject(value) && typeof value.description === "string" ? `${value.description} ` : ""}As JSON text.` }
            : converted;
          properties[name] = required.has(key) ? schema : nullable(schema);
        }
        return { type: "object", ...description, properties, required: Object.keys(properties), additionalProperties: false };
      }
      default:
        return FREE;
    }
  };

  const root = convert(closed({ messages: messagesArray() }, ["messages"]));
  if (!root) throw new Error("strictSchema: the message envelope cannot be expressed");
  for (const [name, state] of memo) if (state === false && out[name]) delete out[name];
  // Without descriptions, a `<prop>Json` field still says it holds JSON text: the name alone does not.
  const strip = (node: unknown, keepDescription = descriptions): unknown => {
    if (Array.isArray(node)) return node.map((n) => strip(n));
    if (!isObject(node)) return node;
    return Object.fromEntries(Object.entries(node).filter(([k]) => Object.hasOwn(STRICT_KEEP, k) && (keepDescription || k !== "description")).map(([k, v]) => [k, k === "properties" && isObject(v)
      ? Object.fromEntries(Object.entries(v).map(([p, s]) => [p, strip(s, descriptions || p.endsWith("Json"))]))
      : k === "enum" || k === "required" || k === "description" || k === "type" ? v : strip(v)]));
  };
  const stripped = strip(root);
  return { ...(isObject(stripped) ? stripped : {}), $defs: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, strip(v)])) };
}

export interface StrictSchemaOptions extends SchemaOptions {
  /** Keep the catalog's descriptions (default true). Structured-output APIs bill the schema as input tokens; when the
   * system prompt already describes the catalog, false cuts the schema by about a third. */
  descriptions?: boolean;
}

/** Turns an answer shaped by `strictSchema()` back into A2UI: drops null (absent) properties and parses each `<prop>Json`
 * string into `<prop>`. Accepts the parsed object or its JSON text; returns the message array. */
export function fromStrict(answer: unknown): unknown[] {
  const value = typeof answer === "string" ? JSON.parse(answer) : answer;
  const decode = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(decode);
    if (!isObject(node)) return node;
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(node)) {
      if (v === null) continue;
      if (key.endsWith("Json") && key.length > 4 && typeof v === "string") {
        const parsed: unknown = JSON.parse(v);
        // Models write "null" for an unused optional field. Only updateDataModel's value means something by null (delete).
        if (parsed !== null || key === "valueJson") out[key.slice(0, -4)] = parsed;
      } else out[key] = decode(v);
    }
    return out;
  };
  const decoded = decode(value);
  if (isObject(decoded) && Array.isArray(decoded.messages)) return decoded.messages;
  throw new Error("fromStrict: expected an object with a messages array");
}
