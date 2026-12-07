# Agent bridge: let an agent use a HorizonUI page

`@horizonloop/ui/agent` lets an agent read the components on a page and call their actions directly, instead of reading
pixels or the accessibility tree and clicking. A browser's own agent (through WebMCP) or your app's model loop gets three
tools: `snapshot`, `act` and `query`. On UI SDK's project-settings task (`scripts/agent-bench`, Sonnet through Claude
Code, medians of 3), an agent with these tools took 2 tool calls, 22.7k tokens and 11 s; with browser tools on the same
screen it took 17 calls, 240.2k tokens and 40 s.

The bridge is a preview: its tool names, fields and marks follow UI SDK's, so an agent that learned those works here.

## Connect

Create the bridge once, in the browser, and pass it to `HorizonProvider`. The components below register with it, portals
included; nested providers inherit it.

```tsx
import { HorizonProvider } from "@horizonloop/ui";
import { createAgent } from "@horizonloop/ui/agent";

const agent = createAgent();

export function App() {
  return (
    <HorizonProvider agent={agent}>
      <Settings />
    </HorizonProvider>
  );
}
```

Without an `agent` prop, components register nowhere and the bridge costs nothing at runtime. Apps that never import
`@horizonloop/ui/agent` don't ship it.

## Read and act

```ts
agent.snapshot();
// [{ ref: "c1", component: "TextField", label: "Project name", value: "Apollo", actions: ["setValue", "clear"] }, …,
//  { ref: "closed", component: "closed", closed: ["Members", "Notifications"], … }]

await agent.act({
  steps: [
    { ref: "Project name", action: "setValue", args: ["Atlas"] },
    { ref: "Visibility", action: "setValue", args: ["Internal"] },
    { ref: "Priya Shah", action: "press", args: ["Make admin"] },
    { ref: "Email > Weekly digest", action: "setChecked", args: [false] },
    { ref: "Save", action: "press" },
  ],
});
// { ok: true, steps: [{ step: 0, ref: "c1", changes: [...] }, …], values: { "c1 Project name": "Atlas", … } }
```

- **A step names its component** by ref (`"c3"`), by whole words of its label or row text (`"Priya Shah"` finds the menu on
  her row), by an item it offers (`"Members"` is a tab), or by its kind (`"dialog"`). Names match regardless of case and
  accents. A name that fits two components fails and lists their refs; put the place first, `"Email > Deploy failures"`.
- **Closed tabs and sections**: when nothing on the page fits a step, the bridge opens each closed tab, accordion section,
  collapsible and pagination page in turn, looks and puts it back. When exactly one place holds the component, it opens
  again and the step runs there. A step opens at most 24 places, each one `allow` decides.
