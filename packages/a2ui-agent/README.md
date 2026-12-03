# @horizonloop/a2ui-agent

The agent side of HorizonUI's [A2UI](https://a2ui.org) 1.0 catalog. Everything here is generated from the catalog (`https://horizonui.dev/a2ui/v1/catalog.json`): a system prompt that teaches a model to answer with HorizonUI surfaces, JSON Schemas that constrain its output, `send_surface` tool definitions, and a validator that checks what it sent the way the renderer will. Render the result with [`@horizonloop/a2ui`](https://www.npmjs.com/package/@horizonloop/a2ui).

## Install

```sh
npm install @horizonloop/a2ui-agent
```

ESM only, Node 20 or later. The validator runs `@horizonloop/a2ui`'s message processor, so React 19 comes along as that package's peer dependency.

## Prompt, schema, validate

```ts
import { systemPrompt, strictSchema, fromStrict, validate } from "@horizonloop/a2ui-agent";

const response = await openai.chat.completions.create({
  model,
  messages: [
    { role: "system", content: systemPrompt({ surfaceId: "deploy", strict: true }) },
    { role: "user", content: "Ship the checkout fix to production." },
  ],
  response_format: { type: "json_schema", json_schema: { name: "a2ui_messages", strict: true, schema: strictSchema() } },
});

const messages = fromStrict(response.choices[0].message.content);
const { ok, errors } = validate(messages);
if (!ok) {
  // Send the errors back to the model for a repair turn.
  console.log(errors.map((e) => e.message).join("\n"));
}
processor.processMessages(messages); // a @horizonloop/a2ui processor
```

- `systemPrompt({ components?, surfaceId?, strict? })`: the A2UI 1.0 message rules, the catalog's guidance, its functions, and every component with its props in a compact type notation. About 8,500 tokens for the whole catalog (characters / 4); pass `components` to keep only the ones you need (Column, Row, Text, Button, Card and Stat: about 2,200). `strict: true` explains the `strictSchema()` encoding.
- `messageSchema({ components? })`: JSON Schema (draft 2020-12) for one message array: `createSurface`, `updateComponents`, `updateDataModel`, `deleteSurface`. Each component is a `oneOf` branch closed to its own props; bindings (`{"@path": ...}`), function calls (`{"@call": ..., "args": ...}`), actions and `@checks` are typed as in the A2UI spec.
- `envelopeSchema({ components? })`: the same array as `{ "messages": [...] }`, for APIs that want an object at the root.
- `strictSchema({ components?, descriptions? })`: the envelope in the subset OpenAI's strict structured outputs accept. Decode answers with `fromStrict()`.
- `validate(input, { strict = true })`: accepts a message array, `{ "messages": [...] }`, one message, or JSON text or JSONL. Returns `{ ok, errors: [{ message, componentId?, path? }], messages }`. It checks every component's props (all bad props at once, with the type the catalog expects), each bound prop against the data the binding points at, then the whole sequence through `@horizonloop/a2ui`'s processor with A2UI strict validation: surfaces, a root, dangling references, orphans, and the children a ButtonGroup or FormField accepts. `strict: false` allows orphans, dangling references and a missing root.
- `catalog`, `catalogId`, `componentNames`: the catalog itself.

## Tools

```ts
import { tools } from "@horizonloop/a2ui-agent";

tools.anthropic();                          // { name: "send_surface", description, input_schema }
tools.openai();                             // Chat Completions: { type: "function", function: { ... } }
tools.openai({ api: "responses" });         // Responses API: { type: "function", name, ... }
tools.openai({ strict: true });             // strictSchema() with strict: true; decode the arguments with fromStrict()
```

The tool's input is `{ "messages": [...] }`. All take `components` to trim the catalog. The Anthropic tool is not `strict`: Anthropic's structured outputs and strict tools allow 24 optional and 16 union-typed parameters and no recursive definitions, far below this catalog, so the schema guides Claude without constraining it. Check the input with `validate()`. Claude Opus 5.5 and Sonnet 5.5 reject a forced `tool_choice`; keep it `auto` (the system prompt tells the model to call `send_surface`).

## Limits of the schemas

JSON Schema cannot say that a referenced id exists, that one component is the root, that every component is reachable from it, or which components a ButtonGroup or FormField accepts: `validate()` checks those. `DateTimeInput` min/max formats and the `length`/`numeric` "min or max" rule are left to the validator too. Generation schemas leave out component-level `@catalogId`/`@metadata`. Components may arrive inline in `createSurface` or in `updateComponents`; `validate()` checks both.

`strictSchema()` meets OpenAI's strict mode: no `oneOf`, `allOf`, `not`, `const`, `format` or length and range keywords (`pattern` stays, to keep component ids valid identifiers); every object closed; every property required, optional ones nullable. Every component lists `id` and `component` first: constrained decoders write properties in schema order, so the component's name decides the branch. For the full catalog it has 810 properties (limit 5,000), 520 enum values (limit 1,000) and nests 9 objects deep (limit 10). What strict mode cannot describe, free-form JSON, travels as JSON text in a sibling property named `<prop>Json`: the data model (`dataModelJson`), `updateDataModel.value` (`valueJson`), an event's `context` (`contextJson`), rows with open keys such as DataGrid `rows` (`rowsJson`), and untyped function arguments. `fromStrict()` drops the nulls (a `<prop>Json` of `"null"` too, except `valueJson`, where null deletes) and parses those fields back, so the result is plain A2UI. `@accessibility` is left out to keep answers short. Structured-output APIs bill the schema as input tokens: about 102 kB with descriptions, 71 kB with `descriptions: false` when the system prompt already describes the catalog.

## CLI

```sh
npx a2ui-agent validate answer.jsonl          # or - for stdin; --json for machine output, --relaxed for non-strict
npx a2ui-agent prompt --components Column,Text,Button
npx a2ui-agent schema --strict
```

`validate` exits 1 when the messages are invalid and prints each problem with its component and a JSON Pointer to it:

```
✗ 2 problem(s):
- Stat "requests": tone: Invalid enum value. Expected 'accent' | 'danger' | 'ai' | 'warning' | 'success' | 'neutral' | 'info', received 'purple'  (at /2/updateComponents/components/3/tone)
- message 3 (updateComponents): Component 'root' references non-existent component 'ghost' in field 'children[4]' (Dangling reference 'ghost' in component 'root')  (at /2)
```

## Licence

Apache-2.0, HorizonLoop SRL.
