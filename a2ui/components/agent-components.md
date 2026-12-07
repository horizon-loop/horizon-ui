# Agent components: Blueprint, Question, ReviewFinding

The contract the native (Compose, SwiftUI) and GPUI builds follow. The web build (`src/components/ai/Blueprint.tsx`,
`Question.tsx`, `ReviewFinding.tsx`, shared `thread.tsx`, layout in `blueprintLayout.ts`) is the reference. Props and
events match the A2UI catalog (`a2ui/catalog.json`). Sizes are px; colours and radii are HorizonUI tokens. "Narrow" means
the component's own width is under 512 px (Question, ReviewFinding: a container query) or 560 px (Blueprint: measured).

## Shared: thread

- `ThreadReply`: `{ id?, author, text, meta?, agent? }`. Text supports `` `inline code` ``.
- Row: gap 10; avatar 20 round, `hover-2` fill, initial 10/600 `fg-muted`; agent avatar is the AI gradient (`ai` fill)
  with a 12 sparkle in `fg-on-accent`. Name 12/600 `fg`, meta 11 `fg-subtle` (gap 8); text 12/16 `fg`, 1 px below.
- Inline code: mono 12, `hover-2` fill, padding 0 4, radius `chip` (footnotes: mono only).
- Reply field: field well (`hz-field`), height `field` (34), radius `field`, padding 0 10, 13 px, placeholder `fg-subtle`,
  trailing send button 24 round (14 icon, `fg-subtle`). Enter sends and clears; Escape cancels (ReviewFinding).
- A reply shows at once and stays until the host's `thread` / `replies` value changes.

## Question

