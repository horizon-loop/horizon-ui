/* The system prompt: the A2UI 1.0 message rules (a2ui/spec/v1_0), the catalog's own instructions (a2ui/instructions.md)
 * and each component with its props in a compact type notation, so a model can write valid surfaces without the schema. */
import { catalog, catalogId, isObject, pickComponents } from "./catalog";

export interface PromptOptions {
  /** Only these catalog components (default: all). */
  components?: readonly string[];
  /** The surface id the agent must use. */
  surfaceId?: string;
  /** The schema the output is constrained by, when it changes the shape: "strict" for `strictSchema()` (`<prop>Json`
   * and nulls), "compact" for `compactSchema()` (flat messages, props as JSON text). Default "a2ui": plain messages. */
  encoding?: "a2ui" | "strict" | "compact";
}

// Common types by name, as the prompt writes them; the legend in RULES explains each.
const SHORT: Record<string, string> = {
  DynamicString: "str", DynamicNumber: "num", DynamicBoolean: "bool", DynamicStringList: "str[]", DynamicValue: "value",
  DataBinding: "bind", FunctionCall: "fn", Action: "Action", Child: "id", ComponentId: "id", ChildList: "ids", Weight: "number",
};

/** A compact type for a catalog schema node: `str`, `"sm"|"md"`, `{key*: num}`, `PlanItem[] | bind`... */
export function typeOf(schema: unknown, depth = 0): string {
  if (!isObject(schema)) return "any";
  if (typeof schema.$ref === "string") {
    const name = schema.$ref.split("/").pop() ?? "";
    return Object.hasOwn(SHORT, name) ? SHORT[name] : name;
  }
  if ("const" in schema) return JSON.stringify(schema.const);
  if (Array.isArray(schema.enum)) return schema.enum.map((v) => JSON.stringify(v)).join("|");
  const alternatives = schema.oneOf ?? schema.anyOf;
  if (Array.isArray(alternatives) && alternatives.some((a) => isObject(a) && Object.keys(a).some((k) => k !== "required" && k !== "format"))) {
    return [...new Set(alternatives.map((a) => typeOf(a, depth)))].join(" | ");
  }
  if (Array.isArray(schema.allOf)) return typeOf(schema.allOf.find((p) => isObject(p) && !("if" in p)), depth);
  switch (schema.type) {
    case "string": return "string";
    case "number": case "integer": return "number";
    case "boolean": return "boolean";
    case "array": {
      const item = typeOf(schema.items, depth);
      return schema.items === undefined ? "any[]" : item.includes("|") ? `(${item})[]` : `${item}[]`;
    }
    case "object": {
      if (!isObject(schema.properties) || depth > 1) return "object";
      const required = Array.isArray(schema.required) ? schema.required : [];
      const fields = Object.entries(schema.properties).map(([k, v]) => `${k}${required.includes(k) ? "*" : ""}: ${typeOf(v, depth + 1)}`);
      return `{${fields.join(", ")}${schema.additionalProperties === false || schema.unevaluatedProperties === false ? "" : ", ..."}}`;
    }
    default: return "any";
  }
}

/** The first `sentences` sentences of a description (abbreviations such as "e.g." do not end one), capped at `max`. */
function brief(text: unknown, max = 140, sentences = 1): string {
  if (typeof text !== "string") return "";
  const line = text.split("\n")[0];
  const ends = [...line.matchAll(/(?<!\b(?:e\.g|i\.e|etc|vs))[.!?](?=\s|$)/g)].map((m) => (m.index ?? 0) + 1);
  const cut = line.slice(0, ends[sentences - 1] ?? line.length);
  return cut.length > max ? `${cut.slice(0, max - 1).trimEnd()}…` : cut;
}

/** The component's props, `allOf` parts flattened; `component` and `weight` are covered by the rules. */
function props(name: string): { name: string; type: string; required: boolean; description: string }[] {
  const def = catalog.components[name];
  const parts = Array.isArray(def.allOf) ? def.allOf : [def];
  const out: { name: string; type: string; required: boolean; description: string }[] = [];
  let checkable = false;
  for (const part of parts) {
    if (!isObject(part)) continue;
    if (typeof part.$ref === "string" && part.$ref.endsWith("/Checkable")) {
      checkable = true;
      continue;
    }
    const required = Array.isArray(part.required) ? part.required : [];
    for (const [key, schema] of Object.entries(isObject(part.properties) ? part.properties : {})) {
      if (key === "component" || key === "weight") continue;
      out.push({ name: key, type: typeOf(schema), required: required.includes(key), description: isObject(schema) ? brief(schema.description) : "" });
    }
  }
  if (checkable) out.push({ name: "@checks", type: "Check[]", required: false, description: "" });
  return out;
}

function componentBlock(name: string): string {
  const lines = props(name).map((p) => `- ${p.name}${p.required ? "*" : ""}: ${p.type}${p.description ? ` — ${p.description}` : ""}`);
  const def = catalog.components[name];
  const description = brief(def.description, 300, 2);
  const children = Array.isArray(def.allowedChildren) ? [`Children: only ${def.allowedChildren.join(", ")}.`] : [];
  return [`### ${name}`, ...(description ? [description] : []), ...children, ...lines].join("\n");
}

