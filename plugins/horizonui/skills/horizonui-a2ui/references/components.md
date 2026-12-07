# HorizonUI A2UI components

Every component of the HorizonUI catalog (`https://horizonui.dev/a2ui/v1/catalog.json`), by family, with when to use it and its props.
Generated from the catalog; the full JSON Schema of each prop is in the catalog itself.

- `*` marks a required prop.
- `⇄` marks a two-way prop: the renderer writes the user's value to its bound path, so bind it with `{"@path": ...}`.
- `id` and `component` are on every component, and `weight` (its share of a Row or Column) on most; they are left out below.

## Basic

| Component | Use it for | Props |
|---|---|---|
| Text | Text with simple Markdown (bold, italics, headings). Use for headings, labels and short prose; use Markdown for longer prose. | `text`*, `variant` |
| Image | An image from a URL. Use for a screenshot, a chart image, an avatar or a header picture (`variant`). | `url`*, `description`, `fit`, `variant` |
| Icon | A basic-catalog icon by name, or an SVG path. HorizonUI components take HorizonUI icon names in their own icon props instead. | `name`* |
| Video | A video player for a URL. | `url`*, `posterUrl` |
| AudioPlayer | An audio player for a URL. | `url`*, `description` |
| List | A scrolling list of children, vertical or horizontal. Use with a template to repeat one component per item of a data list. | `children`*, `direction`, `align` |
| Modal | A dialog its trigger component opens. Use for detail the user asks for, not for the main answer. | `trigger`*, `content`* |
| ChoicePicker | A component that allows selecting one or more options from a list. | `@checks`, `label`, `variant`, `options`*, `value`* ⇄, `displayStyle`, `filterable` |
| DateTimeInput | A date and/or time input bound to the data model, in RFC 3339 values. | `@checks`, `value`* ⇄, `enableDate`, `enableTime`, `min`, `max`, `label` |

## Layout

| Component | Use it for | Props |
|---|---|---|
| Column | Vertical flex layout with a fixed gap scale. Use to stack components vertically with even spacing; the default container for a surface. | `children`*, `justify`, `align`, `gap` |
| Row | Horizontal flex layout. Use to place components side by side: a row of badges, a label with its value, a toolbar of buttons. | `children`*, `justify`, `align`, `gap`, `wrap` |
| Divider | 1px hairline. Use to separate groups of content; give it a label to title the group that follows. | `axis`, `label`, `variant` |
| Tray | Raised tactile container for toolbars, action bars and palettes. Use for a raised strip that holds controls, such as the actions under a form. | `children`*, `padding`, `radius` |
| Card | A surface that groups related content. Use to group related content under a title, with optional actions in the header and a footer. | `child`, `title`, `description`, `actions`, `footer`, `padding`, `elevation`, `interactive`, `disabled`, `onClick` |

## Actions

| Component | Use it for | Props |
|---|---|---|
| Button | The primary action control. Use for an action the user takes; one primary or accent button per surface. | `@checks`, `child`, `variant`, `action`*, `label`, `size`, `loading`, `leading`, `fullWidth`, `disabled` |
| IconButton | Square icon-only button with an accessible name and a tooltip. Use for a compact action with a well-known icon (copy, refresh, close); the label becomes its tooltip. | `icon`*, `label`*, `onClick`, `variant`, `size`, `selected`, `tooltip`, `loading`, `disabled` |
| ButtonGroup | Groups related buttons. Use to group related buttons. | `children`*, `attached` |
| SegmentedControl | Exclusive choice in a pill well. Use for a choice between 2-5 views or modes that applies at once. | `options`*, `value` ⇄, `size`, `disabled` |
| Link | Inline text link. Use for navigation to a URL inside text-like content. | `label`*, `href`*, `external`, `muted` |

## Inputs

