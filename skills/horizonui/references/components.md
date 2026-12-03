# Choosing a HorizonUI component

Pick by job first, then read the component's page (https://horizonui.dev/docs/components/<slug>.md) for its props.
The lists below are every React component by family, with its one-line summary from the source.

## By job

| Job | Use | Not |
|---|---|---|
| The main action on a screen | Button `variant="primary"` (one per view) | A styled `<button>` |
| An icon-only action | IconButton (needs a label for its tooltip and name) | Button with only an icon |
| Tool keys in a bar | Toolbar of Key, ToolbarSeparator between groups | A row of IconButtons |
| Act on a selection | ActionBar | A floating Toolbar |
| One choice of a few, visible | SegmentedControl, or RadioGroup in a form | Tabs |
| One choice of many | Select; type to filter: Combobox | DropdownMenu |
| A labelled input | FormField around TextField, Select, NumberField and the rest | A bare input with a `<label>` |
| On/off setting | Switch; in a list of options: Checkbox | ToggleButton |
| A status word | Badge (tone), StatusDot, StatusPill (keycap readout) | Coloured text |
| A headline number | Stat; with history: Sparkline; a change: DeltaPill | A Card with big text |
| Rows of records | DataGrid; compact resources: ResourceTable; with filters: FilteredTable; before/after: ChangeTable | A hand-built table |
| Key/value details | PropertyGrid | A two-column grid |
| Files or a hierarchy | Tree | Nested lists |
| Group related content | Card (`elevation` 0 to 4) | A div with a border |
| A raised bar or palette | Tray, Groove between groups | A Card |
| A message across the view | Banner; inside content: InlineAlert; transient: `toast` with Toaster | A Dialog |
| Nothing to show | EmptyState | Blank space |
| A failure | ErrorCard (stack, Retry, Copy) | InlineAlert with a stack |
| Loading | Skeleton for layout, Loader or Spinner for work, ProgressBar or ProgressRing for known progress | A text "Loading…" |
| Confirm a destructive click | ConfirmPopover; larger: Dialog | `window.confirm` |
| Commands and search | CommandPalette | A Popover with a list |
| An IDE window | AppFrame with TitleBar, DockBar, DockPanel, EditorTabs, CodeEditor, StatusBar | Your own grid |
| Settings | SettingsLayout | Tabs of forms |
| A chat | ChatThread of ChatMessage, PromptComposer below | A list of Markdown |
| A streaming answer | StreamedAnswer (`streaming`) | Markdown re-rendered by hand |
| The agent's state | AgentStatus; its reasoning: ThoughtTrace | A Spinner and text |
| A tool call | ToolRun; several: ToolRunGroup | A Card per call |
| A plan | PlanChecklist | A Checkbox list |
| Ask before a risky action | PermissionPrompt | A Dialog with two Buttons |
| Review a change | DiffReview; one review comment: ReviewFinding | CodeBlock with a diff |
| Code to read, copy or apply | CodeBlock; ghosted suggestion: InlineSuggestion | `<pre>` |
| Ask the user | Question (one or several answers); a weighed choice: DecisionCard | A form in a chat bubble |
| Context and cost | ContextMeter, ContextTray, TokenUsage | A ProgressBar |
| Pick a model | ModelPicker | Select |
| Watch an agent work | AgentLiveView | An image and a log |
| Architecture or a flow | Blueprint; a pipeline: WorkflowGraph | A diagram image |

## Foundations

