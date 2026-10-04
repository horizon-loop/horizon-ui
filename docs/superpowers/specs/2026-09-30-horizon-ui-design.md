# HorizonUI — design spec

Date: 2026-09-30
Status: approved. Revision 3 (2026-09-30): visual direction = sketch **v5** (`sketch/v5.html`): the v2 base (IDE density, polished product finish) plus a tactile layer. Icons = Lucide. Original implementation. Decisions index: `docs/decisions.md`.

## Purpose

HorizonUI is a React design system by HorizonLoop SRL (Apache-2.0) for desktop tooling apps and ADE / AI tools. Conceptually it sits between the density of IDE chrome and the finish of modern AI-product UI, with a tactile, hardware-like layer on interactive surfaces. It is an original implementation: no source, CSS, token values, path data, demo copy or distinctive names are taken from any other design system.

Success criteria:

1. Every component in the inventory below exists, is exported, renders with default props, and looks correct in light and dark.
2. A composed ADE demo screen (agent chat next to an editor, tool runs, diff review, terminal) is built only from HorizonUI exports.
3. The library is synced to a new Claude Design project "HorizonUI" with authored previews graded good and a conventions header.
4. The originality guard (see "Licence and originality") passes.

## Visual reference

`sketch/v5.html` (open in a browser; Light/Dark toggle). When this spec and the sketch disagree on a visual detail, the sketch wins, with one exception: the syntax palettes are defined in the plan (Task 2), because the sketch's code colours were placeholders. Token values in `src/tokens/tokens.ts` are taken from the sketch's CSS variables (`sketch/v2.html` base + `sketch/v4.css` + `sketch/v5.css` tactile layer). The sketch uses a CDN copy of Lucide and throwaway markup; only its visual values carry over, never its code structure.

## Direction

**Base (from v2):**
- Dense chrome where work happens: 13px chrome text, 26px tree rows, dock bar / dock panel / editor / status-bar shell, full code-editor gutter.
- Finished everywhere else: pill-shaped buttons, segmented controls, badges, tags and chips; 14px content text (chat, cards, menus, form rows); 30px default controls; generous card padding; dashed section dividers.
- Neutral selection: selected rows, menu items and toggled items use a neutral fill or a sunken well, never a blue tint. Blue is reserved for the `accent` button variant (confirm actions), focus rings, links, running indicators and switches.
- Ink primary: `primary` buttons and checked checkboxes/radios are ink (near-black in light, near-white in dark) with an inset top highlight.
- IDE shell as floating panels: dock panel, editor and AI panel are rounded (14px), softly elevated panels on the window canvas with 6px gaps; editor tabs are soft pills.
- Low-chroma graphite neutrals (near-neutral in dark), one calm blue accent, diffuse low-contrast depth.
- Gliding hover highlight in menus, trees, lists and the sidebar.

**Tactile layer (v4 + v5):**
- **Keycaps**: raised controls (icon keys, secondary buttons, keycap shortcut chips, the segmented indicator, switch thumbs, status pills, action keys) use a vertical gradient (`key-top` → `key-bot`), a low-contrast 1px ring, a soft drop shadow and a lit top edge. Hover tints the face with the `hover` token and never moves the key or grows its shadow; press sinks 1px into a `key-down` fill with an inset shadow (90–120ms). The active tool key stays sunken and carries a small pulsing **live dot** in its top-right corner (green for tools, AI gradient colour for the AI key).
- **Trays**: toolbars, the command palette, menus, floating action bars, the composer and the permission prompt sit in trays: a subtle vertical gradient, soft outer shadow and an inner top highlight; dark trays are near-black.
- **Wells**: text fields, the search field, segmented tracks, switch tracks and unchecked checkboxes/radios are sunken wells (`well` fill + inset shadow). The selected/hovered row in lists, menus and the palette sinks into a well.
- **Grooves**: separators inside trays and menus are engraved (a dark line paired with a highlight line), vertical in toolbars and horizontal in menus.
- **Mono caps**: section headers in the palette and menus, row metadata ("4 FILES", "LINK"), counts, status-pill labels and action-bar counts use the mono family in uppercase with wide letter-spacing.
- **Command palette**: well search field with a ⌘K keycap; grouped sections with mono-caps headers and counts; selected row sunk with an ↵ keycap; matched text bold with a 2px `success` underline.
- **Status pills**: keycap pills with a status icon and a mono-caps label (e.g. SYNCED, OFFLINE · 4 QUEUED, SYNC ERROR, APOLLO · ACTING).
- **Floating action bars**: tray pill with a round close key, title + mono-caps count, and square action keys; the confirm key can be shown pressed.
- **Where it stops**: tree rows, code, the gutter and the status bar stay flat for density. Their hover glide is a sunken well, but rows get no gradients.

