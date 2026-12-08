# Changelog

## 0.4.16 — 2026-12-09

`@horizonloop/ui` 0.4.16 and `@horizonloop/a2ui` 0.4.16.

### Fixed

- `@horizonloop/a2ui/openui`: a prop an OpenUI Lang program skips with `null` draws like a prop it leaves out. Before,
  a skipped `size` gave a TextField's well no height, so forms like contact-form and settings-form drew squashed
  fields. The GPUI and zgx clients already read `null` as absent.

## 0.4.15 — 2026-12-08

`@horizonloop/ui` 0.4.15 and `@horizonloop/a2ui` 0.4.15. `@horizonloop/a2ui/openui` needs `@openuidev/react-lang` 1.3.

### Added

- `@horizonloop/ui/agent` (preview): an agent bridge. `createAgent({ allow, timeout, guards })` returns an object with
  `snapshot()`, `act({ steps })`, `query()` and `subscribe()`; pass it to `<HorizonProvider agent={agent}>` and the
  components register with it, portals included. An agent reads their labels, state, choices and actions and calls
  them directly, like `{ "ref": "Project name", "action": "setValue", "args": ["Atlas"] }`, instead of clicking through the
  page. Also as `dist/browser/horizon-ui-agent.global.js` (`window.HorizonUIAgent`).
- Registered with the bridge (31 kinds): TextField, TextArea, Select, Checkbox, Switch, RadioGroup, SegmentedControl,
  Button, IconButton, Tabs, Accordion, Dialog, Sheet, DropdownMenu, ConfirmPopover, SearchField, NumberField, Combobox,
  ColorSwatchPicker, Slider, TagInput, ShortcutInput, InlineEdit, ToggleButton, Collapsible, Popover, Pagination,
  Stepper, Sidebar, ContextMenu and CommandPalette (SplitButton registers as its Button and its menu). A number outside
  a field's range is refused.
- Opt-in kinds through `createAgent({ include })`. Question, PromptComposer, ModelPicker, DecisionCard and Tree take
  actions. DataGrid's rows come through `query`. DiffReview and PermissionPrompt are read-only. Every action on a
  PermissionPrompt fails with "Needs a person".
- Marks, with UI SDK's names: `data-agent-hidden` (left out), `data-agent-confirm="…"` (a person must make the change:
  without `allow` the step fails with "Needs a person") and `data-agent-secret` (values read `"[redacted]"`). Password,
  one-time-code and card fields are redacted without a mark. Danger Buttons and ConfirmPopover's confirm count as marked
  while `guards` is on (the default).
- A step finds its component behind closed tabs, accordion sections, collapsibles and pagination pages. The bridge
  opens each in turn, looks and puts it back (24 places at most, each one `allow` decides), then opens the one that
  holds it. A name in two places fails and names both; put the place first, `"Email > Deploy failures"`.
  `query({ closed: true })` reads them, and the snapshot ends with a `closed` entry naming them.
