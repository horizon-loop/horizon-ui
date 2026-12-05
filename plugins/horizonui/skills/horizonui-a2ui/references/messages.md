# A2UI 1.0 messages for the HorizonUI catalog

An agent sends JSON messages, as one array or one at a time. Each states `"version": "1.0"` and one operation.

| Message | Does |
|---|---|
| `createSurface` | Opens a surface: `surfaceId`, `catalogId` (`https://horizonui.dev/a2ui/v1/catalog.json`). May carry `components` and `dataModel` too. |
| `updateComponents` | Adds or replaces components on a surface: a flat list; one has `"id": "root"`. A component with an existing id replaces it. |
| `updateDataModel` | Writes `value` at `path` (`"/"` for the whole model). Bound props and the inputs follow it. |
| `deleteSurface` | Closes a surface. |

## A complete surface

A form that reads the data model, checks its input and sends the user's choices back:

```json
[
  { "version": "1.0", "createSurface": { "surfaceId": "deploy", "catalogId": "https://horizonui.dev/a2ui/v1/catalog.json" } },
  { "version": "1.0", "updateComponents": { "surfaceId": "deploy", "components": [
    { "id": "root", "component": "Card", "title": "Deploy to staging", "description": { "@path": "/deploy/branch" }, "child": "form", "footer": "actions" },
    { "id": "form", "component": "Column", "gap": 3, "children": ["envField", "notesField"] },
    { "id": "envField", "component": "FormField", "label": "Environment", "child": "env" },
    { "id": "env", "component": "Select", "value": { "@path": "/deploy/env" },
      "options": [{ "value": "staging", "label": "Staging" }, { "value": "preview", "label": "Preview" }] },
    { "id": "notesField", "component": "FormField", "label": "Release notes", "child": "notes" },
    { "id": "notes", "component": "TextArea", "value": { "@path": "/deploy/notes" },
      "@checks": [{ "condition": { "@call": "required", "args": { "value": { "@path": "/deploy/notes" } } }, "message": "Say what changed." }] },
    { "id": "actions", "component": "Row", "justify": "end", "children": ["deploy"] },
    { "id": "deploy", "component": "Button", "variant": "primary", "label": "Deploy",
      "action": { "event": { "name": "deploy.start", "context": { "env": { "@path": "/deploy/env" }, "notes": { "@path": "/deploy/notes" } } } } }
  ] } },
  { "version": "1.0", "updateDataModel": { "surfaceId": "deploy", "path": "/", "value": {
    "deploy": { "branch": "feature/invoice-totals", "env": "staging", "notes": "" } } } }
]
```

When the user presses Deploy, the renderer sends the agent an action with `name: "deploy.start"`, the `surfaceId`,
the `sourceComponentId` (`deploy`) and the `context` resolved from the data model at that moment:
`{"env": "staging", "notes": "Totals move to InvoiceTotals"}`.

## Values

| Write | Means |
|---|---|
| `"Ready"`, `3`, `true`, `[...]`, `{...}` | A literal. Lists and objects (rows, items, files) are literals too, or a binding to one. |
| `{"@path": "/run/detail"}` | Bound to the data model (JSON Pointer). Absolute, or relative inside a template. |
| `{"@call": "formatString", "args": {"value": "Run ${/run/id}: ${/run/status}"}}` | A function call. `formatString` is how to join text and data. |

Functions in the catalog: `formatString`, `formatNumber`, `formatCurrency`, `formatDate`, `pluralize`, `openUrl`,
`required`, `regex`, `length`, `numeric`, `email`, `and`, `or`, `not`.

## Inputs and checks

- Bind each input's value (`value`, `checked`, `selected`, ... marked `⇄` in components.md) to a path; the renderer writes the user's value there.
- `@checks` is a list of `{ "condition": <call>, "message": "..." }`. The input shows the message while the condition is false; a Button with `@checks` stays disabled until they pass.

## Actions

- `{"event": {"name": "...", "context": {...}}}` sends the agent an action; `context` values may be bindings.
- `{"functionCall": {"@call": "openUrl", "args": {"url": "https://..."}}}` runs a function on the renderer instead.
- On one item of a list, HorizonUI adds the item to the action's `metadata.extensions.horizonui` (see "Item actions" in components.md). For a DiffReview hunk, the agent receives `{"fileIndex": 0, "hunkId": "h1", "decision": "accepted"}` there and the `context` the event declared.

## Updating a surface

Send only what changes:

```json
{ "version": "1.0", "updateDataModel": { "surfaceId": "deploy", "path": "/deploy/status", "value": "running" } }
```

Replace one component by sending it again under its id with `updateComponents`; its parent keeps pointing at it.
