/* What the HorizonUI A2UI catalog offers an agent, component by component (scripts/a2ui-catalog.ts builds the catalog from it).
 *
 * Every prop a component's docs list (scripts/docs-data.ts) is either named here or host-only by HOST_ONLY, so a new prop
 * fails tests/a2ui/catalog.test.ts until it is mapped or skipped. Types, enum values, defaults and descriptions come from the
 * TypeScript source; this table only says which props an agent gets, under which A2UI type, and when to use the component.
 *
 * Props map to A2UI types by their TypeScript type unless `kind` says otherwise:
 *   string, number, boolean, string[]      DynamicString, DynamicNumber, DynamicBoolean, DynamicStringList
 *   a union of string or number literals   a static enum
 *   ReactNode                              DynamicString (text); `kind: "child"` makes it a slot (ComponentId), `kind: "icon"` an icon name
 *   on<Event> callback                     Action
 *   objects and arrays                     their JSON Schema, derived from the TypeScript type
 */

export type Kind = "string" | "number" | "boolean" | "stringList" | "enum" | "child" | "children" | "action" | "icon" | "data";

/** A node of a catalog's JSON Schema, as far as the generator reads and writes it. */
export interface Schema {
  $ref?: string;
  type?: string;
  const?: string;
  enum?: (string | number)[];
  description?: string;
  default?: unknown;
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
  oneOf?: Schema[];
  allOf?: Schema[];
  additionalProperties?: boolean | Schema;
  allowedParents?: string[];
  allowedChildren?: string[];
  /** Other JSON Schema keywords (minItems, unevaluatedProperties, ...), carried through as written. */
  [keyword: string]: unknown;
}

/** An A2UI 1.0 catalog document (specification/v1_0/catalog_definition.json). */
export interface CatalogDocument {
  components: Record<string, Schema>;
  functions: Record<string, Schema>;
  $defs: Record<string, Schema>;
  [field: string]: unknown;
}

export interface PropSpec {
  /** Web prop the catalog prop reads, when the names differ (`label` from `children`). Absent from the docs: inherited from the DOM props. */
  from?: string;
  kind?: Kind;
  /** Two-way: the renderer writes the user's input back to the bound data path (the A2UI binder's setter). */
  bind?: boolean;
  /** Data props: a literal value, or a {"@path"} binding to it in the data model. */
  bindable?: boolean;
  required?: boolean;
  /** Replaces the description from the source. */
  description?: string;
  /** Replaces the schema derived from the TypeScript type. */
  schema?: Schema;
  /** Overrides inside a derived data schema, by dot path through properties and array items ("hunks.lines"); false drops it. */
  fields?: Record<string, Schema | false>;
  /** Action props: what the renderer attaches to the action as `metadata.extensions.horizonui`. */
  args?: string[];
}

export interface ComponentSpec {
  /** When an agent should pick this component; appended to the component's summary. */
  use: string;
  /** Merges with the A2UI basic catalog component of the same name (or `basicName`): its props first, then these. A web prop
   * named like a basic prop is that prop (enum values are merged, unless the spec maps the web prop to `false`). */
  basic?: boolean;
  /** The basic component this one merges into when the names differ (Stack is the basic Column); the catalog uses this name. */
  basicName?: string;
  /** Basic props HorizonUI makes optional (a Button may have a `label` instead of a `child`). */
  optional?: string[];
  /** Catalog props in order: `true` maps the web prop of the same name as is, `false` leaves a web prop out. */
  props: Record<string, PropSpec | boolean>;
  /** Supports A2UI validation checks (`@checks`). */
  checkable?: boolean;
  allowedChildren?: string[];
  allowedParents?: string[];
}

/** Props an agent never sets: React and DOM plumbing, forced visual states for demos, uncontrolled defaults and change callbacks
 * (the bound value replaces them). */
export const HOST_ONLY = /^(ref|className|style|id|tabIndex|state|aria-.+|.+ClassName|default[A-Z].*|on[A-Z]\w*Change)$/;

const INPUTS = ["TextField", "TextArea", "NumberField", "Select", "TagInput", "CheckBox", "Switch", "RadioGroup", "Slider", "SegmentedControl", "FileDrop", "DateTimeInput", "ChoicePicker"];