**AI marking:** the horizon gradient (indigo → violet → warm amber) is reserved for AI activity only: thinking shimmer, streaming caret, agent-active glow, composer focus ring, AI button variant, AI live dot. It never decorates non-AI UI.

**Motion** is functional and short. Shimmer appears only for busy states. All motion is neutralised under `prefers-reduced-motion: reduce`.

## Technical decisions

| Decision | Choice |
|---|---|
| Framework | React 19, TypeScript |
| Styling | Tailwind v4 with a HorizonUI `@theme` preset; full token-utility surface and common layout families force-shipped via `@source inline(...)` |
| Class composition | `cn()` = `clsx` + `tailwind-merge`; variants as literal `Record<>` maps, never runtime-built class names |
| Accessible primitives | Radix UI (dialog, popover, dropdown/context menu, tooltip, select, tabs, collapsible/accordion, toggle group, slider, switch, checkbox, radio group, scroll area, hover card), bundled into the library output |
| Motion | CSS keyframes and transitions keyed on `data-state` attributes; no JS animation library |
| Themes | Light (`:root`) and dark (`[data-hz-theme="dark"]`), nestable per subtree |
| Fonts | Inter (UI) and JetBrains Mono (code/mono caps), SIL OFL 1.1, embedded as woff2 |
| Icons | **Lucide** (`lucide-react`, ISC), rendered at 16px with stroke width 1.6; re-exported through HorizonUI's own `Icons` namespace. File-type icons are HorizonUI's own neutral monogram badges |
| Licence | Apache-2.0 (`LICENSE`), copyright HorizonLoop SRL; attribution via `NOTICE` (section 4(d)); `package.json` `"license": "Apache-2.0"`; `THIRD_PARTY_NOTICES.md` (decision 8) |
| Location | this repository; published as `@horizonloop/ui` |

## Licence and originality

- Implementers build from this spec, the plan and the HorizonUI sketches only. Other design systems (including the two used as mood references during brainstorming) are never opened, read or copied: no source, CSS, token values, SVG path data, demo copy or distinctive component names.
- No trademarks or logos anywhere in the library, docs or demo data (no language, product or company marks). File types use monogram badges ("KT", "TS", "GO"…).
- Syntax palettes are HorizonUI's own, built from HorizonUI's token hues.
- Loaders are HorizonUI's own designs: bar wave, dot pulse, orbit, arc sweep.
- `THIRD_PARTY_NOTICES.md` lists every open-source dependency and font with its licence: React, React DOM, Radix UI, clsx, tailwind-merge (MIT); Lucide (ISC); Inter, JetBrains Mono (OFL 1.1); Tailwind CSS (MIT, build-time).
- **Originality guard** (automated test, `tests/originality.test.ts`): fails if `src/`, `README.md`, `playground/` or `.design-sync/` previews/docs name the reference design systems, vendor products, real model IDs or IDE-specific copy. The JetBrains Mono font name is allowed in font files and notices.
- **Demo content** names the agent **Apollo**; the model picker uses generic tiers (Apollo Fast / Apollo Balanced / Apollo Deep). Apps pass real names through props.

## Foundations

### Tokens

Single TypeScript source of truth in `src/tokens/` generating `src/styles/tokens.css` and `src/tokens/tokens.json`. All colour values are OKLCH, taken from the v5 sketch.

- Surfaces (elevation order): `canvas`, `panel`, `surface`, `raised`, `overlay`; plus `inset`, `field`.
- Text: `fg`, `fg-muted`, `fg-subtle`, `fg-disabled`, `fg-on-accent`.
- Ink: `ink` (primary fill), `on-ink` (text on ink); they invert between themes.
- Lines: `line`, `line-strong`, `line-soft`.
- Interaction: `hover`, `hover-2`, `pressed`, `selected` (neutral), `selected-inactive`, `focus-ring`.
- Tactile: `key-top`, `key-bot`, `key-ring`, `key-down`, `tray-top`, `tray-bot`, `well`, `live`.
- Status: `accent`, `success`, `warning`, `danger`, `info`, each with `-tint` and `-fg`; `accent-hover`.
- Categorical: `cat-1` … `cat-8`.
- Syntax: `syn-keyword`, `syn-string`, `syn-number`, `syn-comment`, `syn-doc`, `syn-function`, `syn-type`, `syn-constant`, `syn-field`, `syn-annotation`, `syn-operator`, `syn-tag`.
- AI: `ai-1`, `ai-2`, `ai-3` exposed through `bg-hz-ai`, `text-hz-ai`, `border-hz-ai`, `shadow-hz-ai-glow`.
- VCS: `vcs-added`, `vcs-modified`, `vcs-deleted`, `vcs-conflict`.
- Misc: `tooltip`, `tooltip-fg`, `caret-row`, `selection-text`, `scrim`.

Utilities live under the `hz` namespace: `bg-hz-surface`, `text-hz-fg-muted`, `border-hz-line`, and so on.

