# HorizonUI design-sync notes

- Package shape (no Storybook). Build with `npm run build` (writes dist/index.js, dist/types, dist/horizon-ui.css); converter entry `--entry ./dist/index.js --node-modules ./node_modules`.
- dist/index.js keeps radix-ui, lucide-react, clsx, tailwind-merge external (R98); the converter bundles them from node_modules into _ds_bundle.js — expected.
- Fonts ship base64-inlined in dist/horizon-ui.css as "Inter Variable" and "JetBrains Mono Variable" (latin + latin-ext). The token stacks also name "Inter" / "JetBrains Mono" as fallbacks, which validate flags as [FONT_MISSING]; `runtimeFontPrefixes` suppresses that false positive — the primary families do ship.
- `guidelinesGlob: []` on purpose: docs/decisions.md documents source-system renames and must not ship (originality). `docsDir: .design-sync/docs` holds category-only stubs that regroup secondary exports out of "general".
- Provider: every preview is wrapped in `HorizonProvider theme="light"`; dark cells nest `<HorizonProvider theme="dark">`.
- Demo rule: components render demo content only with zero props; any data prop switches to real data (empty when undefined). Previews must pass realistic data explicitly when they pass any props.

## Preview authoring gotchas (folded from batch learnings)

- Dark cells holding a Tray, Toolbar or Toaster: their drop shadow bleeds past a 16px pad; give the dark wrapper `paddingBottom` 32–40.
- Stable captures: pass `animate={false}` (Sparkline 600ms draw-in) and `pulse={false}` (StatusDot running/ai/syncing).
- Previews may `import { useState } from "react"` (resolves to the page React). Portal uses a callback-ref target so the portalled node lands inside the cell, not document.body.
- Portalled open states (Select, Combobox): give the wrapper a minHeight (Select 280, Combobox 380) so the tray stays on the dark canvas. Combobox shows about 7 rows, then scrolls (by design).
- Overlays opened with `defaultOpen` autofocus their first control (ConfirmPopover focuses Cancel), so a focus ring in the capture is real behaviour.
- `defaultOpen` is not a data prop: ErrorCard keeps its demo stack with it.
- Demo data constants (DEFAULT_RUNS, DEFAULT_COLUMNS…) are not exported, so DataGrid/FilteredTable previews inline their own rows and columns.
- HorizonProvider `density` only changes control/key/row heights; a density demo needs Keys or Buttons to show a difference.
- SplitPane `min` defaults to 160 and clamps a smaller `defaultSize`; pass `min` explicitly.
- Counter `max` defaults to 99; demo `max` with a small value (count 42, max 9 → "9+").
- Props with no visual: InlineEdit `validation` (aria-invalid only; use `state="hover"|"focused"`), ProgressRing `label` (aria-only; ProgressBar's is visible).
- Subtle by design: SegmentedControl hover vs pressed, ResourceChip hover, Slider marks, Tree focused vs inactive selection in light, ScrollArea scrollbar (hover-only, captioned).
- `--color-hz-on-fill` is dark in both themes (oklch 14% / 18%): glyphs on success/danger fills are dark, not white. Intended.
- Avatar at 16/20px with a status dot covers most of the initials; that is how the component renders.
- Freezing motion where a component has no `animate`/`pulse` prop: wrap the cell in a nested `<HorizonProvider reducedMotion>` (inherits theme). It stops the simulate/stream hooks and collapses `hz-animate-*`. The nested provider paints `bg-hz-canvas`, so light cells get the grey canvas.
- Demo-rule traps (these look presentational but turn the demo off, leaving the unset parts empty): CodeEditor `caretLine`/`selection`/`breakpoints`; SettingsLayout `defaultSelected`/`selected`; AppFrame `left={null}`/`titleBar`; StatusBar `left` or `right`; EditorTabs `defaultActive`; Stepper `current` (use `defaultCurrent` + `steps`); InsightCarousel `defaultPage`; ModelPicker and SessionList `defaultValue`; PromptComposer `attachments`/`models`; StreamedAnswer `simulate`/`streaming`; ThoughtTrace `simulate`; ContextMenu `children`; ActionBar title/count without `actions`. Props that keep the demo: `trigger={null}` (Dialog/Sheet/CommandPalette), DiffReview `defaultView`, InlineSuggestion `index`/`total`, ContextTray `layout`, `state`, `on*` handlers.
- Non-exported demo pieces: MockBrowser (AgentLiveView's default frame) is not exported; build a frame from `Skeleton` when passing data.
- Card height: authored cells look capped near 520–700px; the zero-prop DiffReview (36 lines) and ChatMessage (full Markdown answer) get cut, so use shorter explicit data. Single-mode cards add ~24px body padding: story height = viewport height − 60 (AppFrame 740, SettingsLayout 640).
- Opening overlays without controlled props: ContextMenu has no `open`; the preview dispatches a `contextmenu` MouseEvent from a callback ref after 150ms. ModelPicker: `open onOpenChange={noop}` + minHeight 330. ContextMeter compact `defaultOpen` opens upward (add ~150px top padding). CommandPalette dialog with an empty query exceeds 900x620; use `defaultQuery`. Sidebar demo needs ~640px height.
- Popover with no focusable content, and Dialog `dismissible={false}`, show a focus ring around the whole panel (Radix autofocus). Left as-is.
- WorkflowGraph horizontal: ~210px nodes + ~80px gaps, so the default 4-rank flow (~1150px) overflows the 900px viewport; previews use a 3-rank flow. A 1280-wide viewport override would allow the default.
- Arbitrary Tailwind values (`w-[440px]`) are not in dist CSS and silently do nothing in previews; only classes the library itself uses exist. Use inline `style` for preview layout.
- Copy: avoid shortcuts and labels that identify one specific IDE (tests/originality.test.ts lists them); use neutral ones (F2, "Find references").
- ChatThread needs a fixed-height flex parent; keep autoScroll on for error/typing states.

## Component follow-ups found during preview authoring (not fixed in this sync)

- ToolbarSearch: the placeholder span lacks `truncate whitespace-nowrap` (src/components/actions/Toolbar.tsx), so a long placeholder wraps to two lines at ~220px. The preview avoids it by widening.
- ActionBar `floating` in a narrow container: shrink-to-fit width from `left-1/2` collapses the `min-w-0 truncate` title and the last key spills out. Previews pass `className="w-max"`. Fix belongs in src/components/overlays/ActionBar.tsx; the playground floating specimen likely shows it too.
- TitleBar project/branch labels and StatusBar progress label/breadcrumbs lack `whitespace-nowrap`/`shrink-0`; at ~800px they wrap once a run widget, Stop key or progress bar is added. Previews use short names. Fix in src/components/shell/TitleBar.tsx and StatusBar.tsx.

## Card layout overrides (from the first full validate)

- The first full validate flagged 45 cards with `[GRID_OVERFLOW]` (stories wider than the product's grid cells, or overlays escaping their cell). Fixed by the overrides the warning names: 37 cards set to `cardMode: "column"`, 8 portal/fixed cards (ContextMeter, ModelPicker, PromptComposer, FilteredTable, Combobox, Select, ActionBar, Breadcrumbs) set to `cardMode: "single"` with a `primaryStory`. After the targeted rebuild, validate printed no warnings.
- New previews: if a story is wider than about 280px, or opens a portal, add the matching override before grading.

## Known render warns

- None after the overrides above. The build stage lists `[DOCS_UNMAPPED]` for components without a `.design-sync/docs/<Name>.md` page. That is informational: the prompt docs are generated from the .d.ts files, and the docs folder only holds category stubs.

## Re-sync risks

- Conventions header (`.design-sync/conventions.md`, wired via `readmeHeader`) names token and utility classes that exist because of src/styles/safelist.css. If the safelist or token names change, re-validate every class in the header against dist/horizon-ui.css before uploading.
- Previews depend on demo-rule behaviour: a component that adds a prop to (or removes one from) its `isDemo` ignore list changes whether its card shows demo or empty content. Re-grade any card whose component source changed.
- Card heights and single-mode viewports are tuned to current component sizes (AppFrame 740 in 1280x800, SettingsLayout 640 in 1100x700, WorkflowGraph 3-rank horizontal). Growing those components will clip the cards.
- Previews import only from "@horizonloop/ui", plus `useState` from "react" in Portal.tsx. Renaming an export breaks the matching preview at rebuild time.
- The three component follow-ups above are worked around in the previews; once fixed in src, the workarounds (short names, `w-max`, widened ToolbarSearch) can be dropped.