- **HorizonProvider**: Root of a HorizonUI tree: applies tokens via data attributes and provides tooltips.
- **Stack**: Vertical flex layout with a fixed gap scale.
- **Inline**: Horizontal flex layout; cross-axis alignment defaults to center.
- **Divider**: 1px hairline; with a label the line splits around the text.
- **Groove**: Separator between groups inside a Tray: one 1px groove line.
- **Tray**: Raised tactile container for toolbars, action bars and palettes.
- **ScrollArea**: Radix scroll area with a thin overlay thumb that fades in on hover.
- **SplitPane**: Two resizable panes with a 1px divider and a 6px hit area; arrow keys resize by 16px.
- **Kbd**: Keyboard shortcut rendered as keycaps.
- **VisuallyHidden**: Text for screen readers only: kept in the accessibility tree, hidden on screen (an icon-only control's label, a state a colour already shows).
- **Portal**: Portals children while re-wrapping them in the current theme and density.
- **FileIcon**: File/folder icon: tinted Lucide glyph for structural kinds, monogram badge for languages.

## Actions

- **Button**: The primary action control.
- **IconButton**: Square icon-only button with an accessible name and a tooltip.
- **Spinner**: Indeterminate 270 degree arc.
- **Key**: The tactile toolbar key: a keycap (or, in a toolbar, a ghost key) with an icon, a tooltip and an optional live dot.
- **SplitButton**: A main action plus a chevron that opens related actions.
- **ButtonGroup**: Groups related buttons; `attached` joins them into one segmented bar.
- **ToggleButton**: A button that stays on: Radix Toggle semantics (`aria-pressed`).
- **SegmentedControl**: Exclusive choice in a pill well; a raised keycap slides to the selection.
- **Toolbar**: Toolbar on a raised pill tray; arrow keys move between its keys.
- **ToolbarSeparator**: One-line divider between key groups, 4px clear on each side beyond the toolbar gap.
- **ToolbarSearch**: Search well pill with a shortcut keycap; clicking opens search (command palette).
- **Link**: Inline text link.

## Inputs

- **FormField**: Label, hint and validation message around an input; wires id and aria-describedby through context.
- **TextField**: Single-line text input in a sunken well.
- **TextArea**: Multi-line text input in a sunken well.
- **SearchField**: Search input (`type="search"`): magnifier, clear button when non-empty, optional shortcut hint, spinner while loading.
- **NumberField**: Numeric input with stacked stepper chevrons.
- **InlineEdit**: Text that turns into an input on click or Enter.
- **ShortcutInput**: Records a keyboard shortcut.
- **Checkbox**: Checkbox with a well box that turns to ink when checked; the check mark draws in.
- **RadioGroup**: Exclusive choice.
- **Radio**: One radio with its label; place inside a `RadioGroup`.
- **Switch**: On/off switch: a round well track that fills with the raised accent when on, and a pill key with two grip ridges that slides on a spring.
- **Select**: Single choice from a list.
- **Combobox**: Type-to-filter choice: an input in a well with a tray listbox below it.
- **TagInput**: Free-form tags: removable chips plus an inline input.
- **Slider**: Slider with a well track, keycap thumbs and a value bubble while dragging.
- **ColorSwatchPicker**: Radiogroup of categorical colour swatches; the value is the token name.
- **FileDrop**: Dashed drop zone: drag files in, or click / press Enter or Space to browse.

## Data

- **Badge**: Small status label.
- **Tag**: Neutral label chip with an optional categorical dot, icon and remove button.
- **ResourceChip**: Reference to a project, repo or service: a coloured monogram plus its name.
- **Counter**: Compact count bubble for tabs, lists and notifications.
- **DeltaPill**: A metric value with its change: mono value plus an arrow and percentage.
- **Avatar**: Person or agent avatar.
- **AvatarStack**: Overlapping avatars with a "+N" overflow chip.
- **StatusDot**: 8px status indicator with an optional label.
- **StatusPill**: Keycap status readout: icon plus a mono caps "LABEL · DETAIL".
- **Tooltip**: Hover and focus label.
- **Card**: A surface that groups related content.
- **Stat**: A headline metric: caps label, large value, optional change pill and trend.
- **Sparkline**: Minimal trend line: one SVG path, optional area fill, and a dot on the last point.
- **PropertyGrid**: Two-column key/value list with optional collapsible groups and inline-editable values.
- **Timeline**: Vertical event list on a 1px rail.
- **Tree**: File and project tree: roving-tabindex keyboard navigation (arrows, Home/End, typeahead), VCS status colours, indent guides, and a hover highlight that glides between rows.
- **TrackList**: Selectable list whose hover/focus highlight is one raised keycap gliding between rows.
- **DataGrid**: Data grid with sortable headers, row selection, resizable columns, a sticky header and loading rows.
- **ResourceTable**: Compact resource listing: syncing rows pulse their status dot and shimmer once.
- **FilteredTable**: A DataGrid under a filter bar: chips narrow rows by substring on their field; "+ Filter" adds a chip.
- **ChangeTable**: Three-column field / before / after diff with a coloured change marker on each row.

## Feedback

- **Toaster**: Renders the toast stack (newest at the bottom).
- **Banner**: Full-width status strip.
- **InlineAlert**: A tinted callout placed inside content.
- **ProgressBar**: Determinate or indeterminate bar.
- **ProgressRing**: Circular progress.
- **Skeleton**: Loading placeholder.
- **EmptyState**: Centred placeholder for a view with nothing to show.
- **Loader**: HorizonUI's own busy indicators with a shimmering label.
- **ProgressSteps**: Ordered build/task steps joined by connectors.
- **ConfirmPopover**: Compact "are you sure" popover anchored to its trigger.
- **ErrorCard**: A failure summary with an expandable stack trace, Retry and Copy.

## Overlays

- **Dialog**: Modal dialog with a scrim, header, body and footer bar.
- **Sheet**: Modal panel that slides in from an edge.
- **Popover**: Anchored panel opened from a trigger.
- **HoverCard**: Rich preview shown on hover or focus of its trigger.
- **DropdownMenu**: Tactile tray menu opened from a trigger: items, checkboxes, radio groups, submenus, separators and labels.
- **ContextMenu**: The same tray menu as DropdownMenu, opened at the pointer by right-click or the context-menu key.
- **CommandPalette**: Command palette: a searchable tray of files, symbols and actions with fuzzy matching, tabs and keyboard navigation.

## Navigation

- **Tabs**: Tabbed navigation.
- **TabPanel**: Content for one tab.
- **Accordion**: Stacked disclosures.
- **Collapsible**: One disclosure: a header button that shows or hides its content with a height transition.
- **Breadcrumbs**: The path to the current location.
- **Pagination**: Page navigation with previous and next keys.
- **Sidebar**: App navigation: a workspace header, grouped rows with one gliding hover highlight, and a user footer.
- **Stepper**: A numbered wizard: done steps show a check, the current step wears the accent ring, connectors fill as you advance.
- **ActionBar**: A tray pill of keys for acting on a selection: close, a title and count, then the actions.

## Shell

- **TitleBar**: Window title bar on the canvas: platform controls, project and branch chips, run widget and a row of keys.
- **RunControl**: Run configuration chip with a configuration menu and the run, debug, rerun and stop buttons.
- **DockBar**: Slim tool-window launcher on the canvas.
- **DockPanel**: Floating tool-window panel: header with title and actions, optional underline tabs, scrolling body.
- **StatusBar**: Window status bar, flat on the canvas.
- **StatusBarItem**: One cell of the status bar.
- **EditorTabs**: The open-files strip above the editor.
- **CodeEditor**: A read-only code surface: gutter with breakpoints, line numbers and VCS markers, a caret row, diff lines, ghost suggestions, indent guides and an optional minimap.
- **Minimap**: A 64px overview of a file: one 2px row per line made of token-coloured bars, with the visible range as a lighter rect.
- **Terminal**: A terminal pane: styled output lines, prompt lines with the working directory, an optional live input and a sessions strip.
- **ProblemsList**: Diagnostics for the project as a tree: a summary header, then problems grouped under collapsible file rows or as a flat list.
- **PathBar**: The code location above the editor: module, package, file and symbol.
- **AppFrame**: Whole-window IDE shell: title bar, dock bars, floating tool-window panels on the canvas with 6px gaps, editor and status bar.
- **SettingsLayout**: Settings window body: searchable page tree on the left, breadcrumb title and page content on the right, action footer.

## AI

- **Markdown**: Markdown-lite renderer, no dependencies: paragraphs, bold, italic, code, safe links, lists, quotes, headings, fenced code and tables.
- **ThoughtTrace**: The agent's visible working: a collapsible trace with a live header and one of four bodies.
- **StreamedAnswer**: An assistant answer that streams in: Markdown of the revealed text, a caret, then citations and follow-up chips once done.
- **AgentStatus**: The agent's live state: an avatar with a state ring, its name, a status label, what it is doing, and elapsed time.
- **ChatMessage**: One chat turn: user bubble, assistant block (avatar, thinking, tool calls, streamed answer, actions), or a centred system pill.
- **ChatThread**: A scrolling conversation: messages in a centred column that sticks to the bottom as content arrives.
- **PromptComposer**: The message box: a tray with an auto-growing text well, attachment chips, slash and @ menus, a model picker and Send/Stop.
- **ModelPicker**: Chooses the model tier: a trigger that opens a listbox of tiers with context size and speed/depth meters.
- **ToolRun**: One tool call as a raised keycap row: tool icon, title, status and duration.
- **ToolRunGroup**: "Used N tools" summary chip that opens to the list of ToolRun rows.
- **PlanChecklist**: A plan as a checklist: progress header, then rows (or horizontal capsules) whose status marks animate as they change.
- **PermissionPrompt**: The approval tray for one risky action.
- **SessionList**: Sessions of an agent: a raised highlight glides between rows (TrackList pattern); roving focus, Enter or click selects.
- **CodeBlock**: A fenced code surface: a panel header with the file, the language and Copy / Apply / Insert, over a syntax-coloured body.
- **DiffReview**: A review surface for a multi-file change: file cards of hunks, each with Accept and Reject (shown on hover and whenever focus is inside), unified or split.
- **ContextTray**: The things an agent can see, as cards: kind icon, label, detail and token count.
- **ContextMeter**: Context window usage: a segmented bar by category, a "used / limit" label that warns from 80% and turns danger from 95%.
- **InlineSuggestion**: A code excerpt with a ghosted AI suggestion.
- **SelectionToolbar**: The floating actions over a text selection: a "Describe edits" prompt and ghost actions on the raised tray (AI actions carry the Sparkle), one tab stop with arrow-key movement.
- **TokenUsage**: Spend and token totals for a period: cost, budget bar, input / output / cached and a trend.
- **WorkflowGraph**: A flow diagram: nodes ranked by the longest path through the edges, joined by rounded elbow connectors.
- **InsightCarousel**: Metric cards a page at a time, with previous and next buttons, one dot per page and a "Page N of M" status.
- **ParameterPanel**: Generation settings: a slider per field with its live formatted value, then switches.
- **DecisionCard**: A choice for the user to make: one answer from a list of rows, the recommended one starred and picked at first, each row opening to its gains and costs, and a Confirm button.
- **AgentLiveView**: A window onto what the agent is doing right now: the screen, a running action log, progress, and Pause, Take over and Stop.
- **Blueprint**: An architecture canvas: groups sink as wells, typed nodes rise as cards, and labelled edges join them (solid data, dashed async, dotted dependency).
- **Question**: A question for the user: one answer (radio rows) or several (checkbox rows).
- **ReviewFinding**: One code review finding, ready to act on: severity, title and file:line, the excerpt with the flagged lines tinted, the reasoning, the suggested fix as a diff, Apply fix / Reply / Dismiss, and the replies.