/** The agent-facing set, by family, in catalog order. */
export const FAMILIES: { family: string; components: string[] }[] = [
  { family: "Layout", components: ["Stack", "Inline", "Divider", "Tray", "Card"] },
  { family: "Actions", components: ["Button", "IconButton", "ButtonGroup", "SegmentedControl", "Link"] },
  { family: "Inputs", components: ["FormField", "TextField", "TextArea", "NumberField", "Checkbox", "RadioGroup", "Switch", "Select", "TagInput", "Slider", "FileDrop"] },
  { family: "Data", components: ["Badge", "Tag", "ResourceChip", "Avatar", "AvatarStack", "StatusPill", "DeltaPill", "Stat", "Sparkline", "PropertyGrid", "Timeline", "Tree", "ResourceTable", "DataGrid"] },
  { family: "Feedback", components: ["Banner", "InlineAlert", "ProgressBar", "ProgressSteps", "EmptyState", "ErrorCard"] },
  { family: "Navigation", components: ["Tabs", "Accordion", "Stepper"] },
  { family: "AI", components: ["Markdown", "CodeBlock", "ToolRun", "PlanChecklist", "PermissionPrompt", "DiffReview", "DecisionCard", "AgentStatus", "TokenUsage", "WorkflowGraph", "InsightCarousel", "Blueprint", "Question", "ReviewFinding"] },
];

const icon = (description = "Icon name from the HorizonUI icon set, e.g. \"GitBranch\", \"Sparkles\", \"Check\"."): PropSpec => ({ kind: "icon", description });
const children = (description: string, required = true): PropSpec => ({ kind: "children", required, description });
const action = (description?: string, args?: string[]): PropSpec => ({ kind: "action", ...(description ? { description } : {}), ...(args ? { args } : {}) });