function functionLine(name: string): string {
  const fn = catalog.functions[name];
  const args = isObject(fn.properties) ? fn.properties.args : undefined;
  return `- ${name}(${isObject(args) ? typeOf(args).slice(1, -1) : ""}) — ${brief(fn.description)}`;
}

const ENCODING_NOTES = {
  a2ui: "",
  strict: "\nYour output schema is a strict encoding of these messages: give every prop the schema lists, null when you do not use it, and write free-form values (the data model, an updateDataModel value, an event context, open row objects) as JSON text in the prop named <prop>Json, for example \"valueJson\": \"{\\\"count\\\": 3}\".",
  compact: "\nYour output schema is a compact encoding of these messages. Each message is {\"type\", \"surfaceId\", \"catalogId\", \"path\", \"value\", \"components\"} with every field present: \"type\" names the message (createSurface, updateDataModel, updateComponents, deleteSurface), unused strings are \"\" and unused components []. \"value\" is JSON text: the updateDataModel value, or createSurface's initial data model. Each component is {\"id\", \"component\", \"props\"}, where \"props\" is the JSON text of all its other props, children included, for example {\"id\": \"title\", \"component\": \"Text\", \"props\": \"{\\\"text\\\": \\\"Deploys\\\", \\\"variant\\\": \\\"body\\\"}\"}. Bindings, actions and checks go inside props as usual.",
};

function rules(surfaceId: string | undefined, encoding: keyof typeof ENCODING_NOTES): string {
  const sid = surfaceId ? `"${surfaceId}"` : "\"<surface id>\"";
  const encodingNote = ENCODING_NOTES[encoding];
  return `You answer with a user interface: A2UI 1.0 messages drawn with the HorizonUI catalog.

## Output
Reply with one JSON object {"messages": [...]}, nothing else. If you have a send_surface tool, call it with that object instead.${encodingNote}
${surfaceId ? `Use the surface id ${sid}.` : "Pick one short surface id and use it in every message."}
Each message is {"version": "1.0"} plus exactly one of:
- "createSurface": {"surfaceId": ${sid}, "catalogId": "${catalogId}"} — first, once. It may also carry "dataModel": {...} and "components": [...] inline.
- "updateDataModel": {"surfaceId": ${sid}, "path": "/", "value": {...}} — sets the data at a JSON Pointer path; a null value deletes it.
- "updateComponents": {"surfaceId": ${sid}, "components": [...]} — adds or replaces components by id.
- "deleteSurface": {"surfaceId": ${sid}}
Usual answer: createSurface, then updateDataModel with the data (if any props are bound), then one updateComponents with every component.

## Components
- Each component is flat: {"id": "deployButton", "component": "Name", ...props}. Children are referenced by id, never nested.
- Ids are identifiers: letters, digits and _, not starting with a digit ("cpuStat", "cpu_stat"). No hyphens, dots or spaces.
- One component has the id "root" (usually a Column). Every component must be reachable from root, every referenced id must exist, ids are unique.
- Use only the components and props listed below; * marks required props. Children of a Row or Column may set "weight" (a number, like flex-grow).
- Types: str, num, bool, str[] and value take a literal, a bind or a fn. string, number, boolean take a literal only.
- bind = {"@path": "/a/b"}: a JSON Pointer into the data model (relative, like "name", inside a template).
- fn = {"@call": "<function>", "args": {...}}; the functions are listed below.
- id = a component id. ids = ["a", "b"], or a template {"componentId": "row", "path": "/items"} that repeats "row" for each item of the list, with paths inside it relative to the item.
- Action = {"event": {"name": "approve", "context": {"key": literal or bind}}} sends the event to you; or {"functionCall": fn}.
- Check = {"condition": fn or bind, "message": "shown when false"}; inputs take "@checks": [Check, ...].
- A list or object prop takes the literal value, or a bind to it in the data model.`;
}

/** The system prompt for an agent that answers with HorizonUI A2UI surfaces. */
export function systemPrompt(options: PromptOptions = {}): string {
  const names = pickComponents(options.components);
  const text = new Set(names.flatMap((n) => JSON.stringify(catalog.components[n]).match(/#\/\$defs\/(\w+)/g) ?? []).map((r) => r.split("/").pop() ?? ""));
  const types = Object.entries(catalog.$defs)
    .filter(([name]) => text.has(name) && name !== "Weight")
    .map(([name, schema]) => `- ${name} = ${typeOf(schema)}`);
  const guidance = catalog.instructions.split("\n").filter((line) => !line.startsWith("HorizonUI is a design system")).join("\n").trim();
  return [
    rules(options.surfaceId, options.encoding ?? "a2ui"),
    `## Functions\n${Object.keys(catalog.functions).map(functionLine).join("\n")}`,
    `## Choosing\n${guidance.replace(/^## /gm, "### ")}`,
    `## Catalog\n${types.length ? `Types:\n${types.join("\n")}\n\n` : ""}${names.map(componentBlock).join("\n\n")}`,
  ].join("\n\n");
}
