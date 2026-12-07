# @horizonloop/a2ui

HorizonUI for generative UI. An agent that speaks [A2UI](https://a2ui.org) 1.0 draws its answer with HorizonUI components: the HorizonUI catalog (`https://horizonui.dev/a2ui/v1/catalog.json`) and the A2UI basic catalog, both rendered with HorizonUI through the official `@a2ui/react` renderer. The same components are also an [OpenUI](https://www.openui.com) library.

## Install

```sh
npm install @horizonloop/a2ui @horizonloop/ui
```

React and React DOM 19 are peer dependencies. For OpenUI, also install `@openuidev/react-lang`.

Pages with no bundler load `dist/browser/a2ui.global.js` (`window.HorizonA2UI`; also on jsDelivr and unpkg) after
`@horizonloop/ui`'s `react.global.js` and `horizon-ui.global.js`, then call `HorizonA2UI.createHorizonProcessor`,
`HorizonA2UI.useA2uiSurfaces` and `HorizonA2UI.HorizonA2UISurface` as below, through `React.createElement`. Its
third-party licences are in `dist/browser/a2ui.global.LICENSES.txt`, SRI hashes in `dist/browser/integrity.json`.

## A2UI

```tsx
import "@horizonloop/ui/styles.css";
import { HorizonA2UISurface, createHorizonProcessor, useA2uiSurfaces } from "@horizonloop/a2ui";

// Once per conversation: the processor holds the surfaces the agent creates. User actions come back to you for the agent.
const processor = createHorizonProcessor((action) => sendToAgent(action));

// For every A2UI message (or batch) the agent sends:
processor.processMessages(messages);

export function AgentAnswer() {
  const surfaces = useA2uiSurfaces(processor);
  return surfaces.map((surface) => <HorizonA2UISurface key={surface.id} surface={surface} theme="dark" density="compact" />);
}
```

Data binding, actions, functions and validation checks are the A2UI renderer's. Inputs write the user's value to their bound data path; actions on list items (a diff hunk, a tree node, a grid row) carry the item in `metadata.extensions.horizonui`.

Give the agent the catalog: it ships as `@horizonloop/a2ui/catalog.json`, and `horizonCatalog` is the same catalog as an `@a2ui/web_core` `Catalog`.

To tell an agent what is wrong with a prop it sent, `explainProp(horizonCatalog, "PermissionPrompt", "action", value)` returns each fault with its JSON Pointer and what the catalog expects there (`expected one of "low", "medium", "high", got "extreme"`), judging a value-or-binding prop by the branch the value's keys match, where the renderer's own error names only the binding (`Either '@path' or 'path' must be provided`). `catalogPropNames` lists a component's props; `standInProp` gives a valid value for a prop, to check the rest of a payload past a bad one. Past the props, `explainMessage(message, catalogs)` lists every fault of a message's own fields (version, surfaceId, an unknown catalogId or key) and `structureFaults(messages, catalogs)` every fault of the tree strict validation rejects (no `root`, a child id no component has, an orphan), where the renderer stops at the first; `repairMessage` fixes what `explainMessage` reports and `catalogFor` picks a surface's catalog. `@horizonloop/a2ui-agent`'s `validate()` and the MCP server's `validate_a2ui` report with them.

To find a component's DOM from the host page (to pin a comment on a button, say), use the attributes on each component's host element, a stable public API: `data-a2ui-id` (the component id), `data-a2ui-type` (its catalog type) and `data-a2ui-path` (the data path its bindings resolve against: `/`, or `/items/2` for a templated instance, whose instances share the id). The surface's root element carries `data-a2ui-surface` (the surface id). The host element is `display: contents`; its children are the component's DOM.

```ts
const approve = surfaceEl.querySelector('[data-a2ui-id="approve"]');
```

## OpenUI

```tsx
import { HorizonOpenUIRenderer, horizonOpenUILibrary } from "@horizonloop/a2ui/openui";

const systemPrompt = horizonOpenUILibrary.prompt();

export function AgentAnswer({ response, streaming }: { response: string; streaming: boolean }) {
  return <HorizonOpenUIRenderer response={response} isStreaming={streaming} onAction={(e) => sendToAgent(e)} />;
}
```

`HorizonOpenUIRenderer` is OpenUI's `Renderer` with the HorizonUI library inside a `HorizonProvider`; pass `theme`, `density` and `scale` like the provider's. To use OpenUI's `Renderer` directly, put it inside a `HorizonProvider`: the components need one, and tooltips throw without it.

Programs start with `root = Column([...])`. Two-way props are reactive, so a `$variable` bound to an input follows what the user types. A child slot takes components only: the parser reports a string or a plain object there as a type mismatch. An input that takes A2UI checks takes OpenUI validation rules as its last prop, `rules` (`{ required: true, maxLength: 24 }`): the first failing rule shows once the user changes the value.

The library's spec, `horizonOpenUILibrary.toSpec()`, is in the repository as [`openui/library.json`](https://github.com/horizon-loop/horizon-ui/blob/main/openui/library.json), beside the conformance suite every HorizonUI OpenUI client runs ([`openui/`](https://github.com/horizon-loop/horizon-ui/tree/main/openui)).

## Licence

Apache-2.0, HorizonLoop SRL.