### Type and density

- Families: `--font-hz-sans` (Inter), `--font-hz-mono` (JetBrains Mono).
- Scale: 11 / 12 / 13 (chrome) / 14 (content) / 16 / 20 / 26 px as `text-hz-xs` … `text-hz-2xl`. Mono caps: `hz-caps` utility (mono, uppercase, letter-spacing 0.12em, 11–12.5px).
- Control heights 26 / 30 / 36 (`sm` / `md` / `lg`); fields 34; keys 30 (compact) / 40 (toolbar); tree row 26; list/menu row 36; palette row 40.
- `HorizonProvider density="compact" | "comfortable"` switches row and control heights through CSS variables.

### Radius and elevation

- Radii: `--radius-hz-chip` 6, `--radius-hz-control` 9, `--radius-hz-key` 12, `--radius-hz-field` 10, `--radius-hz-card` 14, `--radius-hz-tray` 20, `--radius-hz-window` 20; `rounded-full` for pills.
- Elevation: `shadow-hz-1` (card, panel), `shadow-hz-2` (raised), `shadow-hz-3` (popover), `shadow-hz-4` (dialog) — very low-contrast ring + diffuse layered shadow; dark uses a white-alpha ring, top highlight and deeper shadow.
- Tactile shadows: `shadow-hz-key` (raised keycap), `shadow-hz-key-down` (pressed), `shadow-hz-tray`, `shadow-hz-well`, `shadow-hz-hi` (inset top highlight for ink/accent/danger/AI fills), `shadow-hz-btn`.
- Tactile fills: `bg-hz-key` (keycap gradient), `bg-hz-tray` (tray gradient), `bg-hz-groove` (engraved separator).

### Motion

- Durations `--hz-dur-1` 120ms, `--hz-dur-2` 180ms, `--hz-dur-3` 260ms; key press 90ms.
- Easings `--hz-ease-out`, `--hz-ease-in-out`, `--hz-ease-spring`.
- Keyframes: `hz-fade-in/out`, `hz-pop-in/out`, `hz-slide-up/down`, `hz-expand/collapse`, `hz-shimmer`, `hz-ai-shimmer`, `hz-pulse-dot`, `hz-caret`, `hz-stream-tail`, `hz-skeleton`, `hz-spin`, `hz-indeterminate`, `hz-wave` (bar-wave loader), `hz-draw` (sparkline draw-in).
- Overlays animate on `data-state`; a global reduced-motion rule collapses animation and transition durations.

## Component inventory

### Foundations and layout
HorizonProvider, Stack, Inline, Divider, Groove, ScrollArea, SplitPane (resizable), Kbd (keycaps), VisuallyHidden, Portal, Tray.

### Actions
Button (pill; `primary` ink / `accent` blue confirm / `secondary` keycap / `soft` / `ghost` / `danger` / `ai`; sizes 26 / 30 / 36; `loading`), IconButton, Key (tactile toolbar key with `pressed`, `live` dot, `shape="square"|"round"`), SplitButton, ButtonGroup, ToggleButton, SegmentedControl (well track + keycap indicator), Toolbar (tray of keys + grooves + optional well search), Link.

### Inputs
TextField (well), TextArea (auto-grow), SearchField (well + keycap shortcut), NumberField, Select, Combobox, TagInput, Checkbox (tri-state, well → ink), RadioGroup + Radio, Switch (well track, keycap thumb), Slider (single and range), ColorSwatchPicker, FileDrop, InlineEdit, FormField, ShortcutInput.

### Data display
Badge, Tag, ResourceChip, Counter, DeltaPill, Avatar, AvatarStack, StatusDot, StatusPill (keycap + icon + mono caps), Tooltip, Card (elevation prop), Stat, Sparkline, DataGrid (sort, row selection, sticky header, resizable columns), ResourceTable, FilteredTable, ChangeTable, Tree (animated expand, sunken hover glide), TrackList (gliding hover highlight; the glide helper is shared by menus, Tree and Sidebar), Timeline, PropertyGrid.

### Feedback
Toaster + toast API, Banner, InlineAlert, ProgressBar (determinate / indeterminate / AI), ProgressRing, Spinner, Skeleton, EmptyState, Loader (`wave` / `dots` / `orbit` / `arc`), ProgressSteps, ConfirmPopover, ErrorCard.

### Overlays and navigation
Dialog, Sheet, Popover, HoverCard, DropdownMenu and ContextMenu (tray, groove separators, mono-caps labels, sunken highlight), CommandPalette (tray, well search, mono-caps sections with counts, sunken selected row with ↵ keycap, bold + underline match), ActionBar (floating tray: close key, title, mono-caps count, action keys), Tabs (`pill` default, `underline` for dense chrome), Accordion, Collapsible, Breadcrumbs, Pagination, Sidebar, Stepper.