export const SPEC: Record<string, ComponentSpec> = {
  /* ---------------------------------------------------------------- Layout */
  Stack: {
    basic: true, basicName: "Column",
    use: "Use to stack components vertically with even spacing; the default container for a surface.",
    props: { gap: { description: "Spacing step between children." } },
  },
  Inline: {
    basic: true, basicName: "Row",
    use: "Use to place components side by side: a row of badges, a label with its value, a toolbar of buttons.",
    props: { justify: false, align: false, gap: { description: "Spacing step between children." }, wrap: true },
  },
  Divider: {
    basic: true,
    use: "Use to separate groups of content; give it a label to title the group that follows.",
    props: { label: true, variant: true, orientation: false },
  },
  Tray: {
    use: "Use for a raised strip that holds controls, such as the actions under a form.",
    props: { children: children("Child component ids."), padding: true, radius: true },
  },
  Card: {
    basic: true, optional: ["child"],
    use: "Use to group related content under a title, with optional actions in the header and a footer.",
    props: {
      title: { kind: "string", description: "The card title." }, description: { kind: "string", description: "A line under the title." },
      actions: { kind: "child", description: "A component shown at the right of the header, usually an Inline of buttons." },
      footer: { kind: "child", description: "A component shown under the body, usually an Inline of buttons." },
      header: false, padding: true, elevation: true, interactive: true, disabled: true,
      onClick: action("Fires when an interactive card is clicked."),
    },
  },

  /* ---------------------------------------------------------------- Actions */
  Button: {
    basic: true, optional: ["child"],
    use: "Use for an action the user takes; one primary or accent button per surface.",
    props: {
      label: { from: "children", kind: "string", description: "The button text. Use instead of `child` for a plain text button." },
      size: true, loading: true, leading: icon("Icon name shown before the label."), trailing: false, fullWidth: true,
      disabled: { kind: "boolean", description: "Disables the button." },
    },
  },
  IconButton: {
    use: "Use for a compact action with a well-known icon (copy, refresh, close); the label becomes its tooltip.",
    props: {
      icon: { ...icon(), required: true }, label: { required: true, description: "Accessible name and tooltip." },
      onClick: action(), variant: true, size: true, selected: true, tooltip: true, loading: true,
      disabled: { kind: "boolean", description: "Disables the button." },
    },
  },
  ButtonGroup: {
    use: "Use to group related buttons.",
    props: { children: children("Button or IconButton ids."), attached: true },
    allowedChildren: ["Button", "IconButton"],
  },
  SegmentedControl: {
    use: "Use for a choice between 2-5 views or modes that applies at once.",
    props: { options: { required: true }, value: { bind: true, description: "The selected option value; bind it to read the choice." }, size: true, disabled: true },
  },
  Link: {
    use: "Use for navigation to a URL inside text-like content.",
    props: {
      label: { from: "children", kind: "string", required: true, description: "The link text." },
      href: { kind: "string", required: true, description: "The URL (http, https or mailto)." },
      external: true, muted: true,
    },
  },

  /* ---------------------------------------------------------------- Inputs */
  FormField: {
    use: "Use around every form input to give it a label, a hint and a validation message.",
    props: {
      label: true, child: { from: "children", kind: "child", required: true, description: "The input component id." },
      hint: true, message: true, validation: true, required: true, orientation: true,
    },
    allowedChildren: INPUTS,
  },
  TextField: {
    basic: true, checkable: true, optional: ["label"],
    use: "Use for short free text: a name, a URL, a search term.",
    props: {
      size: true, mono: true, clearable: true, leading: icon("Icon name shown inside the field, before the text."),
      disabled: { kind: "boolean", description: "Disables the field." },
      validation: false, trailing: false, emptyTrailing: false, onClear: false,
    },
  },
  TextArea: {
    checkable: true,
    use: "Use for multi-line text: a comment, a commit message, a prompt.",
    props: {
      value: { kind: "string", bind: true, required: true, description: "The text; bind it to read what the user types." },
      placeholder: { kind: "string", description: "Shown while the field is empty." },
      autoGrow: true, minRows: true, maxRows: true, mono: true,
      disabled: { kind: "boolean", description: "Disables the field." },
      validation: false, bare: false,
    },
  },
  NumberField: {
    checkable: true,
    use: "Use for a bounded number with a unit: a timeout, a count, a budget.",
    props: {
      value: { bind: true, required: true, description: "The number; bind it to read the user's value." },
      min: true, max: true, step: true, unit: true, size: true, mono: true,
      disabled: { kind: "boolean", description: "Disables the field." },
      leading: false, trailing: false, validation: false, emptyTrailing: false, clearable: false, onClear: false,
    },
  },
  Checkbox: {
    basic: true, basicName: "CheckBox",
    use: "Use for an independent yes/no option in a form; several may be checked.",
    props: { checked: false, children: false, description: true, disabled: true },
  },
  RadioGroup: {
    checkable: true,
    use: "Use for one choice among 2-6 options that all need to stay visible.",
    props: { options: { required: true }, value: { bind: true, description: "The selected option value; bind it to read the choice." }, orientation: true, disabled: true, children: false },
  },
  Switch: {
    checkable: true,
    use: "Use for a setting that takes effect at once (on/off).",
    props: {
      checked: { bind: true, required: true, description: "Whether it is on; bind it to read the setting." },
      label: { from: "children", kind: "string", description: "The setting's name." },
      size: true, disabled: true,
    },
  },
  Select: {
    checkable: true,
    use: "Use for one choice among many options in little space.",
    props: { options: { required: true }, value: { bind: true, description: "The selected option value; bind it to read the choice." }, placeholder: true, size: true, disabled: true, required: true, validation: false, open: false },
  },
  TagInput: {
    checkable: true,
    use: "Use for a free list of short values: labels, reviewers, file globs.",
    props: { value: { kind: "stringList", bind: true, required: true, description: "The tags; bind it to read the list." }, suggestions: true, placeholder: true, max: true, disabled: true, required: true, validation: false },
  },
  Slider: {
    basic: true, checkable: true,
    use: "Use to pick a value in a range where the exact number matters less than the position (temperature, threshold).",
    props: { showValue: true, marks: true, tone: true, disabled: true, step: false, format: false },
  },
  FileDrop: {
    use: "Use to ask the user for files.",
    props: {
      title: true, hint: true, accept: true, multiple: true, status: { bindable: true }, progress: true, disabled: true,
      onFiles: action("Fires when the user drops or picks files. The renderer attaches the files' names, sizes and types as `files`.", ["files"]),
    },
  },

  /* ---------------------------------------------------------------- Data */
  Badge: {
    use: "Use for a short status or count next to other content.",
    props: { label: { from: "children", kind: "string", required: true, description: "The badge text." }, tone: true, variant: true, size: true, icon: icon() },
  },
  Tag: {
    use: "Use for a neutral label or category; removable when the user may drop it.",
    props: { label: { from: "children", kind: "string", required: true, description: "The tag text." }, color: true, icon: icon(), onRemove: action("Shows a remove button; fires when it is pressed.") },
  },
  ResourceChip: {
    use: "Use to refer to a project, repository or service by name.",
    props: { name: { required: true }, monogram: true, color: true, avatarUrl: true, disabled: true, onClick: action() },
  },
  Avatar: {
    use: "Use to show a person or an agent.",
    props: { name: { required: true }, src: true, size: true, status: true, bot: true },
  },
  AvatarStack: {
    use: "Use to show who is involved (reviewers, participants) in little space.",
    props: { people: { required: true, bindable: true }, max: true, size: true },
  },
  StatusPill: {
    use: "Use for the state of a system or job (OK, syncing, error) as a compact readout.",
    props: { status: { bindable: true }, label: true, detail: true },
  },
  DeltaPill: {
    use: "Use for a metric value with its change since the previous period.",
    props: { value: { kind: "string", required: true, description: "The value, formatted (\"1.2k\", \"$40\")." }, delta: { required: true, description: "Change in percent, not a fraction: 12.4 means +12.4%, 0.9 means +0.9%." }, tone: true },
  },
  Stat: {
    use: "Use for a headline number: a KPI with its label, change and trend.",
    props: {
      label: { required: true }, value: { kind: "string", required: true, description: "The value, formatted." },
      delta: { kind: "number", description: "Change in percent, not a fraction: 12.4 means +12.4%, 0.9 means +0.9%." }, unit: true, spark: { bindable: true }, tone: true, icon: icon(),
    },
  },
  Sparkline: {
    use: "Use for a small trend line inside text, tables or cards.",
    props: { data: { required: true, bindable: true }, height: true, tone: true, area: true, animate: true, width: false },
  },
  PropertyGrid: {
    use: "Use for the properties of one object as key/value rows, optionally grouped.",
    props: { rows: { required: true, bindable: true, fields: { editable: false } }, collapsibleGroups: true, openGroups: false, onValueChange: false },
  },
  Timeline: {
    use: "Use for events in time order: a deployment history, an audit log.",
    props: { items: { required: true, bindable: true } },
  },
  Tree: {
    use: "Use for a hierarchy: files of a change, a dependency tree.",
    props: {
      nodes: { required: true, bindable: true },
      selected: { kind: "string", bind: true, description: "Id of the selected node; bind it to read the selection." },
      expanded: { kind: "stringList", description: "Ids of the nodes open at first." },
      indentGuides: true,
      onActivate: action("Fires when a node is opened (double click or Enter). The renderer attaches the node's id as `nodeId`.", ["nodeId"]),
      focused: false,
    },
  },
  ResourceTable: {
    use: "Use for a short list of resources with a status each (services, buckets, jobs).",
    props: { rows: { required: true, bindable: true }, fill: false },
  },
  DataGrid: {
    use: "Use for tabular data with sorting and row selection.",
    props: {
      columns: { required: true, description: "The columns: a key into each row, a header, and optional width, alignment and sorting." },
      rows: {
        required: true, bindable: true, description: "One object per row: an `id` plus a value for each column key.",
        schema: { type: "array", items: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
      },
      sort: { description: "Sort at first: a column key and a direction." },
      selectable: true, selected: { kind: "stringList", bind: true, description: "Ids of the selected rows; bind it to read the selection." },
      resizableColumns: true, stickyHeader: true, density: true,
      maxHeight: { kind: "number", description: "Height in px after which the body scrolls." },
      loading: true,
      onRowActivate: action("Fires when a row is opened (double click or Enter). The renderer attaches the row's id as `rowId`.", ["rowId"]),
      emptyState: false, rowClassName: false,
    },
  },

  /* ---------------------------------------------------------------- Feedback */
  Banner: {
    use: "Use for a message about the whole surface: an outage, a required update.",
    props: {
      tone: true, title: true, text: { from: "children", kind: "string", description: "The message." },
      action: { kind: "child", description: "A component at the end of the banner, usually a Button." },
      onDismiss: action("Shows a close button; fires when it is pressed."), open: false,
    },
  },
  InlineAlert: {
    use: "Use for a note or warning about the content around it.",
    props: { tone: true, title: true, text: { from: "children", kind: "string", description: "The message." }, icon: icon() },
  },
  ProgressBar: {
    use: "Use for the progress of one task.",
    props: { value: true, max: true, indeterminate: true, tone: true, size: true, label: true, showValue: true },
  },
  ProgressSteps: {
    use: "Use for the stages of a pipeline or build and where it is now.",
    props: { steps: { required: true, bindable: true }, orientation: true },
  },
  EmptyState: {
    use: "Use when a view has nothing to show yet, with a next step.",
    props: { title: { required: true }, description: true, icon: icon(), actions: { kind: "child", description: "A component under the text, usually a Button." }, size: true },
  },
  ErrorCard: {
    use: "Use to report a failure with its details and a retry.",
    props: { title: true, message: true, stack: true, onRetry: action("Shows a Retry button; fires when it is pressed."), onReport: action("Shows a Report button; fires when it is pressed."), open: false },
  },

  /* ---------------------------------------------------------------- Navigation */
  Tabs: {
    basic: true,
    use: "Use to split related content into views the user switches between.",
    props: { variant: true, size: true, items: false, value: false, onClose: false, children: false },
  },
  Accordion: {
    use: "Use for sections the user opens one at a time: FAQ, details, logs.",
    props: {
      items: { required: true, fields: { content: { $ref: "common_types.json#/$defs/ComponentId", description: "The id of the component shown when the section is open." } } },
      type: true, variant: true, value: { kind: "stringList", description: "Values of the sections open at first." },
    },
  },
  Stepper: {
    use: "Use for a multi-step task the user walks through in order (a setup wizard).",
    props: {
      steps: { required: true, description: "The steps, in order." },
      current: { bind: true, description: "Index of the current step; bind it to follow the user." },
      children: children("One child per step; the current step's child shows under the steps.", false),
      onFinish: action("Fires when the user finishes the last step."),
    },
  },

  /* ---------------------------------------------------------------- AI */
  Markdown: {
    use: "Use for prose answers: paragraphs, lists, tables, code fences.",
    props: { source: { required: true }, streaming: true, onCopyCode: false, trailing: false },
  },
  CodeBlock: {
    use: "Use for code the user may copy, apply or insert.",
    props: {
      code: { required: true }, language: true, filename: true, variant: { description: "\"diff\" colours lines starting with + and -." },
      showLineNumbers: true, wrap: true, maxHeight: true, label: true, applied: true,
      onApply: action("Shows an Apply button; fires when it is pressed."), onInsert: action("Shows an Insert button; fires when it is pressed."),
      onCopy: false, lines: false,
    },
  },
  ToolRun: {
    use: "Use to show one tool call the agent made, with its status and result.",
    props: { call: { required: true, bindable: true }, open: false },
  },
  PlanChecklist: {
    use: "Use for the agent's plan and its progress.",
    props: {
      items: { required: true, bindable: true }, title: true, variant: true,
      onToggle: action("Fires when the user ticks a step. The renderer attaches the step's id as `itemId`.", ["itemId"]),
    },
  },
  PermissionPrompt: {
    use: "Use to ask the user to approve one risky action (a command, a file write) before the agent runs it.",
    props: {
      action: { required: true, bindable: true }, title: true, description: true, assistantName: true,
      decided: { kind: "string", bind: true, description: "The decision: \"allow-once\", \"allow-always\" or \"deny\". The renderer writes it when the user decides; bind it to read it." },
      decidedNote: { bind: true, description: "The note the user added to the decision." },
      onDecision: action("Fires after the user decides; `decided` and `decidedNote` hold the answer."),
      defaultNoteOpen: false,
    },
  },
  DiffReview: {
    use: "Use to have the user review a multi-file change hunk by hunk.",
    props: {
      files: {
        required: true, bindable: true, bind: true,
        fields: {
          kind: false,
          "hunks.header": { type: "string", description: "The hunk header, \"@@ -a,b +c,d @@\"; its numbers start the line numbers." },
          "hunks.lines": { type: "array", items: { type: "string" }, description: "The hunk's lines in unified diff form, each starting with \"+\", \"-\" or a space." },
        },
      },
      view: { kind: "enum", description: "Layout at first." },
      onHunkDecision: action("Fires when the user accepts or rejects a hunk. The renderer writes the hunk's `status` into `files` and attaches `fileIndex`, `hunkId` and `decision`.", ["fileIndex", "hunkId", "decision"]),
      onAcceptAll: action("Shows Accept all; fires after every pending hunk is accepted."),
      onRejectAll: action("Shows Reject all; fires after every pending hunk is rejected."),
    },
  },
  DecisionCard: {
    use: "Use to have the user pick one of 2-4 approaches, with pros, cons and your recommendation.",
    props: {
      options: { required: true }, title: true,
      value: { bind: true, description: "The chosen option id; bind it to read the choice." },
      onConfirm: action("Fires when the user confirms; `value` holds the choice."),
    },
  },
  AgentStatus: {
    use: "Use for what an agent is doing right now.",
    props: { state: { bindable: true }, name: true, detail: true, model: true, elapsedMs: true, compact: true },
  },
  TokenUsage: {
    use: "Use for spend and token totals over a period.",
    props: { input: true, output: true, cached: true, cost: true, currency: true, budget: true, period: true, history: { bindable: true } },
  },
  WorkflowGraph: {
    use: "Use for a pipeline or agent workflow as boxes and arrows.",
    props: {
      nodes: { required: true, bindable: true }, edges: { required: true, bindable: true }, direction: true,
      onNodeClick: action("Fires when a node is clicked. The renderer attaches the node's id as `nodeId`.", ["nodeId"]),
    },
  },
  InsightCarousel: {
    use: "Use for several metric findings the user pages through.",
    props: { insights: { required: true, bindable: true }, pageSize: true, page: false },
  },
  Blueprint: {
    use: "Use to explain how a system fits together: its parts in groups, the calls and data between them, and flows the user steps through. For the live status of a pipeline use WorkflowGraph.",
    props: {
      title: { required: true }, nodes: { required: true, bindable: true }, groups: { bindable: true }, edges: { required: true, bindable: true }, flows: { bindable: true },
      flow: { bind: true, description: "Id of the flow shown; bind it to follow the user's pick." },
      step: { bind: true, description: "Index of the current step of the flow, from 0; bind it to follow the user." },
      level: { bind: true, description: "Id of the open group, \"\" for the whole diagram; bind it to follow the user." },
      onNodeClick: action("Fires when a node is clicked. The renderer attaches the node's id as `nodeId`.", ["nodeId"]),
      height: true,
    },
  },
  Question: {
    use: "Use to ask the user one question with 2-6 answers (or several, with `multiple`), each with its gains, costs and your recommendation; the thread carries the follow-up. Prefer it to DecisionCard.",
    props: {
      title: { required: true }, description: true, options: { required: true, bindable: true }, multiple: true, allowOther: true, allowMore: true,
      value: { kind: "stringList", bind: true, description: "Ids of the picked options, plus \"other\" for the Other row or \"more\" for Tell me more; bind it to read the answer." },
      otherText: { bind: true, description: "The Other row's text; bind it to read it." },
      moreText: { bind: true, description: "The Tell me more field's text, what the user wants explained; it opens under the row once Tell me more is picked, and Send reads Ask. Bind it to read it." },
      morePlaceholder: { description: "The Tell me more field's placeholder, e.g. \"What should the agent explain?\"." },
      submitLabel: { description: "The send button's label, \"Send answer\" when unset. It reads \"Ask\" while Tell me more is the pick." },
      status: { kind: "string", bind: true, description: "\"open\", \"sending\" or \"answered\". The renderer writes \"answered\" when the user sends; write \"sending\" while you act on the answer." },
      thread: { bindable: true, bind: true, description: "The conversation about the question, oldest first. The renderer appends the user's replies (author \"You\"); append yours with `agent: true`." },
      onSubmit: action("Fires when the user sends the answer; `value`, `otherText` and `moreText` hold it (put them in the event's context)."),
      onReply: action("Shows the reply field; fires with each reply. The renderer appends it to `thread` and attaches its text as `text`.", ["text"]),
      disabled: true, open: false,
    },
  },
  ReviewFinding: {
    use: "Use to present code review findings: each with its severity, the flagged lines, your reasoning and a suggested fix the user can apply, reply to or dismiss.",
    props: {
      findings: {
        required: true, bindable: true, bind: true,
        description: "Every finding of the review; the open one shows as a card and the rest as a list under it. The renderer writes each finding's `status` and appends the user's replies.",
      },
      active: { kind: "string", bind: true, description: "Id of the open finding; bind it to follow the user." },
      applyHint: true, disabled: true,
      onApplyFix: action("Fires when the user applies a finding's fix. The renderer sets its `status` to \"applying\" and attaches its id as `findingId`; set \"resolved\" when the fix is in.", ["findingId"]),
      onReply: action("Fires with each reply. The renderer appends it to the finding's `replies` and attaches `findingId` and `text`.", ["findingId", "text"]),
      onDismiss: action("Fires when the user dismisses a finding. The renderer sets its `status` to \"dismissed\" and attaches `findingId`.", ["findingId"]),
      onReopen: action("Fires when the user reopens a resolved or dismissed finding. The renderer sets its `status` to \"open\" and attaches `findingId`.", ["findingId"]),
    },
  },
};

/** The name a HorizonUI component has in the catalog: its web name, or the basic component it merges into (Stack → Column). */
export function catalogName(web: string): string {
  return SPEC[web]?.basicName ?? web;
}
