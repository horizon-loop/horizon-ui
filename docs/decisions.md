# HorizonUI — decision record

Decisions made during design review. The spec and plan are updated to match; this file is the short index.

## 2026-09-30

1. **Visual direction: sketch v5** (`sketch/v5.html`) — the v2 base ("dense -----|-- polished": dense chrome/tree/code, pills, wells, neutral selection, ink primary, floating panels) plus the tactile layer from v4/v5 (keycaps, trays, wells, grooves, mono caps, command palette, status pills, action bars). v1, v3, v4 and v6 (signature-detail experiment, not chosen) are kept for comparison only.
2. **Icons: Lucide** — https://lucide.dev, source https://github.com/lucide-icons/lucide, licence ISC (verified via `npm view lucide-react license`). Package `lucide-react`, rendered at 16px with stroke width ~1.5. HorizonUI re-exports the icons it uses through its own `Icons` namespace so apps depend on HorizonUI names, not Lucide's. File-type icons are HorizonUI's own neutral monogram badges (never language or product logos).
   - Alternatives considered: Phosphor (https://phosphoricons.com, MIT), Tabler (https://tabler.io/icons, MIT).
3. **Originality and licence** — *Licence superseded by ruling 8.* Originally proprietary: `LICENSE` "Copyright (c) 2026 Horizon Loop. All rights reserved.", `package.json` `"license": "UNLICENSED"`, `THIRD_PARTY_NOTICES.md` lists every open-source dependency and font with its licence.
   - The external design systems studied during exploration are concept references only. Implementers never read or copy their source, CSS, token values, path data, demo copy or distinctive names, and the repository does not name them.
   - No third-party trademarks or logos in the library (no language, vendor or IDE marks). Syntax palettes and loaders are HorizonUI's own designs.
   - An automated test (`tests/originality.test.ts`) fails the build if `src/`, `playground/src`, `.design-sync/` or the README mention the reference systems, vendor product names, real model IDs or IDE-specific copy. The JetBrains Mono font name is allowed.
4. **Component renames** (names distinctive to either source):

   | Was | Now |
   |---|---|
   | ToolWindow | DockPanel |
   | ToolWindowStripe | DockBar |
   | RunWidget | RunControl |
   | "islands" layout | floating panels |
   | ThinkingState | ThoughtTrace |
   | StreamingText | StreamedAnswer |
   | ApprovalCard | PermissionPrompt |
   | ToolCallCard / ToolCallGroup | ToolRun / ToolRunGroup |
   | TaskPlan | PlanChecklist |
   | ContextCards | ContextTray |
   | RecommendationCard | DecisionCard |
   | InsightCards | InsightCarousel |
   | FineTuneCard | ParameterPanel |
   | AgentScreen | AgentLiveView |
   | SelectionActions | SelectionToolbar |
   | Flowchart | WorkflowGraph |
   | GlideList | TrackList |
   | EntityChip | ResourceChip |
   | ValuePill | DeltaPill |
   | RecordsTable | ResourceTable |
   | FilterTable | FilteredTable |
   | DiffTable | ChangeTable |
   | LoadingState | Loader |
   | SidebarNav | Sidebar |

   New v5 components: Key, Tray, Groove, StatusPill, ActionBar.

5. **Demo agent name: "Apollo"** — all demo defaults name the agent Apollo; the model picker uses generic tiers (Apollo Fast / Apollo Balanced / Apollo Deep). Apps pass real agent and model names through props.

## 2026-10-03

6. **Keycap hover tints, never moves** — `hz-key` controls (Key, secondary Button/IconButton, ToolRun triggers, the segmented indicator's static hover) keep their rest gradient, ring and `key` shadow on hover and lay the `hover` colour token over the face (`bg-hz-key-hover`). No translate, no bigger shadow; the `key-hover` shadow token is gone. Press still sinks 1px into `key-down`, and toggled-on keys stay sunk. Overrides the sketch's hover lift. Interactive Card, ContextTray items and the checked DecisionCard keep their lift (not keycaps).
7. **Package name: `@horizonloop/ui`**: unscoped `horizon-ui` is taken on npm (an unrelated Vue library), and "Horizon UI" is also a public Chakra/Tailwind template brand. The package now lives under the owned `@horizonloop` scope; the product name (HorizonUI), `HorizonProvider`, the `HorizonUI` global and the `hz` prefix are unchanged. The stylesheet export is `@horizonloop/ui/styles.css`.
8. **Licence: Apache-2.0, attribution through NOTICE** — HorizonUI is published on npm as `@horizonloop/ui` under Apache-2.0, copyright HorizonLoop SRL. `NOTICE` names HorizonLoop SRL as author; section 4(d) of the licence obliges every redistribution and derivative work to carry it. `package.json` `"license": "Apache-2.0"`, `"author": "HorizonLoop SRL"`, `"files"` ships `dist` (without `meta.json`), `NOTICE`, `THIRD_PARTY_NOTICES.md` and `licenses/` (the font licences must travel with the CSS). The originality rules (no source-system names, no trademarks) still apply.