### IDE shell
AppFrame (floating panels on the canvas), TitleBar (window controls, run control, key tray), RunControl, DockBar, DockPanel (tabs, actions), EditorTabs (sunken active pill, dirty dot, pinned, close), CodeEditor (static surface: gutter, line numbers, VCS markers, caret row, syntax tokens, inline diff lines, inline ghost suggestion), Minimap, StatusBar + StatusBarItem, Terminal (ANSI-coloured lines), ProblemsList, PathBar, SettingsLayout (settings tree + pane), Icons, FileIcon.

### AI and ADE
ThoughtTrace (`steps` / `reasoning` / `search` / `coding`), StreamedAnswer (stream-tail reveal, sources, follow-ups), ChatThread + ChatMessage, PromptComposer (tray + well; attachments, @-mentions, slash commands, model picker, AI focus ring), AgentStatus, AgentLiveView, ToolRun + ToolRunGroup (keycap cards; collapsible args / result / duration / status), PlanChecklist, PermissionPrompt (tray + well command + keycap actions; allow once / always / deny), CodeBlock (code and diff, copy, apply), DiffReview (hunk accept / reject), ContextTray, ContextMeter, InlineSuggestion, SelectionToolbar (tray + keycap actions), DecisionCard, ModelPicker, TokenUsage, WorkflowGraph, InsightCarousel, ParameterPanel, SessionList.

## Behaviour rules

- Stateful components support controlled and uncontrolled use (`value`/`defaultValue`, `open`/`defaultOpen`, `onValueChange`/`onOpenChange`).
- Interactive controls accept `state?: "hover" | "pressed" | "focused"` (plus `disabled`) so static mocks can show states without input.
- AI components receive plain data props and never fetch. Streaming is driven by props (`streaming`, `simulate`, `onDone`) so apps can connect a real model stream; zero-prop renders simulate a stream for demos.
- Every component accepts `className` and forwards refs where it renders a DOM element.
- Keyboard and focus behaviour come from Radix for overlays, menus, tabs, select; custom widgets (Tree, TrackList, CommandPalette results) implement arrow-key navigation.

## Repository layout

```
horizon-ui/
  LICENSE, THIRD_PARTY_NOTICES.md, README.md
  src/
    tokens/            token source (TS) -> generated tokens.css + tokens.json
    styles/            index.css, tokens.css (generated), base.css, motion.css, utilities.css, tactile.css, safelist.css, fonts.css
    lib/               cn.ts, hooks (useControllable, useStream, useReducedMotion, useGlide), fuzzy, highlight
    icons/             Lucide re-exports + monogram file badges
    components/
      foundations/ actions/ inputs/ data/ feedback/ overlays/ shell/ ai/
    index.ts
  playground/          Vite gallery: every component, light + dark, composed demo screens
  scripts/             build-tokens, build-fonts, build-js, check-classes, screenshot
  sketch/              direction sketches (reference only; not shipped)
  docs/                decisions.md, superpowers/ specs and plans
```

## Build

- `npm run tokens` — generate `tokens.css` / `tokens.json`.
- `npm run css` — Tailwind v4 compile to `dist/horizon-ui.css`.
- `npm run js` — esbuild `src/index.ts` → `dist/index.js` (ESM, React/ReactDOM external, Radix and the used Lucide icons bundled).
- `npm run types` — tsc declarations → `dist/types/`.
- `npm run build` — all of the above, then `npm run check`.
- `npm run dev` — playground.

## Verification

- `tsc --noEmit` passes.
- Smoke render: every export server-renders with default props without throwing.
- Class check: every rendered class resolves to a rule in `dist/horizon-ui.css`.
- Originality guard test passes.
- Visual: Playwright screenshots of every playground section in light and dark, compared against `sketch/v5.html`; graded per wave by an Opus reviewer agent.
- Final: `/design-sync` into a new Claude Design project "HorizonUI" with authored previews graded good and a validated conventions header.

## Build waves

Implementation subagents run on Sonnet with disjoint file sets; review agents run on Opus.

1. Foundations: tokens (incl. tactile), styles, fonts, provider, lib, icons, licence files, originality guard, playground skeleton, scripts.
2. Actions and inputs.
3. Data display and feedback.
4. Overlays and navigation.
5. IDE shell.
6. AI and ADE.
7. Composed demo screens (ADE window, agent dashboard, settings) and polish pass.
8. Claude Design sync.

Each wave ends with typecheck, smoke render, class check, originality guard, screenshots and an Opus review; findings are fixed before the next wave starts.

## Out of scope

- A real code editor engine (CodeEditor is a static, token-driven surface; apps can swap in Monaco/CodeMirror).
- Networked or model-calling behaviour inside components.
- High-contrast theme (can follow later on the same token structure).
- Publishing to npm.