| Component | Use it for | Props |
|---|---|---|
| FormField | Label, hint and validation message around an input. Use around every form input to give it a label, a hint and a validation message. | `label`, `child`*, `hint`, `message`, `validation`, `required`, `orientation` |
| TextField | Single-line text input in a sunken well. Use for short free text: a name, a URL, a search term. | `@checks`, `label`, `value`* ⇄, `placeholder`, `variant`, `size`, `mono`, `clearable`, `leading`, `disabled` |
| TextArea | Multi-line text input in a sunken well. Use for multi-line text: a comment, a commit message, a prompt. | `@checks`, `value`* ⇄, `placeholder`, `autoGrow`, `minRows`, `maxRows`, `mono`, `disabled` |
| NumberField | Numeric input with stacked stepper chevrons. Use for a bounded number with a unit: a timeout, a count, a budget. | `@checks`, `value`* ⇄, `min`, `max`, `step`, `unit`, `size`, `mono`, `disabled` |
| CheckBox | Checkbox with a well box that turns to ink when checked. Use for an independent yes/no option in a form; several may be checked. | `@checks`, `label`*, `value`* ⇄, `description`, `disabled` |
| RadioGroup | Exclusive choice. Use for one choice among 2-6 options that all need to stay visible. | `@checks`, `options`*, `value` ⇄, `orientation`, `disabled` |
| Switch | On/off switch. Use for a setting that takes effect at once (on/off). | `@checks`, `checked`* ⇄, `label`, `size`, `disabled` |
| Select | Single choice from a list. Use for one choice among many options in little space. | `@checks`, `options`*, `value` ⇄, `placeholder`, `size`, `disabled`, `required` |
| TagInput | Free-form tags. Use for a free list of short values: labels, reviewers, file globs. | `@checks`, `value`* ⇄, `suggestions`, `placeholder`, `max`, `disabled`, `required` |
| Slider | Slider with a well track, keycap thumbs and a value bubble while dragging. Use to pick a value in a range where the exact number matters less than the position (temperature, threshold). | `@checks`, `label`, `min`, `max`*, `value`* ⇄, `steps`, `showValue`, `marks`, `tone`, `disabled` |
| FileDrop | Dashed drop zone. Use to ask the user for files. | `title`, `hint`, `accept`, `multiple`, `status`, `progress`, `disabled`, `onFiles` |

## Data

| Component | Use it for | Props |
|---|---|---|
| Badge | Small status label. Use for a short status or count next to other content. | `label`*, `tone`, `variant`, `size`, `icon` |
| Tag | Neutral label chip with an optional categorical dot, icon and remove button. Use for a neutral label or category; removable when the user may drop it. | `label`*, `color`, `icon`, `onRemove` |
| ResourceChip | Reference to a project, repo or service. Use to refer to a project, repository or service by name. | `name`*, `monogram`, `color`, `avatarUrl`, `disabled`, `onClick` |
| Avatar | Person or agent avatar. Use to show a person or an agent. | `name`*, `src`, `size`, `status`, `bot` |
| AvatarStack | Overlapping avatars with a "+N" overflow chip. Use to show who is involved (reviewers, participants) in little space. | `people`*, `max`, `size` |
| StatusPill | Keycap status readout. Use for the state of a system or job (OK, syncing, error) as a compact readout. | `status`, `label`, `detail` |
| DeltaPill | A metric value with its change. Use for a metric value with its change since the previous period. | `value`*, `delta`*, `tone` |
| Stat | A headline metric. Use for a headline number: a KPI with its label, change and trend. | `label`*, `value`*, `delta`, `unit`, `spark`, `tone`, `icon` |
| Sparkline | Minimal trend line. Use for a small trend line inside text, tables or cards. | `data`*, `height`, `tone`, `area`, `animate` |
| PropertyGrid | Two-column key/value list with optional collapsible groups and inline-editable values. Use for the properties of one object as key/value rows, optionally grouped. | `rows`*, `collapsibleGroups` |
| Timeline | Vertical event list on a 1px rail. Use for events in time order: a deployment history, an audit log. | `items`* |
| Tree | File and project tree. Use for a hierarchy: files of a change, a dependency tree. | `nodes`*, `selected` ⇄, `expanded`, `indentGuides`, `onActivate` |
| ResourceTable | Compact resource listing. Use for a short list of resources with a status each (services, buckets, jobs). | `rows`* |
| DataGrid | Data grid with sortable headers, row selection, resizable columns, a sticky header and loading rows. Use for tabular data with sorting and row selection. | `columns`*, `rows`*, `sort`, `selectable`, `selected` ⇄, `resizableColumns`, `stickyHeader`, `density`, `maxHeight`, `loading`, `onRowActivate` |

## Feedback

| Component | Use it for | Props |
|---|---|---|
| Banner | Full-width status strip. Use for a message about the whole surface: an outage, a required update. | `tone`, `title`, `text`, `action`, `onDismiss` |
| InlineAlert | A tinted callout placed inside content. Use for a note or warning about the content around it. | `tone`, `title`, `text`, `icon` |
| ProgressBar | Determinate or indeterminate bar. Use for the progress of one task. | `value`, `max`, `indeterminate`, `tone`, `size`, `label`, `showValue` |
| ProgressSteps | Ordered build/task steps joined by connectors. Use for the stages of a pipeline or build and where it is now. | `steps`*, `orientation` |
| EmptyState | Centred placeholder for a view with nothing to show. Use when a view has nothing to show yet, with a next step. | `title`*, `description`, `icon`, `actions`, `size` |
| ErrorCard | A failure summary with an expandable stack trace, Retry and Copy. Use to report a failure with its details and a retry. | `title`, `message`, `stack`, `onRetry`, `onReport` |