Props: `title`, `description`, `options[] { id, label, description?, pros?, cons?, recommended?, effort?, detail? }`,
`multiple`, `allowOther`, `allowMore`, `value: string[]` (two-way; reserved ids `"other"`, `"more"`), `otherText`
(two-way), `moreText` (two-way; the Tell me more field), `morePlaceholder`, `submitLabel` (the send button, default "Send
answer"), `status: "open" | "sending" | "answered"` (two-way; the renderer writes `answered` on send), `thread` (two-way),
`disabled`. Events: `onSubmit` (value, otherText and moreText in the data model), `onReply { text }` (appended to thread).

Tell me more: picking it opens a text field under its row (like Other's field, placeholder `morePlaceholder`, default
"What should the agent explain?"); typing writes `moreText`, Enter sends, and the send button reads "Ask" while Tell me
more is the pick, whatever `submitLabel` says.

States: open, sending (Send busy, inputs locked, status line "Sending…"), answered (collapsed: success check, "Answered ·
N replies", success badge with the answer, chevron to reopen read-only), disabled (choices at 45% opacity).

Layout (desktop / narrow):
- Card: `surface`, `shadow-1` + 1 px `line-soft` ring, radius `card` (12), padding 16 / 14, gap 12.
- Header: gap 10, top-aligned. Status mark 18: dashed 1.5 `line-strong` ring (open), `success` fill with 12 check in
  `on-fill` (answered). Title 14/20 600 `fg`; description 12/16 `fg-muted`. Chevron button 24, 14 icon `fg-subtle`.
- Options list: 1 px `line` ring, radius `card`; rows separated by a 1 px `line` hairline; picked row fill `accent` at 7%.
  Row header min-height 40 / 48, padding 0 12, gap 10: mark 16 (radio: `well` + well shadow, on = ink fill with a 6 px
  `on-ink` dot; checkbox: radius `chip`, on = ink fill with a 12 check), label 13/500, "★ Recommended" 12/500 AI gradient
  text (narrow: "★" only), description 12 `fg-muted` truncated (hidden narrow and on the open row), "Your pick" 11
  `fg-subtle` on the open picked row (hidden narrow), chevron 24 (only when the option has details).
- Open row body: padding 0 12 12 38 / 0 12 12 12, gap 8: description 12/16 `fg`; trade-offs box `panel` fill, 1 px
  `line-soft` ring, radius `key` (8), padding 10 12, two columns gap 12 / one column gap 8; captions "Gains"/"Costs" 11 mono
  caps `fg-subtle`; items 12/16, gap 4, 14 icons (check `success`, minus `fg-subtle`), 4 below the caption; footnote 11
  `fg-subtle` "Low effort · detail".
- Other row: label "Other" + field well (34, radius `field`, 13 px, padding 0 10). Typing picks it; Enter sends.
- Tell me more: pill min-height 38, padding 0 12, gap 8, `surface`, `shadow-1` + `line` ring, full radius; radio mark,
  14 chat icon `fg-muted`, "Tell me more" 12/600, hint 12 `fg-muted` (hidden narrow).
- Footer: status line 11 `fg-subtle` ("1 picked · not sent yet", "2 picked" when multiple, "Nothing picked yet");
  primary Send button 26 high, 12 px, padding 0 12 / 36 high, 13 px, padding 0 16.
- Conversation: 12 top padding over a 1 px `line` hairline, gap 10; caption "Conversation" 11 mono caps `fg-subtle`.

Keys: arrows move between answers (single); Cmd/Ctrl+Enter sends from anywhere in the card.

## DecisionCard (Question's single-answer case)

DecisionCard keeps its API and catalog entry and draws its options with Question's rows (web: the shared `OptionRow` in
`Question.tsx`), so build it from the same row piece.

Props: `title`, `options[] { id, title, description, pros?, cons?, recommended?, effort? }`, `value` (two-way; without
it the recommended option, else the first, starts picked). Event: `onConfirm` (the choice is in `value`).

- Card: HorizonUI Card (`surface`, radius `card`, `shadow-1`, its padding), gap 12. Header: 16 sparkle `ai-2` + title
  14/600 (a heading).
- Options: exactly Question's single-answer list above: one list with a 1 px `line` ring and radius `card`, radio rows
  (min 40 / 48 narrow), "★ Recommended", description beside the label while closed, trade-offs (description, Gains /
  Costs box, "Low effort" footnote) on the open row, picked row `accent` 7%, "Your pick" on the open picked row. No Other,
  no Tell me more, no thread.
- The picked row starts open; picking a row opens it (and closes the other); the chevron opens and closes a row alone.
- Footer: right-aligned primary "Confirm", 26 high, 12 px (narrow 36 high, 13 px), disabled with nothing picked. Confirm
  does not collapse the card.
- Keys: arrows move between the answers and pick them (radio group).


## ReviewFinding

Props: `findings[] { id, severity: blocker|major|minor|nit, title, file, line, endLine?, reviewer?, category?, code?,
codeStart?, reasoning?, fix?: string[] (unified: "+", "-", " "), fixStart?, status?: open|applying|resolved|dismissed,
resolution?, replies? }` (two-way), `active` (two-way, open finding id), `applyHint`, `disabled`. Events (metadata
`extensions.horizonui`): `onApplyFix { findingId }` (status → applying), `onReply { findingId, text }` (appended),
`onDismiss { findingId }` (→ dismissed), `onReopen { findingId }` (→ open). The user's status change shows at once and
holds until the host's `status` changes.

Layout (desktop / narrow); the cards stack with gap 12:
- Finding card: as Question's card. Header gap 10: severity badge (18 high, padding 0 7, full radius, 11/500, 11 icon;
  blocker `danger` fill + `on-fill` text + alert icon; major `warning-tint`/`warning-fg` + triangle; minor
  `info-tint`/`info-fg` + info; nit `hover-2`/`fg-muted` + minus), title 14/20 600, "Found by X · category" 11
  `fg-subtle` (gap 2). Location chip 22 high, padding 0 8, radius `chip`, `hover-2` fill, mono 12 `accent-fg`, 12 file
  icon: at the right on desktop, its own line under the header on narrow.