- **Actions**: `setValue` (a value or an item's label), `setChecked`, `press` (alone, or with the text of a button or menu
  item: a row's menu runs the item without opening), `open`, `close`, `toggle`, and per kind `add`, `remove`, `next`,
  `previous`. `expect` checks a value, checked state or row text and changes nothing.
- **A set must take.** The bridge calls the component's own setter with source `"agent"`; a callback that cancels, or a
  parent that keeps its value, fails the step with what the component still holds. Steps run in order and stop at the
  first failure; the ones before stay done.
- `query({ text, within, kind, from, closed })` finds components and a list's items (from its props, without opening it);
  `closed: true` also reads closed tabs and sections. `subscribe(listener)` reports each change with its source.

## Permissions

```ts
const agent = createAgent({
  allow: async (step, { signal }) => !step.confirm || (await askThePerson(step, signal)),
  timeout: 5 * 60_000, // how long a step waits for allow
});
```

- `allow(step, { signal })` decides every resolved step and every place the bridge opens to look. Return `false` to refuse.
- Marks, on any element and everything inside it:
  - `data-agent-hidden`: left out of snapshot, query and subscribe; a step naming it says to ask the person.
  - `data-agent-confirm="Charges the card now."`: the step needs a person. Without `allow` it fails with "Needs a person".
  - `data-agent-secret`: values read `"[redacted]"` once filled.
- Guards (on by default): a `danger` Button, and ConfirmPopover's confirm, count as confirm-marked without a mark, also when
  pressed through their dialog. `createAgent({ guards: false })` turns them off.
- `<AgentConfirm agent={agent} />` shows a confirm step as a PermissionPrompt and answers it with the person's decision
  (Allow once, Always allow, or Deny with a note the agent reads). The agent can't see or press the prompt.

## Change details

Every `on…Change` callback gets a second argument: `{ source: "user" | "agent", cancel(), cancelled }`. `cancel()` keeps
the current value, for a person's change and an agent's alike. TextField and TextArea gain `onValueChange(value, details)`.

```tsx
<Select options={plans} value={plan} onValueChange={(next, details) => {
  if (details.source === "agent" && next === "enterprise") return details.cancel();
  setPlan(next);
}} />
```

## WebMCP

```ts
import { registerTools } from "@horizonloop/ui/agent";

const unregister = registerTools(agent, { allow: (step) => !step.confirm });
```

Registers the three tools with the browser's agent through `document.modelContext.registerTool`; a browser without it does
nothing. `allow` is required and runs after the bridge's. `snapshot` carries `readOnlyHint`; all three carry
`untrustedContentHint`; `act` carries `consequentialHint`.

## Your own model

`agentTools` (also `agent.tools`) holds the three definitions, `{ name, description, inputSchema }`. Hand them to your model
SDK as tools without `execute`, run the calls in the page, and return the JSON results:

```ts
import { agentTools } from "@horizonloop/ui/agent";

const tools = Object.fromEntries(agentTools.map((t) => [t.name, { description: t.description, inputSchema: jsonSchema(t.inputSchema) }]));
// In the page: result = t.name === "snapshot" ? agent.snapshot() : await agent[t.name](input)
```

## What a snapshot exposes

Only components registered under a provider with a bridge. Per component: its accessible name, nearby row text (up to 200
characters), its section path, its state, up to 10 choices, and an open dialog's text (up to 1,500 characters) and buttons.
It never reads unregistered DOM, cookies, storage or network data, and the bridge sends nothing anywhere: your app or the
browser's agent decides where results go. Page text people wrote reaches the model, so the tool descriptions say to treat
it as data. Password, one-time-code and card fields, and anything in `data-agent-secret`, read `"[redacted]"` everywhere,
error text included, and aren't remembered after they leave the page.

## Registered components

TextField, TextArea, SearchField, NumberField, Select, Combobox, Checkbox, Switch, RadioGroup, SegmentedControl,
ColorSwatchPicker, Slider, TagInput, ShortcutInput, InlineEdit, Button, IconButton, ToggleButton, Tabs, Accordion,
Collapsible, Pagination, Stepper, Sidebar, Dialog, Sheet, Popover, DropdownMenu, ContextMenu, ConfirmPopover and
CommandPalette. SplitButton registers as its Button and its menu. `MANIFEST` lists each kind's state keys and actions.

The AI kit and the data components register only when `createAgent({ include: [...] })` names them:

| Kind | What an agent gets |
| --- | --- |
| `Question` | `setValue` (options by label), `setOtherText`, `setMoreText`, `submit` |
| `PromptComposer` | `setValue`, `setModel`, `submit` |
| `ModelPicker` | `setValue` (a model by name) |
| `DecisionCard` | `select` (an option by title), `confirm` |
| `DiffReview` | Read-only: its hunks as items, the pending count |
| `DataGrid` | `setSelected` (rows by id or first-column text); rows through `query`, never whole in a snapshot |
| `Tree` | `setSelected`, `setExpanded`, `open` and `close` (nodes by label) |
| `PermissionPrompt` | Read-only: `decided`. Every action fails with "Needs a person", so an agent can't approve its own request |

Their rows, fields and buttons are parts of them. These parts never show on their own, whether the kind is included or
not. An agent sees a Question, not its Send button, and it never sees a PermissionPrompt's Allow button.

A component of your own joins through `useAgentNode` from `@horizonloop/ui/behaviors`: see `docs/build-a-component.md`.

## Reference

| `createAgent` option | |
| --- | --- |
| `allow(step, { signal })` | Decides each resolved step; may return a promise. |
| `timeout` | How long a step waits for `allow`, in ms. Default 5 minutes; then the step fails and the signal aborts. |
| `guards` | Danger Buttons and ConfirmPopover count as confirm-marked. Default `true`. |
| `include` | Opt-in kinds that register too. |

| Bridge | |
| --- | --- |
| `snapshot()` | The components on the page now. |
| `act({ steps }, { signal })` | Runs steps in order; `{ ok, error, steps, open, appeared, values }`. Calls queue. |
| `query({ text, within, kind, from, closed })` | Components and choices; `{ error }` for a bad call. |
| `subscribe(listener)` | Each change: `{ ref, component, label, row, key, value, previous, source }`. Returns the unsubscribe. |
| `tools` | The three tool definitions. |

Also: `registerTools(agent, { allow })`, `agentTools`, `AgentConfirm`, `MANIFEST`, and the browser global
`dist/browser/horizon-ui-agent.global.js` (`window.HorizonUIAgent`; load `horizon-ui.global.js` first).