## Navigation

| Component | Use it for | Props |
|---|---|---|
| Tabs | Tabbed navigation. Use to split related content into views the user switches between. | `tabs`*, `variant`, `size` |
| Accordion | Stacked disclosures. Use for sections the user opens one at a time: FAQ, details, logs. | `items`*, `type`, `variant`, `value` |
| Stepper | A numbered wizard. Use for a multi-step task the user walks through in order (a setup wizard). | `steps`*, `current` ⇄, `children`, `onFinish` |

## AI

| Component | Use it for | Props |
|---|---|---|
| Markdown | Markdown-lite renderer, no dependencies. Use for prose answers: paragraphs, lists, tables, code fences. | `source`*, `streaming` |
| CodeBlock | A fenced code surface. Use for code the user may copy, apply or insert. | `code`*, `language`, `filename`, `variant`, `showLineNumbers`, `wrap`, `maxHeight`, `label`, `applied`, `onApply`, `onInsert` |
| ToolRun | One tool call as a raised keycap row. Use to show one tool call the agent made, with its status and result. | `call`* |
| PlanChecklist | A plan as a checklist. Use for the agent's plan and its progress. | `items`*, `title`, `variant`, `onToggle` |
| PermissionPrompt | The approval tray for one risky action. Use to ask the user to approve one risky action (a command, a file write) before the agent runs it. | `action`*, `title`, `description`, `assistantName`, `decided` ⇄, `decidedNote` ⇄, `onDecision` |
| DiffReview | A review surface for a multi-file change. Use to have the user review a multi-file change hunk by hunk. | `files`* ⇄, `view`, `onHunkDecision`, `onAcceptAll`, `onRejectAll` |
| DecisionCard | A choice for the user to make. Use to have the user pick one of 2-4 approaches, with pros, cons and your recommendation. | `options`*, `title`, `value` ⇄, `onConfirm` |
| AgentStatus | The agent's live state. Use for what an agent is doing right now. | `state`, `name`, `detail`, `model`, `elapsedMs`, `compact` |
| TokenUsage | Spend and token totals for a period. Use for spend and token totals over a period. | `input`, `output`, `cached`, `cost`, `currency`, `budget`, `period`, `history` |
| WorkflowGraph | A flow diagram. Use for a pipeline or agent workflow as boxes and arrows. | `nodes`*, `edges`*, `direction`, `onNodeClick` |
| InsightCarousel | Metric cards a page at a time, with previous and next buttons, one dot per page and a "Page N of M" status. Use for several metric findings the user pages through. | `insights`*, `pageSize` |
| Blueprint | An architecture canvas. Use to explain how a system fits together: its parts in groups, the calls and data between them, and flows the user steps through. For the live status of a pipeline use WorkflowGraph. | `title`*, `nodes`*, `groups`, `edges`*, `flows`, `flow` ⇄, `step` ⇄, `level` ⇄, `onNodeClick`, `height` |
| Question | A question for the user. Use to ask the user one question with 2-6 answers (or several, with `multiple`), each with its gains, costs and your recommendation; the thread carries the follow-up. Prefer it to DecisionCard. | `title`*, `description`, `options`*, `multiple`, `allowOther`, `allowMore`, `value` ⇄, `otherText` ⇄, `moreText` ⇄, `morePlaceholder`, `submitLabel`, `status` ⇄, `thread` ⇄, `onSubmit`, `onReply`, `disabled` |
| ReviewFinding | One code review finding, ready to act on. Use to present code review findings: each with its severity, the flagged lines, your reasoning and a suggested fix the user can apply, reply to or dismiss. | `findings`* ⇄, `active` ⇄, `applyHint`, `disabled`, `onApplyFix`, `onReply`, `onDismiss`, `onReopen` |

## Item actions

Actions on one item of a list carry the item in the action's `metadata.extensions.horizonui`, next to the `context`
the action declares:

| Component | Action | `metadata.extensions.horizonui` |
|---|---|---|
| FileDrop | `onFiles` | `files` |
| Tree | `onActivate` | `nodeId` |
| DataGrid | `onRowActivate` | `rowId` |
| PlanChecklist | `onToggle` | `itemId` |
| DiffReview | `onHunkDecision` | `fileIndex`, `hunkId`, `decision` |
| WorkflowGraph | `onNodeClick` | `nodeId` |
| Blueprint | `onNodeClick` | `nodeId` |
| Question | `onReply` | `text` |
| ReviewFinding | `onApplyFix` | `findingId` |
| ReviewFinding | `onReply` | `findingId`, `text` |
| ReviewFinding | `onDismiss` | `findingId` |
| ReviewFinding | `onReopen` | `findingId` |
