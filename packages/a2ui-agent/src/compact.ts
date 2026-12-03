/* A compact encoding of A2UI messages for structured-output APIs that reject large schemas. Anthropic's (checked
 * 2026-12-03, platform.claude.com/docs/en/build-with-claude/structured-outputs) allow no recursive definitions, at most 24
 * optional and 16 union-typed parameters per request, and cap the compiled grammar size; the full catalog schema has
 * hundreds of each. This schema has none: one flat message shape with every field required, and each component's props as
 * JSON text. The grammar then guarantees the envelope, the message kinds, ids and component names; props are checked by
 * validate() after fromCompact(). */
import { catalogId, isObject, pickComponents, type Schema } from "./catalog";

export interface CompactSchemaOptions {
  /** Only these catalog components (default: all). */
  components?: readonly string[];
}

const KINDS = ["createSurface", "updateDataModel", "updateComponents", "deleteSurface"];

/** JSON Schema for `{ "messages": [...] }` in the compact encoding: each message is
 * `{ type, surfaceId, catalogId, path, value, components }` with every field present ("" and [] when unused), `value` is
 * JSON text, and each component is `{ id, component, props }` with `props` the JSON text of its other props (children
 * included). Decode answers with `fromCompact()`. */
export function compactSchema(options: CompactSchemaOptions = {}): Schema {
  const names = pickComponents(options.components);
  const string = (description: string): Schema => ({ type: "string", description });
  const component: Schema = {
    type: "object",
    properties: {
      id: { type: "string", pattern: "^[A-Za-z_][A-Za-z0-9_]*$", description: "Unique id: letters, digits and _." },
      component: { type: "string", enum: names, description: "The catalog component." },
      props: string("JSON text of the component's other props, children included, for example {\"text\": \"Hi\"} or {\"children\": [\"a\", \"b\"], \"gap\": 3}."),
    },
    required: ["id", "component", "props"],
    additionalProperties: false,
  };
  const message: Schema = {
    type: "object",
    properties: {
      type: { type: "string", enum: KINDS, description: "The A2UI message." },
      surfaceId: string("The surface's id."),
      catalogId: { type: "string", enum: [catalogId, ""], description: "createSurface: the catalog id. Otherwise \"\"." },
      path: string("updateDataModel: JSON Pointer to the value (\"/\" for the whole model). Otherwise \"\"."),
      value: string("JSON text. updateDataModel: the value (\"null\" deletes it). createSurface: the initial data model, or \"\". Otherwise \"\"."),
      components: { type: "array", items: component, description: "updateComponents, or createSurface inline: the components. Otherwise []." },
    },
    required: ["type", "surfaceId", "catalogId", "path", "value", "components"],
    additionalProperties: false,
  };
  return {
    type: "object",
    properties: { messages: { type: "array", items: message, description: "A2UI 1.0 messages, in order." } },
    required: ["messages"],
    additionalProperties: false,
  };
}

/** Turns an answer shaped by `compactSchema()` (the object or its JSON text) into A2UI 1.0 messages. Throws when the
 * envelope does not match or a `props`/`value` field is not JSON, naming the message or component. */
export function fromCompact(answer: unknown): unknown[] {
  const root = typeof answer === "string" ? JSON.parse(answer) : answer;
  if (!isObject(root) || !Array.isArray(root.messages)) throw new Error("fromCompact: expected an object with a messages array");
  return root.messages.map((m, i) => {
    if (!isObject(m) || typeof m.type !== "string" || !KINDS.includes(m.type) || typeof m.surfaceId !== "string") {
      throw new Error(`fromCompact: message ${i + 1} needs a type (${KINDS.join(", ")}) and a surfaceId`);
    }
    const json = (text: unknown, what: string): unknown => {
      if (typeof text !== "string" || text.trim() === "") return undefined;
      try {
        return JSON.parse(text);
      } catch (error) {
        throw new Error(`fromCompact: ${what} is not JSON: ${error instanceof Error ? error.message : String(error)}`);
      }
    };
    const components = (Array.isArray(m.components) ? m.components : []).map((c, j) => {
      if (!isObject(c) || typeof c.id !== "string" || typeof c.component !== "string") throw new Error(`fromCompact: message ${i + 1} component ${j + 1} needs an id and a component`);
      const props = json(c.props, `the props of "${c.id}"`) ?? {};
      if (!isObject(props)) throw new Error(`fromCompact: the props of "${c.id}" must be a JSON object`);
      // id and component come from their own fields; copies inside props would only disagree.
      const { id: _id, component: _component, ...rest } = props;
      return { id: c.id, component: c.component, ...rest };
    });
    const surfaceId = m.surfaceId;
    switch (m.type) {
      case "createSurface": {
        const dataModel = json(m.value, `message ${i + 1}'s value`);
        return {
          version: "1.0",
          createSurface: {
            surfaceId, catalogId: typeof m.catalogId === "string" && m.catalogId ? m.catalogId : catalogId,
            ...(dataModel !== undefined && dataModel !== null ? { dataModel } : {}), ...(components.length ? { components } : {}),
          },
        };
      }
      case "updateDataModel": {
        const value = json(m.value, `message ${i + 1}'s value`);
        return { version: "1.0", updateDataModel: { surfaceId, ...(typeof m.path === "string" && m.path ? { path: m.path } : {}), value: value ?? null } };
      }
      case "updateComponents":
        return { version: "1.0", updateComponents: { surfaceId, components } };
      default:
        return { version: "1.0", deleteSurface: { surfaceId } };
    }
  });
}
