/* Checks @horizonloop/a2ui-agent's schemas and validator against the 24 scripted scenarios (site/src/a2ui/live):
 * - messageSchema() accepts every scenario, streamed (scenarioMessages) and as one answer (createSurface, data, components);
 * - validate() accepts both forms;
 * - strictSchema() compiles, accepts each answer encoded in its strict form, and fromStrict() decodes it back unchanged;
 * - prints the strict schema's size against OpenAI's structured-output limits and the system prompt's size.
 * Usage: npx tsx scripts/a2ui-bench/check-schema.ts */
import { isDeepStrictEqual } from "node:util";
import Ajv2020 from "ajv/dist/2020";
import { fromStrict, messageSchema, strictSchema, systemPrompt, validate, type Schema } from "../../packages/a2ui-agent/src/index";
import { scenarioMessages } from "../../site/src/a2ui/live/agent";
import { SCENARIOS } from "../../site/src/a2ui/live/scenarios";
import { answerMessages } from "./answers";

const NO = Symbol("no match");
const failures: string[] = [];
const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
const loose = ajv.compile(messageSchema());
const strictDoc = strictSchema();
const strict = ajv.compile(strictDoc);

for (const s of SCENARIOS) {
  const forms: [string, unknown[]][] = [["streamed", scenarioMessages(s, `${s.id}-check`)], ["answer", answerMessages(s, `${s.id}-check`)]];
  for (const [form, messages] of forms) {
    if (!loose(messages)) failures.push(`${s.id} (${form}): messageSchema: ${ajv.errorsText(loose.errors?.slice(0, 3))}`);
    const result = validate(messages);
    if (!result.ok) failures.push(`${s.id} (${form}): validate: ${result.errors.map((e) => e.message).join("; ")}`);
  }
  const answer = answerMessages(s, `${s.id}-check`);
  const encoded = encode({ messages: answer }, strictDoc);
  if (encoded === NO) failures.push(`${s.id}: no strict encoding`);
  else {
    if (!strict(encoded)) failures.push(`${s.id}: strictSchema: ${ajv.errorsText(strict.errors?.slice(0, 3))}`);
    if (!isDeepStrictEqual(fromStrict(encoded), answer)) failures.push(`${s.id}: fromStrict does not round-trip`);
  }
}

const stats = schemaStats(strictDoc);
console.log(`strictSchema: ${stats.properties} properties (limit 5000), ${stats.enumValues} enum values (limit 1000), ` +
  `${stats.stringChars} chars of names and enum values (limit 120000), nesting depth ${stats.depth} (limit 10), ${JSON.stringify(strictDoc).length} bytes`);
console.log(`messageSchema: ${JSON.stringify(messageSchema()).length} bytes`);
const prompt = systemPrompt();
console.log(`systemPrompt: ${prompt.length} chars, ~${Math.round(prompt.length / 4)} tokens (chars/4)`);
if (failures.length) {
  console.error(`\n✗ ${failures.length} problem(s):\n${failures.join("\n")}`);
  process.exit(1);
}
console.log(`✓ ${SCENARIOS.length} scenarios pass messageSchema, validate and the strict round trip`);

/** `data` in the strict form `schema` describes: nulls for absent props, `<prop>Json` text for free-form values. */
function encode(data: unknown, schema: unknown): unknown {
  if (!isObject(schema)) return NO;
  if (typeof schema.$ref === "string") return encode(data, strictDoc.$defs && isObject(strictDoc.$defs) ? strictDoc.$defs[schema.$ref.split("/").pop() ?? ""] : undefined);
  if (Array.isArray(schema.anyOf)) {
    for (const branch of schema.anyOf) {
      const r = encode(data, branch);
      if (r !== NO) return r;
    }
    return NO;
  }
  if (Array.isArray(schema.enum)) return schema.enum.includes(data) ? data : NO;
  switch (schema.type) {
    case "null": return data === null ? null : NO;
    case "string": return typeof data === "string" ? data : NO;
    case "number": return typeof data === "number" ? data : NO;
    case "integer": return Number.isInteger(data) ? data : NO;
    case "boolean": return typeof data === "boolean" ? data : NO;
    case "array": {
      if (!Array.isArray(data)) return NO;
      const items = data.map((d) => encode(d, schema.items));
      return items.includes(NO) ? NO : items;
    }
    case "object": {
      if (!isObject(data) || !isObject(schema.properties)) return NO;
      const props = schema.properties;
      const out: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(data)) {
        if (key in props) {
          const r = encode(value, props[key]);
          if (r === NO) return NO;
          out[key] = r;
        } else if (`${key}Json` in props) out[`${key}Json`] = JSON.stringify(value);
        else return NO;
      }
      for (const key of Object.keys(props)) {
        if (key in out) continue;
        if (encode(null, props[key]) === NO) return NO;
        out[key] = null;
      }
      return out;
    }
    default: return NO;
  }
}

function schemaStats(doc: Schema) {
  let properties = 0;
  let enumValues = 0;
  let stringChars = 0;
  const defs = isObject(doc.$defs) ? doc.$defs : {};
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!isObject(node)) return;
    if (isObject(node.properties)) {
      properties += Object.keys(node.properties).length;
      stringChars += Object.keys(node.properties).join("").length;
    }
    if (Array.isArray(node.enum)) {
      enumValues += node.enum.length;
      stringChars += node.enum.map(String).join("").length;
    }
    for (const [key, value] of Object.entries(node)) if (key !== "enum") walk(value);
  };
  walk(doc);
  // Object nesting from the root, following refs; a ref already on the path (recursion) stops the walk.
  const depth = (node: unknown, path: string[]): number => {
    if (Array.isArray(node)) return Math.max(0, ...node.map((n) => depth(n, path)));
    if (!isObject(node)) return 0;
    if (typeof node.$ref === "string") {
      const name = node.$ref.split("/").pop() ?? "";
      return path.includes(name) ? 0 : depth(defs[name], [...path, name]);
    }
    const own = node.type === "object" ? 1 : 0;
    const children = ["properties", "items", "anyOf"].flatMap((k) => (k === "properties" && isObject(node[k]) ? Object.values(node[k]) : [node[k]]));
    return own + Math.max(0, ...children.map((c) => depth(c, path)));
  };
  return { properties, enumValues, stringChars, depth: depth(doc, []) };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