- `act` reports a row's changed text (`key: "row"`), a press as `result`, and the fields that left the page in `values`.
  A list argument (a Question's options, an accordion's sections, a grid's rows) takes labels as well as values.
- `agentTools` (also `agent.tools`): the three tool definitions for a model loop of your own. `registerTools(agent,
  { allow })` registers them with the browser's agent through WebMCP (`document.modelContext`); its `allow` runs after
  the bridge's. `<AgentConfirm agent={agent} />` shows a step that needs a person as a PermissionPrompt and answers it
  with their decision.
- Every `on…Change` callback gets a second argument, `{ source: "user" | "agent", cancel(), cancelled }`: `cancel()` keeps
  the current value. TextField and TextArea gain `onValueChange(value, details)`.
- `@horizonloop/ui/behaviors`: the hooks HorizonUI's components are built from, for components of your own:
  - `useRoving`: one tab stop and arrow keys.
  - `useListNav`: a field's filtered list.
  - `useGlide`: the gliding highlight.
  - `ownsEscape` and `OWNS_ESCAPE_ATTR`.
  - `revealIn`.
  - `useAgentNode`: joins the agent bridge.

  They share the components' provider. Each has a page at `docs/behaviors/<name>.md`. The guide is
  [docs/build-a-component.md](https://horizonui.dev/docs/build-a-component.md) (the docs page `#/build-a-component`, and
  the `horizonui` skill's `build-a-component.md` reference).
- Guides: [docs/agent-bridge.md](https://horizonui.dev/docs/agent-bridge.md), the docs page `#/agent-bridge`, and the
  `horizonui` skill's `agent-bridge.md` reference. The bench page shows the agent bench: on UI SDK's project-settings
  task, Sonnet took 2 tool calls and 22.7k tokens with the bridge, 17 calls and 240.2k tokens with browser tools
  (medians of 3, HorizonLoop-run; `scripts/agent-bench`).
- `@horizonloop/a2ui/openui`: `HorizonOpenUIRenderer`, OpenUI's `Renderer` with `horizonOpenUILibrary` inside a
  `HorizonProvider`. The library's components need the provider; rendering them without it threw on the first tooltip.
- `@horizonloop/a2ui/openui`: an input that takes A2UI checks takes OpenUI validation rules as its last prop, `rules`
  (`{ required: true, maxLength: 24 }`; `required`, `email`, `url`, `numeric`, `minLength`, `maxLength`, `min`, `max`,
  `pattern`). The first failing rule shows once the user changes the value, or inside a form that validates, when it
  says.
- `openui/`: what every HorizonUI OpenUI Lang client matches. `library.json` is the library's spec (`npm run
  openui:spec`); `fixtures/` holds the A2UI fixtures as OpenUI Lang programs, whole and streamed, with lang-core's
  results (`npm run openui:fixtures`); `spec-1.0/` holds OpenUI's own spec 1.0 cases, vendored. Both sets use the
  layout of OpenUI's spec (Appendix B); `tests/openui` runs them on the web.

### Changed

- Handlers written `(v) => …` keep working. A handler typed with a different second parameter stops compiling. A
  component's own state now updates after its `on…Change` callback runs, not before.
- The root entry grows about 2.9 KB gzip for the bridge's registration of every kind; the actions live in
  `@horizonloop/ui/agent`, built apart from the root entry.
- The AI kit's and the data components' rows, fields and buttons no longer register on their own. Before, a
  PermissionPrompt's Allow button was an ordinary Button to an agent.
- A disabled choice fails ("… is disabled") for an agent, as it does for a person.

### Fixed

- OpenUI Lang: a `$variable` bound to a two-way prop (`TextField($name)`) stays bound, so it follows what the user
  types; it was read once, as a value. The library's spec marks those props `$binding<…>`.
- OpenUI Lang: child slots take components only. A string or plain object where a component belongs is now a parser
  type mismatch, so a model's repair turn sees it, instead of rendering as text.

## 0.4.14 — 2026-12-07

`@horizonloop/ui` 0.4.14, `@horizonloop/a2ui` 0.4.14, `@horizonloop/a2ui-agent` 0.4.5 and `@horizonloop/mcp` 0.4.7.

### Added

- Question: `submitLabel` names the send button ("Send answer" when unset). While Tell me more is the pick the button
  reads "Ask", whatever `submitLabel` says.
- A2UI catalog: Question's `submitLabel` (a DynamicString). `@horizonloop/a2ui` renders it; `validate_a2ui` and
  `@horizonloop/a2ui-agent` accept it, and its prompt and schemas list it (it needs `@horizonloop/a2ui` 0.4.14). A
  renderer without it shows "Send answer" as before.

### Changed

- The GPUI install lines and `get_install` point at horizon-gpui v0.4.5.

## 0.4.13 — 2026-12-07

`@horizonloop/ui` 0.4.13, `@horizonloop/a2ui` 0.4.13, `@horizonloop/a2ui-agent` 0.4.4 and `@horizonloop/mcp` 0.4.6.

### Added

- Question: picking Tell me more opens a text field under its row, like Other's, for what the user wants explained, and
  the send button reads Ask while it is the pick. `moreText` (two-way, with `defaultMoreText` and `onMoreTextChange`)
  holds the text and `morePlaceholder` sets the field's placeholder (default "What should the agent explain?").
- A2UI catalog: Question's `moreText` (bind it, e.g. `{"@path": "/a/more"}`, and put it in `onSubmit`'s context) and
  `morePlaceholder`. `@horizonloop/a2ui` renders them; `validate_a2ui` and `@horizonloop/a2ui-agent` accept them, and
  its prompt and schemas list them (it needs `@horizonloop/a2ui` 0.4.13). A renderer without them shows Question as
  before.

## 0.4.12 — 2026-12-07

`@horizonloop/ui` 0.4.12 and `@horizonloop/a2ui` 0.4.12 (no changes; they move with the release line) and
`@horizonloop/mcp` 0.4.5.

### Changed

- `validate_a2ui` with `strict: false` (and `horizonui-mcp validate --relaxed`) allows only what a surface streamed in
  parts has: orphans, dangling children and a missing root. An unknown component type is now reported, as in strict
  mode and as `@horizonloop/a2ui-agent`'s `validate({ strict: false })` already did; it used to follow A2UI's relaxed
  validation, which lets unknown types through.

## 0.4.11 — 2026-12-07

`@horizonloop/ui` 0.4.11 (no changes; it moves with the release line), `@horizonloop/a2ui` 0.4.11,
`@horizonloop/a2ui-agent` 0.4.3 and `@horizonloop/mcp` 0.4.4.

### Added

- `@horizonloop/a2ui`: `explainMessage`, `structureFaults`, `repairMessage` and `catalogFor`: every fault of a
  message's own fields and of the component tree, where the renderer stops at the first.

### Fixed

- `validate_a2ui` (the MCP server, local and hosted) and `@horizonloop/a2ui-agent`'s `validate()` report a message's
  tree faults (no `root`, a child id no component has, a component nothing under the root lists) together with its
  props' faults, every one of them: a missing child and an orphan in one message are both reported. The cap of 20 per
  message, then "and N more", counts them all.
- Both report every fault of a `createSurface` (a `version` of `"v1.0"` and an unknown `catalogId` together), and a
  version fault points at `/version`, not `/createSurface/version`.
- A component in a surface whose `catalogId` the renderer lacks is checked against the HorizonUI catalog, not
  reported once per component as an unknown catalog.
- `@horizonloop/a2ui-agent`'s `validate()` no longer rejects a prop bound to a list that a later `updateDataModel`
  writes an item of (`/run/plan/3`): it kept the surface's data in its own model, which turned the list into an object.
  It now uses the renderer's data model, and every fixture in `a2ui/fixtures` passes it and `validate_a2ui`.

## 0.4.10 — 2026-12-07

`@horizonloop/ui` 0.4.10 (no changes; it moves with the release line), `@horizonloop/a2ui` 0.4.10 and
`@horizonloop/a2ui-agent` 0.4.2.

### Added

- `@horizonloop/a2ui`: `explainProp`, `catalogPropNames` and `standInProp` say what is wrong with a component's prop,
  read from the catalog schema, in the words `validate_a2ui` uses.

### Fixed

- `@horizonloop/a2ui-agent`'s `validate()` names the real fault of a prop that takes a value or a data binding, down to
  the field: an `action` with `risk: "extreme"` now reads `action.risk: expected one of "low", "medium", "high", got
  "extreme"`, not `Either '@path' or 'path' must be provided`. A literal union is one line (`gap: expected one of 0, 1,
  2, 3, 4, 6, 8, got 5`), a message reports at most 20 errors and then `message n: and N more`, and a bad prop no longer
  hides a dangling child or a missing root in the same message. It needs `@horizonloop/a2ui` 0.4.10.

## 0.4.9 — 2026-12-07

`@horizonloop/ui` 0.4.9 and `@horizonloop/a2ui` 0.4.9 (no changes; they move with the release line) and
`@horizonloop/mcp` 0.4.3.

### Fixed

- `validate_a2ui` (the MCP server, local and hosted) names the real fault of a prop that takes a value or a data
  binding: an `action` with `risk: "extreme"` now reads `expected one of "low", "medium", "high", got "extreme"`, not
  `Either '@path' or 'path' must be provided`. It reports every fault of a message (up to 20, then "and N more"), each
  with its JSON path, and a literal union in one line (`gap: expected one of 0, 1, 2, 3, 4, 6, 8, got 5`).
- The GPUI install lines and `get_install` point at horizon-gpui v0.4.4.

## 0.4.8 — 2026-12-06

`@horizonloop/ui` 0.4.8 and `@horizonloop/a2ui` 0.4.8 (no changes; they move with the release line).

### Changed

- The hosted MCP server's sign-in page shows which app is asking, the limit signing in raises (20 to 240 tool calls a
  minute) and whether the app is verified or local. Enter continues with GitHub, Esc cancels.

## 0.4.7 — 2026-12-06

`@horizonloop/ui` 0.4.7 and `@horizonloop/a2ui` 0.4.7 (no changes; they move with the release line).

### Changed

- The hosted MCP server's sign-in and error pages (mcp.horizonui.dev) are drawn with HorizonUI, dark or light with
  the system setting.

## 0.4.6 — 2026-12-06

`@horizonloop/ui` 0.4.6 (no changes; it moves with the release line) and `@horizonloop/a2ui` 0.4.6.

### Added

- `@horizonloop/a2ui`: each component's host element carries `data-a2ui-id`, `data-a2ui-type` and `data-a2ui-path`, and
  the surface root carries `data-a2ui-surface`, a stable public API for host pages that need a component's DOM (to pin
  a comment on a button, say) without the renderer's internals. Templated instances share the id and differ by path.

## 0.4.5 — 2026-12-06

`@horizonloop/ui` 0.4.5 and `@horizonloop/a2ui` 0.4.5 (no changes; they move with the release line).

### Added

- The HorizonUI MCP server is hosted at `https://mcp.horizonui.dev/mcp`: the same docs, tokens and A2UI validation as
  `npx -y @horizonloop/mcp`, with nothing to install. `render` stays local (it needs a browser). Sign-in is optional:
  20 tool calls a minute per IP without it, 240 a minute with a GitHub sign-in. It keeps no request bodies; each tool
  call counts one anonymous event (tool and client name).

## 0.4.4 — 2026-12-06

`@horizonloop/ui` 0.4.4 and `@horizonloop/a2ui` 0.4.4 (no changes; it moves with `@horizonloop/ui`). Includes the
0.4.3 security fix below.

### Changed

- The stylesheet no longer restyles the host page. Tailwind's preflight reset now applies only inside HorizonUI's
  trees (`HorizonProvider` and the wrappers its portals render into), and so does the reduced-motion override that
  shortens animations. Markup outside the provider keeps its own base styles; markup inside it is reset as before. If
  your page relied on HorizonUI's stylesheet to reset markup outside the provider, move that markup inside the provider
  or add your own reset.
- Next.js App Router: the components ship as client components (`"use client"`), so server layouts and pages import
  `HorizonProvider` and the components from `@horizonloop/ui` directly, with no re-export file. `cn`, `Icons`,
  `wrapIcon`, `FileIcon`, `fileKindFromName`, `fuzzyMatch` and `highlight` stay plain exports that server code can call.
- install.md's React steps say which theme to pass (the app's own; light when it has none), where the provider goes
  (the app's root) and what the app's own CSS still changes inside it. The no-build examples use the light theme.

## 0.4.3 — 2026-12-06

`@horizonloop/ui` 0.4.3, `@horizonloop/a2ui` 0.4.3 and `@horizonloop/mcp` 0.4.2.

### Security

- `createHorizonProcessor` refuses an oversized A2UI payload before validation runs: an array over 10 000 items (the
  renderer's own child-list cap) or over 200 000 values in one call. The A2UI renderer validates with zod 3, which can
  exhaust memory on a huge array ([GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)); zod 3 has no
  fixed release and `@a2ui/web_core` 0.17 requires it. The refusal is an A2UI validation error, thrown or sent to
  `errorHandler` like any other. `options.limits` (`maxArrayLength`, `maxValues`) changes the caps.
- `@horizonloop/mcp` 0.4.2: `validate_a2ui` goes through the same check.
- `@horizonloop/ui` 0.4.3 has no changes; it moves with `@horizonloop/a2ui`.

## 0.4.2 — 2026-12-06

`@horizonloop/ui` 0.4.2, `@horizonloop/a2ui` 0.4.2 and `@horizonloop/mcp` 0.4.1.

### Added

- A browser build for pages with no bundler, in each package's `dist/browser/` (so on jsDelivr and unpkg too):
  `react.global.js` (`window.React`, `window.ReactDOM` with `createRoot`), `horizon-ui.global.js` (`window.HorizonUI`)
  and `@horizonloop/a2ui`'s `a2ui.global.js` (`window.HorizonA2UI`), sharing one React. Also `horizon-ui.css` with its
  fonts as files for a Content Security Policy without `data:`, each script's third-party licences, and
  `integrity.json` with SRI hashes. No `eval`, so they run in IDE webviews under a strict policy.
- install.md covers more than `npm i`: the project's package manager and monorepos, npm's `min-release-age`, pages with
  no build step (an import map from esm.sh, or the browser build), IDE webviews (CSP, the host's theme) and what is not
  supported (React 18, other frameworks, utilities without Tailwind).
- `HorizonProvider` `scale`: `"small" | "regular" | "large"`, the size of the whole UI, after macOS control sizes.
  Regular is unchanged; small and large change control heights, paddings, gaps, icon sizes and corner radii (large
  also steps the type up 1px), with the same depth and colour. Portals and `useHorizon()` carry it. It sets Tailwind's
  `--spacing`, so an app's own Tailwind v4 spacing utilities inside the provider follow it too.
  `HorizonA2UISurface` takes `scale` too (default: the enclosing provider's), and the MCP server's `get_tokens`
  spacing table lists the small and large heights.
- `CodeEditor` opens a context menu on right-click over a line or its gutter: Toggle breakpoint, Copy (the selection),
  Copy line N, and Go to definition when you pass `onGoToDefinition` (called with the line and the identifier under
  the pointer). `lineMenuItems` adds your own items after them.
- `npm run check:targets` checks every playground section at each scale and density against WCAG 2.5.8 (target size
  minimum) and fails on any undersized target that isn't allowlisted with its exception.

### Changed

- The Claude Code plugin is its own folder, `plugins/horizonui/` (the two skills and the manifest), so installing it
  copies about 100 KB instead of the whole repository, and without the "packages were not installed" warning. Other
  agents copy the skills from `plugins/horizonui/skills/`.
- The plugin shares the packages' version: `npm run set-version -- <version>` sets the packages, the lockfile, the
  plugin and its marketplace entry, and the npm release stops while any of them differ.
- Every pointer target meets WCAG 2.5.8 (24×24px or enough space around it). The Tabs close button, SplitPane
  handles and DataGrid sort headers and column-resize handles have larger click areas with the same look.
- Compact density rows are 24px instead of 22px, so stacked tree, list and grid rows meet WCAG 2.5.8.

## 0.4.1 — 2026-12-04

`@horizonloop/ui` 0.4.1 and `@horizonloop/a2ui` 0.4.1.

### Fixed

- `Stat` can shrink inside a row (`min-w-0`), and its value row wraps (`flex-wrap`, `gap-y-1`): with three Stats in a
  narrow A2UI Row the delta pill drops under the value instead of overlapping the unit.
- `ResourceChip` and `StatusPill` no longer run past their container: in a row that is too narrow they shrink and cut
  their text with an ellipsis (they were `shrink-0`, so on a phone the chip after a status pill hung off the card).
- `Question` and `DecisionCard` option rows: a long label wraps instead of pushing the chevron past the card on a
  phone (the label was `whitespace-nowrap`).

### Changed

- Every component's JSDoc has an `@example` taken from its stories (type-checked) and links its Markdown page on
  horizonui.dev, so editors and agents see a working usage.
- Package metadata: the `@horizonloop/ui` description reads "HorizonUI: agentic-first tactile UI for AI agents, IDEs and
  dense tools."; `@horizonloop/a2ui` gains npm keywords.

## 0.4.0 — 2026-12-03

`@horizonloop/ui` 0.4.0 and `@horizonloop/a2ui` 0.4.0: no library changes since 0.3.0. Every HorizonUI library now
shares the 0.4 line: horizon-native 0.4.0 (A2UI on Compose for Android, desktop and iOS), horizon-gpui v0.4.0 and
horizon-zgx v0.4.0, each drawing the full 67-component A2UI catalog.

## 0.3.0 — 2026-12-02

`@horizonloop/ui` 0.3.0 and the first release of `@horizonloop/a2ui` (0.3.0, same number). The native libraries
release together: horizon-native 0.3.0 and horizon-gpui v0.3.0.

### Added

- `@horizonloop/a2ui`: HorizonUI as an A2UI 1.0 catalog (67 components, `@horizonloop/a2ui/catalog.json`) rendered
  with `@a2ui/react`, and the OpenUI adapter (`@horizonloop/a2ui/openui`).
- Blueprint, Question and ReviewFinding.
- Icons Broadcast, Reply and CornerDownRight.
- The site's `/a2ui/` page: playground, fixtures and install guides for web, SwiftUI, Compose and GPUI.

### Changed

- DecisionCard is drawn as Question's rows. `className` now lands on an outer box rather than the card itself.
- Dependencies: `@a2ui/react` / `@a2ui/web_core` 0.17, `@a2ui/agent` 0.3.
- Install lines and snippets point at horizon-native 0.3.0 and horizon-gpui v0.3.0.

### Fixed

- Cross-platform parity fixes against the native libraries.