- Code blocks (excerpt and fix): `inset` fill, 1 px `line-soft` ring, radius `card`, clipped. Header 32 high, padding 0 6
  0 12, `panel` fill, 1 px `line-soft` bottom line, gap 8: 14 icon, name 12/500, language 11 mono caps `fg-subtle`, right
  "lines a–b" 11 `fg-subtle`. Body padding 6 0, mono 12/20 (narrow 11/18 with a right-edge fade to transparent from
  85%), scrolls sideways. Excerpt numbers: 40 wide (narrow 30), padding-right 12 (8), 11 `fg-subtle` tabular. Flagged
  lines fill: blocker `danger` 11%, major `warning` 12%, minor `info` 11%, nit `hover-2`. No side rails.
- Fix: header wand 14 `ai-2`, "Suggested fix" 12/500, "+N" `success-fg` / "−N" `danger-fg` mono 11/500, copy button 26
  round ghost. Two number columns 34 (narrow 30) padding-right 8, sign column 16 centred; added rows `success-tint` with
  `success-fg` sign, removed rows `danger-tint` with `danger-fg` "−" and the text (not the indent) struck through.
- Reasoning: 13/19 `fg`.
- Actions gap 8: primary "Apply fix" (check), secondary keycap "Reply" (reply icon), ghost "Dismiss" (x); 26 high 12 px;
  narrow: each flex 1, 36 high, 13 px. Hint 11 `fg-subtle` right-aligned (hidden narrow). Applying: Apply busy, Reply and
  Dismiss disabled.
- Replies: 12 top padding over a 1 px `line` hairline, gap 10.
- Settled card (resolved/dismissed open finding): one row min 48, padding 8 12 8 16.
- Other findings card: padding 4 0. Head padding 8 16: "N more findings in file" 12/600, "K resolved" 11 `fg-subtle`.
  Rows min 40, padding 0 12 0 16, gap 10, 1 px `line-soft` top line, whole row a button (hover `hover`): badge 72 wide
  centred (narrow: natural), title 12 truncated, "file:line" mono 11 `fg-subtle` (hidden narrow), chevron 14 `fg-subtle`.
  Settled rows: 16 circle-check `success` (dismissed: ban `fg-subtle`) with 28 margins (narrow 0), struck title 12
  `fg-muted`, resolution 11 `fg-subtle` (narrow: under the title), ghost "Reopen".

## Blueprint

Props: `title`, `nodes[] { id, label, detail?, kind?: agent|service|stream|function|store|library|external, group? }`,
`groups[] { id, label, parent? }`, `edges[] { from, to, label?, kind?: data|async|dependency }`, `flows[] { id, label,
steps[] { from, to, text } }`, `flow`, `step` (from 0), `level` ("" = overview) — all three two-way — and `height`
(default 420, narrow 380). Event: `onNodeClick { nodeId }`.

Layout algorithm (`blueprintLayout.ts`, follow it exactly so every runtime draws the same diagram):
- Base direction: left to right (wide), top to bottom (narrow). Each nested group flips the direction.
- Narrow overview (`level` ""): top-level groups are closed cards (open on tap). Inside an opened group everything is open.
- Items per level: in-ports, then nodes and child groups in first-node order, then empty groups, then out-ports. Edges
  leaving the open level end at ports ("from X" with a corner icon before, "to Y" after; 26 high, width = 6 × chars + 22
  (+16 with icon)).
- Rank: longest path over the edges between items (DFS in item order, back edges dropped). Rank gap 40 (horizontal) / 44
  (vertical); horizontal gaps grow to chip width + 12 minus 12 per group edge crossed; a labelled edge and its labelled
  reverse need 72 vertically. Cross gap 20.
- Cross placement: each item's wanted position is the mean of (source centre − its own anchor centre) over edges from
  placed ranks; items sorted by it, then pushed apart by the cross gap; normalised to 0. Items centre along the rank.
- Group padding: 34 top (label), 12 sides, 12 bottom. Node: 52 high, width = clamp(124, max(label × 7.3, detail × 6.6)
  + 57, 200). Closed group card: same box without the chip (+38). Canvas margin 16 (narrow 14) sides and top, 44 bottom.
