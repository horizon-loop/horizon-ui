/* What the agent bridge (@horizonloop/ui/agent) adds to the A2UI spec, kind by kind (scripts/agent-manifest.ts builds
 * src/agent/manifest.gen.ts from both).
 *
 * Kinds are HorizonUI's exported names. A kind's state keys come from the A2UI spec (every `bind: true` prop of a kind listed
 * here) plus `state` below; each key's argument kind comes from its type in a2ui/catalog.json, unless `state` names it (kinds
 * and props the catalog leaves out). Every state key gets a `set<Key>` action; `verbs` add the rest. */

/** An action argument: a JSON type, `item` (a choice's value or label), `text` (a button's or item's text); `?` optional. */
export type ArgKind = "string" | "number" | "boolean" | "stringList" | "item" | "text";

export interface AgentKindSpec {
  /** State keys the catalog doesn't type for this kind, with their argument kind. */
  state?: Record<string, ArgKind>;
  /** Two-way props the A2UI basic catalog gives this kind (TextField `value`), which the HorizonUI spec doesn't repeat. */
  basic?: string[];
  /** State keys the bridge reports but no `set<Key>` action changes (an overlay's `open`: it has `open`/`close` verbs). */
  readOnly?: string[];
  /** Keys whose `set` takes one of the component's items. */
  choice?: string[];
  /** Verbs beyond `set<Key>`, with their arguments. */
  verbs?: Record<string, string[]>;
  /** Registers whenever the provider has a bridge (true), or only through `createAgent({ include })` (false). */
  auto: boolean;
  /** Its value can be private (password, one-time-code and card fields, `data-agent-secret`). */
  secret?: boolean;
  /** Its closed items hide other components: a step that can't find its component looks behind them. */
  reveals?: boolean;
  /** Counts as confirm-marked without a mark while guards are on (createAgent's default). */
  guarded?: boolean;
  /** Two-way props the bridge doesn't report (a Question's thread: content, not state). */
  omit?: string[];
  /** A person's decision: an agent reads it, and every action fails with "Needs a person". */
  person?: boolean;
}

const press = { press: ["text?"] };

export const AGENT_SPEC: Record<string, AgentKindSpec> = {
  TextField: { auto: true, secret: true, basic: ["value"], verbs: { clear: [] } },
  TextArea: { auto: true, secret: true, basic: ["value"], verbs: { clear: [] } },
  Select: { auto: true, choice: ["value"] },
  Checkbox: { auto: true, state: { checked: "boolean" }, verbs: { toggle: [] } },
  Switch: { auto: true, verbs: { toggle: [] } },
  RadioGroup: { auto: true, choice: ["value"] },
  SegmentedControl: { auto: true, choice: ["value"] },
  Button: { auto: true, verbs: press },
  IconButton: { auto: true, verbs: press },
  Tabs: { auto: true, state: { value: "item" }, choice: ["value"], reveals: true, verbs: { open: ["item"] } },
  Accordion: { auto: true, state: { value: "stringList" }, reveals: true, verbs: { open: ["item"], close: ["item"], toggle: ["item"] } },
  Dialog: { auto: true, state: { open: "boolean" }, readOnly: ["open"], verbs: { close: [], press: ["text"] } },
  Sheet: { auto: true, state: { open: "boolean" }, readOnly: ["open"], verbs: { close: [], press: ["text"] } },
  DropdownMenu: { auto: true, state: { open: "boolean" }, readOnly: ["open"], verbs: { open: [], close: [], press: ["text"] } },
  Combobox: { auto: true, state: { value: "item" } },
  InlineEdit: { auto: true, state: { value: "string" } },
  NumberField: { auto: true },
  ShortcutInput: { auto: true, state: { value: "stringList" } },
  Slider: { auto: true, state: { value: "number" } },
  TagInput: { auto: true, verbs: { add: ["string"], remove: ["string"], clear: [] } },
  SearchField: { auto: true, state: { value: "string" }, verbs: { clear: [] } },
  ColorSwatchPicker: { auto: true, state: { value: "item" } },
  ToggleButton: { auto: true, state: { pressed: "boolean" }, verbs: { toggle: [], press: [] } },
  Collapsible: { auto: true, state: { open: "boolean" }, readOnly: ["open"], reveals: true, verbs: { open: [], close: [], toggle: [] } },
  Popover: { auto: true, state: { open: "boolean" }, readOnly: ["open"], verbs: { open: [], close: [], toggle: [] } },
  Pagination: { auto: true, state: { value: "number" }, reveals: true, verbs: { next: [], previous: [] } },
  Sidebar: { auto: true, state: { value: "item", collapsed: "boolean" } },
  Stepper: { auto: true, verbs: { next: [], previous: [] } },
  CommandPalette: { auto: true, state: { open: "boolean", query: "string" }, readOnly: ["open"], verbs: { open: [], close: [], press: ["text"] } },
  ContextMenu: { auto: true, verbs: { press: ["text"] } },
  ConfirmPopover: { auto: true, state: { open: "boolean" }, readOnly: ["open"], guarded: true, verbs: { open: [], close: [], press: ["text?"] } },
  // The AI kit and the data components register only through createAgent({ include }); their parts never show alone.
  Question: { auto: false, state: { value: "stringList" }, omit: ["status", "thread"], verbs: { submit: [] } },
  PromptComposer: { auto: false, state: { value: "string", model: "string" }, verbs: { submit: [] } },
  ModelPicker: { auto: false, state: { value: "item" }, choice: ["value"] },
  DecisionCard: { auto: false, choice: ["value"], verbs: { select: ["item"], confirm: [] } },
  DiffReview: { auto: false, state: { pending: "number" }, omit: ["files"], readOnly: ["pending"] },
  DataGrid: { auto: false, state: { selected: "stringList" } },
  Tree: { auto: false, state: { selected: "item", expanded: "stringList" }, choice: ["selected"], verbs: { open: ["item"], close: ["item"] } },
  PermissionPrompt: { auto: false, state: { decided: "string" }, omit: ["decidedNote"], readOnly: ["decided"], person: true },
};
