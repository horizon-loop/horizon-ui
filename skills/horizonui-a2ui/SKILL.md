---
name: horizonui-a2ui
description: Generative UI with the HorizonUI A2UI catalog (https://horizonui.dev/a2ui/v1/catalog.json). Use when an agent or app should answer with HorizonUI surfaces (approvals, run summaries, forms, diffs, tables, plans), when writing or fixing A2UI 1.0 messages for that catalog, when rendering them with @horizonloop/a2ui (React), HorizonA2UI (SwiftUI), horizon-compose-a2ui (Compose on Android, desktop and iOS), horizon-a2ui (GPUI) or horizon.a2ui (zgx), or when wiring an agent with @a2ui/agent or @horizonloop/a2ui-agent.
---

# HorizonUI for A2UI

[A2UI](https://a2ui.org) 1.0 lets an agent answer with UI: a surface is a flat list of components from a catalog plus a
data model, sent as JSON messages; the app's renderer draws it and sends the user's actions back. HorizonUI is such a
catalog, `https://horizonui.dev/a2ui/v1/catalog.json`: the A2UI basic components drawn by HorizonUI (with extra
HorizonUI props) and the HorizonUI components an agent needs (forms, data, feedback, agent work). Every HorizonUI
renderer also draws the A2UI basic catalog under its own id, for agents that only know that one.

## Pick the task

| You are | Do |
|---|---|
| Writing a surface (messages) | Read [references/messages.md](references/messages.md), pick components in [references/components.md](references/components.md), validate. |
| Building an agent that answers with surfaces | Load the catalog with `@a2ui/agent`, put the processor's prompt snippet in the system prompt, check each streamed message. See "Agent side" below. |
| Rendering surfaces in an app | Add the renderer for the platform from [references/renderers.md](references/renderers.md). |
| Showing surfaces inside an MCP host | Ship the renderer in an MCP App. See `examples/a2ui-mcp-app` in the horizon-ui repository. |

## Rules that make a surface work

1. Messages state `"version": "1.0"`. `createSurface` names the catalog: `"catalogId": "https://horizonui.dev/a2ui/v1/catalog.json"`.
2. `updateComponents` sends a flat list; exactly one component has `"id": "root"`. Children are ids (`"children": ["a", "b"]`, `"child": "a"`). Ids are identifiers: letters, digits, `_`.
3. Prefer the specific component to an assembly: PermissionPrompt for an approval, DiffReview for a change, ToolRun for a tool call, PlanChecklist for a plan, Stat for a headline number, DataGrid or ResourceTable for rows, Markdown for prose.
4. Layout is Column and Row with `gap`; group related content in a Card with a `title`. Put every input in a FormField with a `label`.
5. One primary or accent Button per surface. Tones mean things: `success` done, `warning` needs attention, `danger` failed or destructive, `ai` produced by the agent, `info` neutral.
6. Bind instead of copying: a prop takes a literal or `{"@path": "/run/detail"}`; inputs write the user's value to their path (`⇄` props in the reference). Set the data with `updateDataModel`.
7. There is no `+`: build strings with `{"@call": "formatString", "args": {"value": "Hello ${/user/name}"}}`.
8. An action is `{"event": {"name": "settings.save", "context": {"name": {"@path": "/settings/name"}}}}`; the context reads the data model when the user acts.
9. Actions on one item of a list (a tree node, a grid row, a diff hunk, a plan item) carry the item in the action's `metadata.extensions.horizonui` (for DiffReview `onHunkDecision`: `fileIndex`, `hunkId`, `decision`). The table is at the end of [references/components.md](references/components.md). Don't put the item in `context` yourself.
10. Validation messages go in an input's `@checks` (`required`, `regex`, `length`, `email`, `numeric`), never in extra components.
11. Icon props take HorizonUI icon names: `Check`, `GitBranch`, `Terminal`, `Sparkles`, `Warning`, `File`, `Folder`, `Settings`.

## Validate before you ship a surface

```ts
import { CatalogConfig, validatePayload } from "@a2ui/agent";

const horizon = CatalogConfig.fromPath("node_modules/@horizonloop/a2ui/dist/catalog.json").catalog;
validatePayload([horizon], messages); // throws A2uiValidationError with the first problem
```

The playground at https://horizonui.dev/a2ui/#playground draws pasted messages live (light and dark) and lists the
actions they send. The repository's `a2ui/fixtures/*.json` are worked examples every renderer is checked against:
`approval-card`, `run-summary`, `settings-form`, `diff-review`.

## Agent side

```ts
import { A2uiGenerator, CatalogConfig, readRendererCapabilities } from "@a2ui/agent";

const generator = new A2uiGenerator([CatalogConfig.fromPath(".../catalog.json")]); // once
const processor = generator.createProcessor(readRendererCapabilities(requestMetadata)!); // per request
const system = `${yourRole}\n\n${processor.promptSnippet}`; // Express format by default

const stream = processor.openStream({ afterRejectedBlock: "continue" });
for await (const chunk of modelStream) for (const part of stream.feed(chunk)) send(part); // text, a2ui (checked messages), error
for (const part of stream.close()) send(part);
```

A renderer advertises the catalog in its capabilities: `{"1.0": {"supportedCatalogIds": ["https://horizonui.dev/a2ui/v1/catalog.json"]}}`.
`examples/a2ui-agent` in the horizon-ui repository is a runnable agent (OpenAI-compatible or Anthropic keys, and a
`--dry-run` that replays a recorded answer).

## References

- [references/components.md](references/components.md): every component by family, when to use it, its props, two-way props and item actions. Generated from the catalog.
- [references/messages.md](references/messages.md): the four messages, data binding, functions, checks and actions, with a complete surface.
- [references/renderers.md](references/renderers.md): install and use the renderer on web, SwiftUI, Compose (Android, desktop, iOS), GPUI and zgx, the agent package, and an MCP App.
