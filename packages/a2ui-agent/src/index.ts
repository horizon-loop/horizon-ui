/* The agent side of HorizonUI's A2UI catalog: what to tell the model (systemPrompt), how to constrain its output
 * (messageSchema, strictSchema, tools) and how to check what it sent (validate). */
import { envelopeSchema, strictSchema, type SchemaOptions } from "./schema";

export { catalog, catalogId, componentNames } from "./catalog";
export type { CatalogDocument, Schema } from "./catalog";
export { systemPrompt, typeOf } from "./prompt";
export type { PromptOptions } from "./prompt";
export { envelopeSchema, fromStrict, messageSchema, strictSchema } from "./schema";
export type { SchemaOptions, StrictSchemaOptions } from "./schema";
export { parseMessages, validate } from "./validate";
export type { ValidateOptions, ValidationError, ValidationResult } from "./validate";

const TOOL_NAME = "send_surface";
const TOOL_DESCRIPTION = "Shows the user a HorizonUI surface: A2UI 1.0 messages that create the surface, set its data and send its components.";

export interface OpenAIToolOptions extends SchemaOptions {
  /** "chat" for Chat Completions ({type, function: {...}}), "responses" for the Responses API (flat). Default "chat". */
  api?: "chat" | "responses";
  /** Use `strictSchema()` with `strict: true`; decode the arguments with `fromStrict()`. Default false. */
  strict?: boolean;
}

export const tools = {
  /** The `send_surface` function for OpenAI-compatible APIs. Its arguments are `{ "messages": [...] }`. */
  openai({ api = "chat", strict = false, ...schema }: OpenAIToolOptions = {}) {
    const parameters = strict ? strictSchema(schema) : envelopeSchema(schema);
    const fn = { name: TOOL_NAME, description: TOOL_DESCRIPTION, parameters, strict };
    return api === "responses" ? { type: "function" as const, ...fn } : { type: "function" as const, function: fn };
  },
  /** The `send_surface` tool for the Anthropic Messages API. Its input is `{ "messages": [...] }`. */
  anthropic(schema: SchemaOptions = {}) {
    return { name: TOOL_NAME, description: TOOL_DESCRIPTION, input_schema: envelopeSchema(schema) };
  },
};