- Edges: straight when the boxes overlap by ≥ 24 horizontally (vertical line) or ≥ 16 vertically; else an elbow through
  the midpoint when the target is ahead along the base direction; else an L into the target's near side. Corners round
  8. An edge with a reverse twin shifts 10 sideways. Chip at the middle of the longest segment (twins: 30% along).

Look:
- Card: `surface`, `shadow-1` + `line-soft` ring, radius `card`. Header padding 12 14, gap 10: title 14/600; subtitle 11
  `fg-muted` ("3 groups · 8 nodes · drag to pan · ⌘ scroll to zoom · double-click a group to open it") or the breadcrumb
  (12 `fg-muted`, current 500 `fg`, "/" `fg-subtle`, back chevron); flow menu: keycap button 26 (play, label, chevron);
  zoom well (full radius, padding 0 2, gap 2): ghost 26 round −, "%" mono 11 `fg-muted`, +, fit; fullscreen keycap 26.
  Narrow header: two rows, gap 8 (title + fullscreen; breadcrumb + flow menu).
- Canvas: `panel` fill with the dot grid (`hz-grid-bg`: `line-strong` 80% dots every 16).
- Groups: depth 1 radius `tray`, `well` fill + well shadow; deeper radius `card`, 1 px dashed `line-strong`, `surface`
  45%. Label at 12 from the left (narrow: right), 9 from the top: mono 10/12 500 caps tracking 0.1em `fg-subtle`, count
  (nodes + subgroups) 400 at 70%.
- Nodes: radius `card`, padding 0 10, gap 9, `surface`, `shadow-1` + 1 px `line` ring. Kind chip 28, radius `key`, 16
  icon: agent `ai-2` 12% / `ai-2` (sparkles), service `info-tint`/`info-fg` (box), stream `warning-tint`/`warning-fg`
  (broadcast), function `hover-2`/`fg-muted` (cpu), store `success-tint`/`success-fg` (database), library
  `accent-tint`/`accent-fg` (layers), external: no fill, `fg-subtle` (globe), node transparent with a 1 px dashed
  `line-strong` border. Label 13/500, detail mono 11 `fg-muted`. Current step's nodes: 2 px `accent` ring + 6 px `accent`
  18% halo + `shadow-2`.
- Edges 1.5 `line-strong`, arrow 8; async dash 5 5, dependency 1.5 4. Flow: past `accent`; current `accent` 2.25, dash 6
  4 animated (offset −10 per 0.8 s, still under reduced motion), glow drop-shadow 4 `accent` 70%; next `accent` 45%, dash
  4 4. Chips 18 high, padding 0 6, radius `chip`, 11 px, `surface`, `fg-muted`, 1 px `line` ring; flow chips `accent-fg`
  with `accent` 35% ring, current `accent-tint` fill, next 75% opacity.
- Legend (wide): bottom 10, left 14, gap 12, 11 `fg-muted`, 18 px line samples. Minimap (wide): 104 × 60 at right 12 bottom
  10, radius `control`, `surface` 85%, `shadow-1` + `line` ring; top items `line-strong` 70%; view frame 1.5 `accent`.
  Narrow: zoom pill bottom 10 right 10, 26 high, `surface` + `shadow-1` + `line` ring: "%" and fit.
- Step bar (wide): `line` hairline on top, padding 10 14, gap 10: prev/next keycaps 26, dots (6, past `accent` 50%,
  current 16 wide `accent`, next `line-strong`, gap 4), "Step n of N" 11/600 `accent-fg`, text 12 `fg`, edge label chip
  (18 high, `accent-tint`, mono 11/500 `accent-fg`). Narrow: padding 12 14 14, gap 8: dots + count + chip; text; Back
  (keycap) and Next (primary), each flex 1, 36 high, 13 px.

Interaction: drag pans (a press that moves ≥ 4 px; nodes included), Cmd/Ctrl+wheel and pinch zoom at the pointer
(0.4–2, buttons ×1.2), fit = scale down only, centred across, top aligned; double-click a group or press its label to
open it, Escape goes up; arrow keys move to the nearest node or group label in that direction (one tab stop); + − 0 zoom
and fit; focused nodes scroll into view; fullscreen toggles the card.
