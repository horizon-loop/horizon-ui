# A2UI parity: one set of fixtures, five renderers

The four shared fixtures (`a2ui/fixtures`) and `basic-catalog-all` (every Basic Catalog component on one surface;
horizon-native's fixture, copied to `fixtures/` here) drawn by every HorizonUI A2UI renderer, light and dark, at 2x;
`contact-form` (the A2UI specification's stream, `fixtures/` here) by the web and GPUI only, in a 560px column with
16px padding as horizon-gpui's kitchensink story frames it:

| Runtime | Renderer | Kit | Frame |
|---|---|---|---|
| Web (reference) | `@horizonloop/a2ui` on `@a2ui/react` 0.17 | `@horizonloop/ui` | 760px column, 24px padding (`npm run a2ui:fixtures`) |
| GPUI | `horizon-a2ui` (own A2UI 1.0 implementation) | horizon-gpui | the same, `kitchensink shot A2UI/<Fixture>` |
| SwiftUI macOS | `HorizonA2UI` on the A2UI SwiftUI renderer | HorizonDesktop | the same, `HorizonA2UITests` |
| SwiftUI iOS | `HorizonA2UI` | HorizonMobile | 390pt phone, `HorizonA2UITests` on a simulator |
| Compose Android | `horizon-compose-a2ui` on `androidx.a2ui` (v0.9.1 protocol) | Horizon Mobile | 390dp phone, `HorizonA2uiTest` (Robolectric) |

Desktop runtimes are scored against the web at the same width; iOS against Android (the phone kit differs from the web
by design, so the phones are compared with the web by eye below). Every runtime drew every fixture with no renderer
errors (the web, SwiftUI and Compose runs fail on one; the GPUI shot log has no stream error), and no fixture lost a
component.

A caveat on the measure: in light themes a white card on the light canvas differs by less than 24/255, so a shift of
light surfaces costs few pixels (the broken GPUI diff-review heading of the first round scored 22.8% light but would
have scored 4.9% had only the cards moved). The dark scores are the stricter ones, and the script now also flags any
shot more than 25% taller or 20% shorter than its reference.

## Fixed after the first review

| Finding | Fix | Effect |
|---|---|---|
| Web: the primary Button's "Book table" label was invisible (ink on ink) | `views.tsx` `Text` no longer sets `text-hz-fg`: plain text inherits its colour (the surface root sets the ink colour), Markdown text gets `text-inherit`; test in `tests/a2ui/render.test.tsx` | Label drawn in both themes |
| GPUI diff-review: the heading beside the badges wrapped to three lines (22.4–22.8%) | `horizon-a2ui` `basic.rs`: in a start/spaceBetween Row with exactly one Text/Markdown child, the text cell grows (`flex_1`, `min_w_0`) and the other children keep their content width (`flex_none`). The nested badges Row is `w_full` and was taking the line | 4.0% / 4.0% |
| GPUI: no placeholder in an empty `longText` TextField | `basic.rs` passes `placeholder` to `TextArea` and `TextField` (it was read and dropped) | "Allergies, occasion…" shows |
| iOS shots: black bands (7–8px in run-summary, 1px in basic-catalog-all) | `HorizonA2UITests` iOS snapshot: `.fixedSize(horizontal: false, vertical: true)` so both ImageRenderer passes lay out at the ideal height, and the canvas fill bleeds 2pt past the frame for fractional heights | No bands; run-summary iOS vs Android 10.7/9.3% → 9.0/8.6% |
| Android settings-form: "Add reviewer" wrapped under the chips (8.3–8.6%) | Our view, not the kit: a single-line `BasicTextField` in the `FlowRow` took the line's whole width. `HorizonInputs.kt` TagInput field: `widthIn(min = 120.dp).width(IntrinsicSize.Max)`, as wide as its placeholder or draft like the iOS field | 5.7% / 4.6% |
| macOS: HzTokenUsage had no "Budget $2.00 · 32%" row | `HzTokenUsage` draws the web ProgressBar's row (label sm muted, percent sm subtle tabular, 6 above the bar); `budgetCaption(cost:budget:currency:)` tested in `DesktopDashboardTests` | run-summary macOS 5.3/5.4% → 4.8/4.9% |
| iOS: Markdown emphasis not slanted | Not fixed, by decision: HorizonMobile bundles Geist Regular/Medium/SemiBold/Bold and Geist Mono, with no italic face, and the phone kit does not synthesise one. Gap: iOS draws `*emphasis*` upright; Android's text stack slants it synthetically | — |
| diff-review iOS vs Android, 26.5% / 27.6%: text set wider on iOS | Measured, not the tokens: plain Geist body text is the same on both (cap height 22px at 2x; "Totals move out of" 266px against 265px), and `tokens/generate.py --check` passes, so HorizonMobile and Horizon Mobile Compose share one type scale. The difference was our iOS A2UI layer. `AttributedString(markdown:)` left `**strong**` to SwiftUI's bold, which picks Geist Bold (700, about 4% wider: "invoice" 109px against 104px), and set `` `code` `` in mono at the body size (16). Compose (`A2uiMarkdown.kt`) and the web use SemiBold (600) and the code size (13). New `A2UIMarkdownBlock.inline(_:style:)` (`MobileBasicViews.swift`, used by every phone Text, Markdown, alert, table and caption) sets strong runs to the style's family at 600 or heavier and code runs to `HzTokens.Typography.code`; tested in `HorizonA2UITests`. The footer still stacked because the iOS button bar wanted 12pt spare either side of the widest label while the Compose `ButtonBar` only needs the label, padding included, to fit its column. iOS `MobileEqualBar` now uses the Compose rule (`MobileHorizonLayout.swift`) | 26.5/27.6% → 9.4/8.6%; heading on one line, summary four lines, footer side by side, as on Android |
| GPUI basic-catalog-all, 6.2% / 5.0%: the surface about 50px short, filled Seating chips | `horizon-a2ui` `basic.rs` as `views.tsx`: Row, Column and List gap 12 (`gap ?? 3`, was 8), a Row centres its children unless told, List a plain flexbox (horizontal wraps; was a scroller capped at 480), Icon in `fg` (was `fg-muted`), chips are ToggleButtons (ghost, the selected one sunken), DateTimeInput's glyph trails in sans text, and Tabs gets a panel per tab (an inactive web panel stays in the column, empty, with its gap) | 1.0% / 1.1%; run-summary 3.4% / 3.5% → 1.2% / 1.3% |
| GPUI contact-form (the specification's stream, newly scored), 14.5% / 13.1% | The same gaps | 1.1% / 1.1% |
| GPUI approval-card, 5.7% / 6.9%: PermissionPrompt rows 4–8px tighter | Not a spacing token: with no description the web still draws its empty `div`, which takes the tray's 12px gap; horizon-gpui's PermissionPrompt dropped it. It now keeps the 0-tall slot, and the command's `$` takes its exact advance (GPUI ceils text widths, 8 for 7.2) | 2.8% / 2.9% |
| GPUI diff-review and review-finding, 4.0% / 3.3%: code rows a device pixel low, struck lines lower still, inline code too wide | horizon-gpui `CodeText` (code blocks, editor, diff and review rows) puts glyphs on Chromium's baseline (ascent and descent rounded, half-leading floored) and draws line-throughs where Blink does (`ascent / 3 + thickness / 2` above it); inline code is 12px mono with exact 4px pads in 12, 13 and 14px prose (a "JetBrains Mono Inline 13" scaled font, a pad glyph in both scaled fonts; ReviewFinding's 13px reasoning drew 13px code) | 2.4% / 2.3%, 2.6% / 2.6% |
| GPUI question, 3.2% / 3.1% | Question's option labels take their exact advance: GPUI ceils a text's width, which put the star and description up to 1px right | 2.9% / 2.8% |
| GPUI basic-catalog-all: the date read ISO `2026-12-24` where the web's input shows `24.12.2026` | `horizon-a2ui` `locale.rs`: DateTimeInput shows the locale's short date and time as Chromium's input does (Foundation's short patterns, numbers zero-padded, the year in full: `12/24/2026, 02:30 PM` en-US, `24/12/2026` en-GB, `24.12.2026, 14:30` de-DE and ro-RO), takes that form or ISO back, and writes ISO; the locale is `HORIZON_LOCALE`, else the system's (macOS: the current NSLocale with its region settings). The runs pin it to de-DE: the web's Chromium with `--lang` (`scripts/a2ui-fixtures.mjs`), GPUI with `HORIZON_LOCALE` (`scripts/a2ui-parity.py`) | 1.0% / 1.1% → 0.8% / 0.9% |

## Rerun

```
npm run a2ui:parity                          # all five runtimes, then scores, sheets and this report's tables
npm run a2ui:parity -- --runtimes web,gpui   # a subset; the other runtimes' last shots are scored again
npm run a2ui:parity -- --no-render           # score the shots already in shots/
```

Expects `horizon-native` and `horizon-gpui` next to this repo. Dates are pinned to de-DE: Chromium runs with
`--lang=de-DE` and GPUI with `HORIZON_LOCALE=de-DE`. On macOS Chromium formats in the system's own locale (region
settings included) when the asked-for language is the system's, so the pin holds on any Mac not set to German.
Options: `--swift-scratch DIR` / `--derived-data DIR`
(build outside the checkout), `--simulator NAME`; `CARGO_TARGET_DIR` is honoured. A fresh SwiftPM or Xcode build
directory clones the A2UI Swift package with its test submodules: with a global `url.git@github.com:.insteadOf`
rewrite and no SSH key, run it with `GIT_CONFIG_GLOBAL=/dev/null`. Shots, sheets and logs are gitignored; this file is
the record.

## The worst differences now

1. **diff-review, iOS vs Android, 9.4% / 8.6%.** The structure now matches line for line and the whole surface is
   within 9px (4.5pt, 2365px against 2356px at 2x). What is left is mostly in the two code hunks: the Geist Mono rows
   drift a few pixels apart over 24 rows, the long lines truncate one glyph apart, and the glyphs rasterise
   differently. [INFERENCE: CoreText against Robolectric's Skia for the same font and the same 13/20 code token.]
2. **run-summary, iOS vs Android, 9.0% / 8.6%.** The TokenUsage header differs: iOS sets the sparkline above the
   cost line and the block comes out about 13pt taller, which offsets the bar, the totals and the footer; the
   PlanChecklist marks are a thin check-circle glyph on iOS against a solid 2dp ring on Android, and the subtitle wraps
   one word earlier on iOS.
3. **settings-form, macOS vs web, 6.6% / 5.9%.** HzSelect and the TagInput well are 3–4pt shorter than the web
   fields and the label-to-field gaps are smaller; the shortfall reaches 18px by the footer.

Every GPUI fixture is within 0.7–2.3% of the web in both themes. Text now sits on Chromium's baseline everywhere in
horizon-gpui (`web_text`: glyphs moved by Blink's rounding of the ascent and descent and its floored half-leading,
layout untouched), Markdown in a tab panel inherits the panel's `fg-muted` as the web's `text-inherit` does, and
Blueprint's edge labels have a zoomed ring outside the chip at their exact width. What is left is mostly glyph
rasterisation (GPUI's antialiasing against Skia's), and the date `24.12.2026` about 6px narrower (11 at 2x), as
Chromium pads each field of its date input by 1px a side.

## What the scores don't say (read from the sheets)

- **SwiftUI macOS:** Tabs are drawn as underlined text tabs (the web: a segmented pill); the selected ChoicePicker
  chip is ink-filled (the web: a light raised chip); Slider shows `2` (the web `2.0`); dates read `Dec 24, 2026`.
- **SwiftUI iOS:** Markdown emphasis is upright (see the table above).

## Phone kits against the web (by design; not scored)

Both phones agree with each other on structure everywhere; against the web they differ the same way:

- Rows that hold buttons become the phone button bar: full-width primary, ghost secondary (PermissionPrompt: Allow
  once over Deny; run-summary: Open pull request over Run again). The web keeps compact right-aligned buttons.
- PermissionPrompt is the approve sheet as a card: risk tile, large title plus "Apollo asks before actions it cannot
  undo.", the risk as a tag beside the tool, the command wrapped in a code well, the file chip middle-truncated, and
  "Always allow" as a switch row instead of a third button.
- Form hints move under the input; NumberField is a −/+ stepper; Select is a sunken field with an up/down glyph;
  TagInput shows its suggestions as chips; Switch and CheckBox are 56pt rows with the control trailing (Switch) or
  leading (CheckBox); DateTimeInput is a row with a value pill; multi-select ChoicePicker is a list group with checks.
- Stats stack their label over two lines (Files / changed); PlanChecklist and ToolRun are 44pt+ list rows with
  status tags; TokenUsage puts the sparkline beside the cost.
- AgentStatus shows the state as a tag and the elapsed time as `1m 24s` under the name (web: `01:24` at the right).
- DiffReview is unified only, with per-hunk Reject / Accept bars under each hunk and the bulk actions as a button bar
  below the files (web: toolbar with Unified/Split and bulk actions above).

## Eval: does a model pick and fill the components? (A2UI eval framework, Inspect AI)

`eval/horizonui_v1_0.yaml` is a dataset for the A2UI project's evaluation framework (`a2ui-project/a2ui`, `eval/`,
built on Inspect AI): 13 samples, each a conversation (several with tool calls and results) that should end in a
HorizonUI surface: an approval (PermissionPrompt), a run summary (ToolRun, Stat, PlanChecklist), a settings form with
named bindings, a diff review, a DecisionCard, a deployments table, an ErrorCard, a WorkflowGraph, a Stat overview, a
Markdown + CodeBlock answer, an EmptyState, a booking form with both catalogs offered, and a stateful update of an
existing approval surface. Each has a judge rubric (`target`) and short deterministic `assertions` (components that
must or must not appear, bindings, action names, message types). `eval/install.sh` copies the catalog (with the
`common_types.json` its `$ref`s name) to `catalogs/horizonui/v1/` of an a2ui checkout, the fixtures beside it as
few-shot examples, and the dataset to `eval/datasets/horizonui_v1_0.yaml`.

Run it (needs a model key; the Stage 3 judge needs `GEMINI_API_KEY`, or pass `--no-judge`):

```
git clone https://github.com/a2ui-project/a2ui ../a2ui-project    # from this repo; any path outside it
a2ui/parity/eval/install.sh ../a2ui-project
cd ../a2ui-project/eval && uv sync --extra frontier
# Without the project's Transcrypt password its own datasets/*.yaml are ciphertext and fail to load; move them out:
mkdir -p ../encrypted && find datasets -name '*.yaml' ! -name horizonui_v1_0.yaml -exec mv {} ../encrypted/ \;
uv run main.py --dataset horizonui_v1_0 --strategies direct,express --model anthropic/claude-sonnet-4-5 --profile cloud
uv run main.py --dataset horizonui_v1_0 --model google/gemini-3.6-flash --tier smoke         # the 4 smoke samples
uv run python bin/report_evals.py logs/<run>.eval                                           # pass = Stage 1+2 and judge C
```

Checked here without a model key: the dataset loads and validates against the framework's `dataset_schema.json`
(13 samples); the HorizonUI catalog loads and is put in the prompt (about 24.5k input tokens per sample with the
direct strategy, 16.5k with express, for the full 64-component catalog); and the four shared fixtures, given as the
answer to their matching samples through Inspect's `mockllm`, pass Stage 1 (strict validation against the catalog)
and Stage 2 (the assertions). Not run: any real model, the judge, Pass@K retries.

## Results

The tables below, the automatic flags and the renderers' substitute and gap lists are rewritten by every run.

<!-- a2ui-parity:generated:begin (scripts/a2ui-parity.py rewrites this part) -->

Generated 2026-12-03T16:13 by `npm run a2ui:parity` (scripts/a2ui-parity.py).

## Runs

| Runtime | Status | Shots | Run at | Log |
|---|---|---|---|---|
| Web (React) | ok | 18/18 | 2026-12-03T15:59 | `logs/web.log` |
| GPUI (Rust, macOS) | ok | 18/18 | 2026-12-03T16:00 | `logs/gpui.log` |
| SwiftUI macOS | ok | 16/16 | 2026-12-03T16:01 | `logs/macos.log` |
| SwiftUI iOS | ok | 16/16 | 2026-12-03T16:02 | `logs/ios.log` |
| Compose Android | ok | 16/16 | 2026-12-03T16:13 | `logs/android.log` |
| Compose Desktop | ok | 18/18 | 2026-12-03T16:02 | `logs/compose-desktop.log` |
| Compose iOS | ok | 16/16 | 2026-12-03T16:13 | `logs/ios-compose.log` |

Score: share of pixels whose largest channel differs by more than 24/255 after trimming both shots to their content and padding to the taller one (see the script's header). close <= 5% (anti-aliasing, text metrics), drift <= 12%, differs > 12%. Heights are CSS px of content incl. the 24px bottom padding.

## approval-card

Components: `AgentStatus`, `Column`, `InlineAlert`, `PermissionPrompt`

| Runtime | vs | Theme | Score | Verdict | Height ref → runtime | Sheet |
|---|---|---|---|---|---|---|
| GPUI (Rust, macOS) | Web (React) | light | 1.9% | close | 403 → 404 | [sheet](sheets/approval-card-light.web-vs-gpui.png) |
| GPUI (Rust, macOS) | Web (React) | dark | 2.0% | close | 393 → 393 | [sheet](sheets/approval-card-dark.web-vs-gpui.png) |
| SwiftUI macOS | Web (React) | light | 3.8% | close | 403 → 392 | [sheet](sheets/approval-card-light.web-vs-macos.png) |
| SwiftUI macOS | Web (React) | dark | 4.1% | close | 393 → 392 | [sheet](sheets/approval-card-dark.web-vs-macos.png) |
| Compose Desktop | Web (React) | light | 1.2% | close | 403 → 403 | [sheet](sheets/approval-card-light.web-vs-compose-desktop.png) |
| Compose Desktop | Web (React) | dark | 1.6% | close | 393 → 393 | [sheet](sheets/approval-card-dark.web-vs-compose-desktop.png) |
| Compose Android | SwiftUI iOS | light | 5.6% | drift | 783 → 782 | [sheet](sheets/approval-card-light.ios-vs-android.png) |
| Compose Android | SwiftUI iOS | dark | 5.1% | drift | 783 → 782 | [sheet](sheets/approval-card-dark.ios-vs-android.png) |
| Compose iOS | Compose Android | light | 1.7% | close | 782 → 782 | [sheet](sheets/approval-card-light.android-vs-ios-compose.png) |
| Compose iOS | Compose Android | dark | 2.0% | close | 782 → 782 | [sheet](sheets/approval-card-dark.android-vs-ios-compose.png) |

Phone against the web (not scored): [light](sheets/approval-card-light.phone-vs-web.png), [dark](sheets/approval-card-dark.phone-vs-web.png).

## basic-catalog-all

Components: `Button`, `Card`, `CheckBox`, `ChoicePicker`, `Column`, `DateTimeInput`, `Divider`, `Icon`, `List`, `Modal`, `Row`, `Slider`, `Tabs`, `Text`, `TextField`

| Runtime | vs | Theme | Score | Verdict | Height ref → runtime | Sheet |
|---|---|---|---|---|---|---|
| GPUI (Rust, macOS) | Web (React) | light | 0.8% | close | 899 → 899 | [sheet](sheets/basic-catalog-all-light.web-vs-gpui.png) |
| GPUI (Rust, macOS) | Web (React) | dark | 0.9% | close | 898 → 898 | [sheet](sheets/basic-catalog-all-dark.web-vs-gpui.png) |
| SwiftUI macOS | Web (React) | light | 4.5% | close | 899 → 891 | [sheet](sheets/basic-catalog-all-light.web-vs-macos.png) |
| SwiftUI macOS | Web (React) | dark | 4.2% | close | 898 → 891 | [sheet](sheets/basic-catalog-all-dark.web-vs-macos.png) |
| Compose Desktop | Web (React) | light | 0.7% | close | 899 → 899 | [sheet](sheets/basic-catalog-all-light.web-vs-compose-desktop.png) |
| Compose Desktop | Web (React) | dark | 0.9% | close | 898 → 898 | [sheet](sheets/basic-catalog-all-dark.web-vs-compose-desktop.png) |
| Compose Android | SwiftUI iOS | light | 5.2% | drift | 1107 → 1101 | [sheet](sheets/basic-catalog-all-light.ios-vs-android.png) |
| Compose Android | SwiftUI iOS | dark | 5.0% | close | 1107 → 1101 | [sheet](sheets/basic-catalog-all-dark.ios-vs-android.png) |
| Compose iOS | Compose Android | light | 0.3% | close | 1101 → 1101 | [sheet](sheets/basic-catalog-all-light.android-vs-ios-compose.png) |
| Compose iOS | Compose Android | dark | 0.8% | close | 1101 → 1101 | [sheet](sheets/basic-catalog-all-dark.android-vs-ios-compose.png) |

Phone against the web (not scored): [light](sheets/basic-catalog-all-light.phone-vs-web.png), [dark](sheets/basic-catalog-all-dark.phone-vs-web.png).

## blueprint

Components: `Blueprint`, `Column`, `Text`

| Runtime | vs | Theme | Score | Verdict | Height ref → runtime | Sheet |
|---|---|---|---|---|---|---|
| GPUI (Rust, macOS) | Web (React) | light | 2.1% | close | 605 → 605 | [sheet](sheets/blueprint-light.web-vs-gpui.png) |
| GPUI (Rust, macOS) | Web (React) | dark | 2.2% | close | 605 → 605 | [sheet](sheets/blueprint-dark.web-vs-gpui.png) |
| SwiftUI macOS | Web (React) | light | 2.1% | close | 605 → 604 | [sheet](sheets/blueprint-light.web-vs-macos.png) |
| SwiftUI macOS | Web (React) | dark | 2.7% | close | 605 → 604 | [sheet](sheets/blueprint-dark.web-vs-macos.png) |
| Compose Desktop | Web (React) | light | 1.3% | close | 605 → 605 | [sheet](sheets/blueprint-light.web-vs-compose-desktop.png) |
| Compose Desktop | Web (React) | dark | 1.8% | close | 605 → 605 | [sheet](sheets/blueprint-dark.web-vs-compose-desktop.png) |
| Compose Android | SwiftUI iOS | light | 2.8% | close | 681 → 680 | [sheet](sheets/blueprint-light.ios-vs-android.png) |
| Compose Android | SwiftUI iOS | dark | 4.5% | close | 681 → 680 | [sheet](sheets/blueprint-dark.ios-vs-android.png) |
| Compose iOS | Compose Android | light | 1.3% | close | 680 → 680 | [sheet](sheets/blueprint-light.android-vs-ios-compose.png) |
| Compose iOS | Compose Android | dark | 1.6% | close | 680 → 680 | [sheet](sheets/blueprint-dark.android-vs-ios-compose.png) |

Phone against the web (not scored): [light](sheets/blueprint-light.phone-vs-web.png), [dark](sheets/blueprint-dark.phone-vs-web.png).

## contact-form

Components: `Button`, `Card`, `CheckBox`, `ChoicePicker`, `Column`, `Divider`, `Icon`, `Row`, `Text`, `TextField`

| Runtime | vs | Theme | Score | Verdict | Height ref → runtime | Sheet |
|---|---|---|---|---|---|---|
| GPUI (Rust, macOS) | Web (React) | light | 0.8% | close | 598 → 598 | [sheet](sheets/contact-form-light.web-vs-gpui.png) |
| GPUI (Rust, macOS) | Web (React) | dark | 0.8% | close | 598 → 598 | [sheet](sheets/contact-form-dark.web-vs-gpui.png) |
| Compose Desktop | Web (React) | light | 0.6% | close | 598 → 598 | [sheet](sheets/contact-form-light.web-vs-compose-desktop.png) |
| Compose Desktop | Web (React) | dark | 0.7% | close | 598 → 598 | [sheet](sheets/contact-form-dark.web-vs-compose-desktop.png) |

## diff-review

Components: `Badge`, `Button`, `Column`, `DiffReview`, `Markdown`, `Row`, `Text`

| Runtime | vs | Theme | Score | Verdict | Height ref → runtime | Sheet |
|---|---|---|---|---|---|---|
| GPUI (Rust, macOS) | Web (React) | light | 2.2% | close | 624 → 624 | [sheet](sheets/diff-review-light.web-vs-gpui.png) |
| GPUI (Rust, macOS) | Web (React) | dark | 2.1% | close | 622 → 622 | [sheet](sheets/diff-review-dark.web-vs-gpui.png) |
| SwiftUI macOS | Web (React) | light | 3.1% | close | 624 → 622 | [sheet](sheets/diff-review-light.web-vs-macos.png) |
| SwiftUI macOS | Web (React) | dark | 3.3% | close | 622 → 622 | [sheet](sheets/diff-review-dark.web-vs-macos.png) |
| Compose Desktop | Web (React) | light | 1.6% | close | 624 → 624 | [sheet](sheets/diff-review-light.web-vs-compose-desktop.png) |
| Compose Desktop | Web (React) | dark | 1.9% | close | 622 → 622 | [sheet](sheets/diff-review-dark.web-vs-compose-desktop.png) |
| Compose Android | SwiftUI iOS | light | 9.4% | drift | 1182 → 1178 | [sheet](sheets/diff-review-light.ios-vs-android.png) |
| Compose Android | SwiftUI iOS | dark | 8.6% | drift | 1182 → 1178 | [sheet](sheets/diff-review-dark.ios-vs-android.png) |
| Compose iOS | Compose Android | light | 1.0% | close | 1178 → 1178 | [sheet](sheets/diff-review-light.android-vs-ios-compose.png) |
| Compose iOS | Compose Android | dark | 1.8% | close | 1178 → 1178 | [sheet](sheets/diff-review-dark.android-vs-ios-compose.png) |

Phone against the web (not scored): [light](sheets/diff-review-light.phone-vs-web.png), [dark](sheets/diff-review-dark.phone-vs-web.png).

## question

Components: `Column`, `Question`, `Text`

| Runtime | vs | Theme | Score | Verdict | Height ref → runtime | Sheet |
|---|---|---|---|---|---|---|
| GPUI (Rust, macOS) | Web (React) | light | 1.9% | close | 715 → 715 | [sheet](sheets/question-light.web-vs-gpui.png) |
| GPUI (Rust, macOS) | Web (React) | dark | 1.9% | close | 715 → 715 | [sheet](sheets/question-dark.web-vs-gpui.png) |
| SwiftUI macOS | Web (React) | light | 3.0% | close | 715 → 714 | [sheet](sheets/question-light.web-vs-macos.png) |
| SwiftUI macOS | Web (React) | dark | 3.2% | close | 715 → 714 | [sheet](sheets/question-dark.web-vs-macos.png) |
| Compose Desktop | Web (React) | light | 1.4% | close | 715 → 715 | [sheet](sheets/question-light.web-vs-compose-desktop.png) |
| Compose Desktop | Web (React) | dark | 1.6% | close | 715 → 715 | [sheet](sheets/question-dark.web-vs-compose-desktop.png) |
| Compose Android | SwiftUI iOS | light | 5.9% | drift | 897 → 897 | [sheet](sheets/question-light.ios-vs-android.png) |
| Compose Android | SwiftUI iOS | dark | 6.9% | drift | 897 → 897 | [sheet](sheets/question-dark.ios-vs-android.png) |
| Compose iOS | Compose Android | light | 2.8% | close | 897 → 898 | [sheet](sheets/question-light.android-vs-ios-compose.png) |
| Compose iOS | Compose Android | dark | 3.1% | close | 897 → 898 | [sheet](sheets/question-dark.android-vs-ios-compose.png) |

Phone against the web (not scored): [light](sheets/question-light.phone-vs-web.png), [dark](sheets/question-dark.phone-vs-web.png).

## review-finding

Components: `Column`, `ReviewFinding`, `Text`

| Runtime | vs | Theme | Score | Verdict | Height ref → runtime | Sheet |
|---|---|---|---|---|---|---|
| GPUI (Rust, macOS) | Web (React) | light | 2.3% | close | 1019 → 1020 | [sheet](sheets/review-finding-light.web-vs-gpui.png) |
| GPUI (Rust, macOS) | Web (React) | dark | 2.3% | close | 1019 → 1020 | [sheet](sheets/review-finding-dark.web-vs-gpui.png) |
| SwiftUI macOS | Web (React) | light | 2.5% | close | 1019 → 1019 | [sheet](sheets/review-finding-light.web-vs-macos.png) |
| SwiftUI macOS | Web (React) | dark | 2.8% | close | 1019 → 1019 | [sheet](sheets/review-finding-dark.web-vs-macos.png) |
| Compose Desktop | Web (React) | light | 1.5% | close | 1019 → 1020 | [sheet](sheets/review-finding-light.web-vs-compose-desktop.png) |
| Compose Desktop | Web (React) | dark | 1.8% | close | 1019 → 1020 | [sheet](sheets/review-finding-dark.web-vs-compose-desktop.png) |
| Compose Android | SwiftUI iOS | light | 9.5% | drift | 1093 → 1102 | [sheet](sheets/review-finding-light.ios-vs-android.png) |
| Compose Android | SwiftUI iOS | dark | 10.2% | drift | 1093 → 1102 | [sheet](sheets/review-finding-dark.ios-vs-android.png) |
| Compose iOS | Compose Android | light | 4.6% | close | 1102 → 1103 | [sheet](sheets/review-finding-light.android-vs-ios-compose.png) |
| Compose iOS | Compose Android | dark | 5.0% | close | 1102 → 1103 | [sheet](sheets/review-finding-dark.android-vs-ios-compose.png) |

Phone against the web (not scored): [light](sheets/review-finding-light.phone-vs-web.png), [dark](sheets/review-finding-dark.phone-vs-web.png).

## run-summary

Components: `Button`, `Card`, `Column`, `Divider`, `PlanChecklist`, `Row`, `Stat`, `StatusPill`, `TokenUsage`, `ToolRun`

| Runtime | vs | Theme | Score | Verdict | Height ref → runtime | Sheet |
|---|---|---|---|---|---|---|
| GPUI (Rust, macOS) | Web (React) | light | 0.9% | close | 911 → 912 | [sheet](sheets/run-summary-light.web-vs-gpui.png) |
| GPUI (Rust, macOS) | Web (React) | dark | 0.9% | close | 911 → 912 | [sheet](sheets/run-summary-dark.web-vs-gpui.png) |
| SwiftUI macOS | Web (React) | light | 4.8% | close | 911 → 892 | [sheet](sheets/run-summary-light.web-vs-macos.png) |
| SwiftUI macOS | Web (React) | dark | 4.9% | close | 911 → 892 | [sheet](sheets/run-summary-dark.web-vs-macos.png) |
| Compose Desktop | Web (React) | light | 0.6% | close | 911 → 912 | [sheet](sheets/run-summary-light.web-vs-compose-desktop.png) |
| Compose Desktop | Web (React) | dark | 0.7% | close | 911 → 912 | [sheet](sheets/run-summary-dark.web-vs-compose-desktop.png) |
| Compose Android | SwiftUI iOS | light | 9.0% | drift | 1098 → 1076 | [sheet](sheets/run-summary-light.ios-vs-android.png) |
| Compose Android | SwiftUI iOS | dark | 8.6% | drift | 1098 → 1076 | [sheet](sheets/run-summary-dark.ios-vs-android.png) |
| Compose iOS | Compose Android | light | 0.6% | close | 1076 → 1076 | [sheet](sheets/run-summary-light.android-vs-ios-compose.png) |
| Compose iOS | Compose Android | dark | 0.7% | close | 1076 → 1076 | [sheet](sheets/run-summary-dark.android-vs-ios-compose.png) |

Phone against the web (not scored): [light](sheets/run-summary-light.phone-vs-web.png), [dark](sheets/run-summary-dark.phone-vs-web.png).

## settings-form

Components: `Button`, `Card`, `CheckBox`, `Column`, `FormField`, `NumberField`, `Row`, `Select`, `Slider`, `Switch`, `TagInput`, `TextField`

| Runtime | vs | Theme | Score | Verdict | Height ref → runtime | Sheet |
|---|---|---|---|---|---|---|
| GPUI (Rust, macOS) | Web (React) | light | 0.7% | close | 637 → 637 | [sheet](sheets/settings-form-light.web-vs-gpui.png) |
| GPUI (Rust, macOS) | Web (React) | dark | 0.7% | close | 637 → 637 | [sheet](sheets/settings-form-dark.web-vs-gpui.png) |
| SwiftUI macOS | Web (React) | light | 6.6% | drift | 637 → 610 | [sheet](sheets/settings-form-light.web-vs-macos.png) |
| SwiftUI macOS | Web (React) | dark | 5.9% | drift | 637 → 610 | [sheet](sheets/settings-form-dark.web-vs-macos.png) |
| Compose Desktop | Web (React) | light | 2.2% | close | 637 → 639 | [sheet](sheets/settings-form-light.web-vs-compose-desktop.png) |
| Compose Desktop | Web (React) | dark | 2.3% | close | 637 → 639 | [sheet](sheets/settings-form-dark.web-vs-compose-desktop.png) |
| Compose Android | SwiftUI iOS | light | 5.7% | drift | 889 → 886 | [sheet](sheets/settings-form-light.ios-vs-android.png) |
| Compose Android | SwiftUI iOS | dark | 4.6% | close | 889 → 886 | [sheet](sheets/settings-form-dark.ios-vs-android.png) |
| Compose iOS | Compose Android | light | 0.5% | close | 886 → 886 | [sheet](sheets/settings-form-light.android-vs-ios-compose.png) |
| Compose iOS | Compose Android | dark | 0.7% | close | 886 → 886 | [sheet](sheets/settings-form-dark.android-vs-ios-compose.png) |

Phone against the web (not scored): [light](sheets/settings-form-light.phone-vs-web.png), [dark](sheets/settings-form-dark.phone-vs-web.png).

## Flags (automatic)

- None: every runtime drew every fixture, no shot clipped, every content height within 80–125% of its reference.

## Substitutes and gaps each renderer lists

From the renderers' own lists (`DesktopViews`/`MobileViews` `basicSubstitutes` + `horizonSubstitutes` in HorizonA2UI, `HorizonA2ui.substitutes` per platform in horizon-compose-a2ui, horizon-a2ui's render comments), so this section follows the code.

| Component | SwiftUI macOS | SwiftUI iOS | Compose (Android, iOS) | Compose Desktop |
|---|---|---|---|---|
| `Accordion` | disclosure rows (plain hairlines or HzCard-like surfaces) composed from tokens | HzRows with chevrons in a flat card group opening their content | HzRows with chevrons in a flat card group opening their content | disclosure rows composed from tokens (plain: a hairline under each; card: an HzCard per item) |
| `AgentStatus` |  | the session screen's agent header: AI tile, name, state tag, detail, mono model · elapsed | the session screen's agent header: AI tile, name, state tag, detail, mono model · elapsed |  |
| `AudioPlayer` | the A2UI SwiftUI renderer's AudioPlayer in a Horizon card frame | the A2UI SwiftUI renderer's AudioPlayer in a Horizon card frame | a flat Horizon card row with a play / pause key driving the platform player (Android MediaPlayer, iOS AVPlayer) | an HzCard row with the description and an Open button (no JVM audio player) |
| `Avatar` | HzAvatar; `src` loads into an AsyncImage over the initials | a circle with initials on the AI gradient (the settings screen's avatar), bot glyph, status dot | a circle with the src photo, or initials on the AI gradient while it loads or when it fails; bot glyph, status dot | HzAvatar; `src` loads into its image over the initials |
| `AvatarStack` | overlapping HzAvatars with a +N counter | overlapping avatar circles ringed in the background colour and a +N chip | overlapping avatar circles (photos or initials) ringed in the background colour and a +N chip | overlapping HzAvatars ringed in the surface colour and a +N counter |
| `Badge` |  | HzTag metrics (24pt tinted pill) with solid and outline variants and an optional icon | HzTag metrics (24dp tinted pill) with solid and outline variants and an optional icon |  |
| `Banner` | a tone-tinted strip with an HzIconButton dismiss | a tinted r16 strip with the tone icon, the action and a 44pt close key | a tinted r16 strip with the tone icon, the action and a 44dp close key | a tone-tinted, ringed strip with the action and an HzIconButton dismiss |
| `ButtonGroup` |  | buttons in a row; attached: inside the HzSegmented sunken pill well | buttons in a row; attached: inside the HzSegmented sunken pill well | HzButtonGroup when every child is a labelled Button; otherwise the children in a row (attached: 1px overlap) |
| `Card` |  | HzCard (flat: elevation is not drawn, the phone keeps one raised tray per screen) with the HorizonUI header and footer | HzCard (flat: elevation is not drawn) with the HorizonUI header and footer |  |
| `CheckBox` |  | a 56pt row with a 22pt sunken box that turns ink with a check (HorizonMobile has no checkbox) | a 56dp row with a 22dp sunken box that turns ink with a check (Horizon Mobile has no checkbox) |  |
| `ChoicePicker` | HzSelect (one of many), HzCheckbox list (many) or small HzButtons (chips); no RadioGroup yet | HzChip (chips) or a HzListGroup of rows with a check mark (checkbox style) | HzChip (chips) or an HzListGroup of HzRows with a check mark (checkbox style) |  |
| `CodeBlock` |  | HzCodeBlock (diff variant: HzDiffLine) with small Copy / Insert / Apply buttons below | HzCodeBlock (diff variant: HzDiffLine) with small Copy / Insert / Apply buttons below |  |
| `Column` |  | the shared Column layout on the gap scale (web steps of 4pt) | the shared Column layout on the gap scale (steps of 4dp) |  |
| `DataGrid` |  | HzListGroup of HzRows (first column as title, the rest as the subtitle, a right-aligned column trailing), sort chips, check boxes for selection (no columns on a phone) | HzListGroup of HzRows (first column as title, the rest as the subtitle, a right-aligned column trailing), sort chips, check boxes for selection (no columns on a phone) |  |
| `DateTimeInput` | a SwiftUI DatePicker (field style) in HzFormField (no HorizonDesktop date picker) | a raised value pill in a Horizon row opening an hzSheet with the graphical DatePicker | a raised value pill (the locale's short date / time) in a row opening a Horizon sheet with the platform picker: Android DatePicker / TimePicker, iOS UIDatePicker | HzTextField with the locale's short date/time form and a calendar or clock glyph (no date picker) |
| `DeltaPill` |  | the value in mono and the change as a tinted HzTag | the value in mono and the change as a tinted HzTag |  |
| `DiffReview` |  | the review screen's file cards: file header row, HzDiffHunk + numbered HzDiffLines, Accept / Reject bars; unified view only | the review screen's file cards: file header row, HzDiffHunk + numbered HzDiffLines, Accept / Reject bars; unified view only |  |
| `Divider` |  |  |  | a 1px line-token rule (no Horizon Desktop divider) |
| `EmptyState` | a centred icon tile, title, description and actions | the large lead tile, title and description centred, actions below | the large lead tile, title and description centred, actions below | a centred hover-2 icon tile, title, description and the actions |
| `ErrorCard` | HzCard with a danger title, a collapsible stack trace well and HzButtons | HzCard with a risk lead tile, a disclosure for the stack in a sunken well, small Retry / Report / Copy buttons | HzCard with a risk lead tile, a disclosure for the stack in a sunken well, small Retry / Report / Copy buttons | HzCard with a danger title, a collapsible stack trace well and small HzButtons |
| `FileDrop` | a dashed drop zone with an NSOpenPanel browse and an accent progress line | a dashed r16 zone with a large lead tile and a Choose files button opening the document picker (no drag and drop on the phone) | a dashed r16 zone with a large lead tile and a Choose files button opening the system document picker (no drag and drop on the phone) | a dashed drop zone taking dropped files, a FileDialog browse and an accent progress line |
| `FormField` |  | the field frame of the basic inputs: footnote label, the input, a caption hint or tinted validation line | the field frame of the basic inputs: footnote label, the input, a caption hint or tinted validation line |  |
| `IconButton` |  | HzIconButton's 44pt circle drawn with a HorizonUI icon name (HzIconButton takes the kit's own icon set) | HzIconButton's 44dp circle drawn with a HorizonUI icon name (HzIconButton takes an ImageVector) |  |
| `Image` | AsyncImage in a Horizon card frame (no HorizonDesktop image view) | AsyncImage in a Horizon card frame (no HorizonMobile image view) | a minimal loader (http(s), data: and file: URLs, no image library; Android BitmapFactory, iOS NSURLSession + Skia) in the variant's frame, the sunken fill while it loads | a Skia-decoded image on the card radius (no Horizon Desktop image view) |
| `InlineAlert` | a tone-tinted, ringed callout composed from tokens | a tinted r14 callout with the tone icon | a tinted r14 callout with the tone icon |  |
| `InsightCarousel` |  | flat metric cards a page at a time with 44pt previous / next keys and page dots | flat metric cards a page at a time with 44dp previous / next keys and page dots |  |
| `Link` | accent text with an HzIconView external-link glyph (no HorizonDesktop link view) | accent underlined text with a 44pt target (no HorizonMobile link) | accent underlined text with a 44dp target (no Horizon Mobile link) | accent (or muted) text, underlined on hover, with the external-link glyph (no Horizon Desktop link) |
| `Markdown` |  | the basic Text's Markdown blocks plus HzCodeBlock fences and tables as row groups | the basic Text's Markdown blocks plus HzCodeBlock fences and tables as row groups |  |
| `Modal` | an HzDialogPanel in a window sheet | hzSheet (Horizon bottom sheet) | a Horizon bottom sheet (HzSheet in a full-screen dialog) | HzDialog opened by its trigger's action |
| `NumberField` | HzTextField with the unit and stepper chevrons as its trailing content | a sunken HzField well with the number between 44pt − / + keys (the phone stepper, no stacked chevrons) | a sunken HzField well with the number between 44dp − / + keys (the phone stepper, no stacked chevrons) | HzTextField with the unit and stacked stepper chevrons as its trailing content (no Horizon Desktop number field) |
| `PermissionPrompt` |  | the approve sheet as a flat card: large risk tile, title, command in a dark code well, Always allow switch row, Allow once (primary) over Deny (ghost) | the approve sheet as a flat card: large risk tile, title, command in a dark code well, Always allow switch row, Allow once (primary) over Deny (ghost) |  |
| `PlanChecklist` | status marks, an HzProgressBar header and capsule variant composed from tokens | HzListGroup rows with status marks (check circle, busy arc, ring, cross); capsules: HzTags | HzListGroup rows with status marks (check circle, busy arc, ring, cross); capsules: HzTags |  |
| `ProgressBar` | HzProgressBar with the web label / percent row above it | a sunken capsule track with the tone fill | a sunken capsule track with the tone fill |  |
| `ProgressSteps` | numbered nodes and success-filled connectors composed from tokens (HzSpinner for active) | status marks joined by connectors (a rail when vertical) | status marks joined by connectors (a rail when vertical) | numbered nodes and success-filled connectors composed from tokens (HzSpinner on the active step) |
| `PropertyGrid` | key/value rows with caps group headers (collapsible) on HorizonDesktop row metrics | HzListGroup rows of muted key and trailing value, grouped under HzSectionLabels | HzListGroup rows of muted key and trailing value, grouped under HzSectionLabels | key / value rows on the list-row metric under HzCaps group headers (collapsible), composed from tokens |
| `RadioGroup` | radio rows composed like HzCheckbox (ink-filled dot) (no HorizonDesktop radio) | an HzListGroup-style group of HzRows with a check on the choice (vertical), HzChips (horizontal) | an HzListGroup-style group of HzRows with a check on the choice (vertical), HzChips (horizontal) |  |
| `ResourceChip` | a keycap (hzKeycap) chip with a categorical monogram | a 36pt hover chip with a categorical monogram tile | a 36dp hover chip with a categorical tile showing the avatarUrl image (the monogram while it loads or when it fails) | a keycap chip with a categorical monogram tile (or the avatarUrl image) |
| `ResourceTable` | HzDataGrid (compact) with an HzStatusDot status column | HzListGroup of HzRows: status-tinted lead tile, name, mono type · updated · size, status tag | HzListGroup of HzRows: status-tinted lead tile, name, mono type · updated · size, status tag | HzDataGrid (compact) with an HzStatusDot status column |
| `Row` |  | the shared Row layout on the gap scale; a row of buttons becomes the phone's shared button bar, a row that does not fit stacks, `wrap` flows | the shared Row layout on the gap scale; a row of buttons becomes the button bar, a row that does not fit stacks, `wrap` flows |  |
| `Select` |  | a sunken field that opens an hzSheet with the options as HzRows (no HorizonMobile picker) | a sunken field that opens an HzSheet with the options as HzRows (no Horizon Mobile picker) |  |
| `Slider` |  | the phone slider drawn from the kit's depths: sunken track, accent fill, raised knob (no HorizonMobile slider) | the phone slider drawn from the kit's depths: sunken track, accent fill, raised knob (no Horizon Mobile slider) |  |
| `Sparkline` |  | a 1.75pt line (and fading area) in the tone colour | a 1.75dp line (and fading area) in the tone colour |  |
| `Stat` |  | the components card's metric layout (footnote label, title value, caption delta) with a sparkline, flat | the components card's metric layout (footnote label, title value, caption delta) with a sparkline, flat |  |
| `StatusPill` | a keycap pill with an HzIconView status glyph and caps label | HzTag with the status dot (the busy arc while syncing), label and mono detail | HzTag with the status dot (the busy arc while syncing), label and mono detail |  |
| `Stepper` | ProgressSteps-style nodes, a hover-2 step panel and HzButtons Back / Next / Finish | numbered dots on a connector, the step title and child, Back / Next full-width buttons | numbered dots on a connector, the step title and child, Back / Next full-width buttons | ProgressSteps-style nodes, a hover-2 step panel and Back (ghost) / Next / Finish HzButtons |
| `Switch` |  |  | a 56dp row with HzSwitch; the whole row toggles it |  |
| `Tabs` |  | HzSegmented over the selected tab's content (the phone's in-content tabs); underline: text tabs over a hairline | HzSegmented over the selected tab's content; underline: text tabs over a hairline |  |
| `Tag` | a hover-2 capsule with a categorical dot and HzIconView glyphs | HzTag with a categorical dot (tone colours stand in for cat-1…8); removable: a 36pt chip with a remove key | HzTag with a categorical dot (tone colours stand in for cat-1…8); removable: a 36dp chip with a remove key | a hover-2 capsule with a categorical dot, a glyph and a remove key |
| `TagInput` | removable tag chips and a bare text field in an HzFieldWell look; suggestions as small HzButtons | removable 36pt chips and a field in a sunken well, suggestions as HzChips | removable 36dp chips and a field in a sunken well, suggestions as HzChips | removable tag chips and a bare text field in the hz-field well; suggestions as small soft HzButtons while focused |
| `TextArea` |  | the HzField sunken r14 well with a multi-line field | the HzField sunken r14 well with a multi-line field | the hz-field well around a multi-line input (no Horizon Desktop text area) |
| `TextField` | HzTextField / HzTextArea; `obscured` is a SecureField in HzFieldWell |  | the HzField well; multi-line, secure, number, leading icon and clear key drawn in the same well | HzTextField; longText and obscured draw the hz-field well around a multi-line / secure input |
| `Timeline` | status nodes on a 1px rail, composed from tokens | status marks on a 1pt hairline rail with title, mono time and description | status marks on a 1dp hairline rail with title, mono time and description | status marks on a 1px line-token rail with title, mono time and description, composed from tokens |
| `TokenUsage` |  | cost in title type, a budget bar, mono token totals and a sparkline | cost in title type, a budget bar, mono token totals and a sparkline |  |
| `ToolRun` |  | the session screen's tool row: lead tile, title over the mono call, status tag and duration, chevron disclosure | the session screen's tool row: lead tile, title over the mono call, status tag and duration, chevron disclosure |  |
| `Tray` |  | the kit's raised tray recipe (theme.depths.tray) around the children (HorizonMobile's trays are the tab bar, composer and action bar) | the kit's raised tray recipe (HzTheme.depths.tray) around the children (Horizon Mobile's trays are the tab bar, composer and action bar) |  |
| `Tree` |  | 44pt indented rows with folder chevrons and file icons in a flat card | 44dp indented rows with folder chevrons and file icons in a flat card |  |
| `Video` | the A2UI SwiftUI renderer's Video in a Horizon card frame | the A2UI SwiftUI renderer's Video in a Horizon card frame | the platform player with its own controls in a flat Horizon card (16:9): Android VideoView with its MediaController, iOS AVPlayerViewController; the poster and a raised play key until it plays | an HzCard row with the poster, the file name and an Open button (no JVM video player) |
| `WorkflowGraph` |  | the nodes as HzRows in flow order joined by connectors with edge labels (no canvas on a phone) | the nodes as HzRows in flow order joined by connectors with edge labels (no canvas on a phone) |  |

### GPUI (horizon-a2ui)

- GPUI has no media player, so Video and AudioPlayer draw a media row that opens the URL in the platform player. (`crates/horizon-a2ui/src/render/basic.rs:1`)
- `required`: Select has no required mark of its own; a FormField around it shows one (`FormField.required`). (`crates/horizon-a2ui/src/render/horizon/controls.rs:391`)
- `suggestions`, `placeholder` and `max` are read when the widget is created (TagInput has no setters for them); `required` has no mark of its own: a FormField around it shows one. (`crates/horizon-a2ui/src/render/horizon/controls.rs:428`)
- indentGuides is applied when the tree is created (Tree has no setter for it). (`crates/horizon-a2ui/src/render/horizon/data.rs:449`)
- `sort` is the initial sort, `selectable`, `resizableColumns`, `density` and `maxHeight` are applied when the grid is created (DataGrid has no setters for them). (`crates/horizon-a2ui/src/render/horizon/data.rs:564`)
- `stickyHeader`: the GPUI grid's header always stays put above its scrolling body. (`crates/horizon-a2ui/src/render/horizon/data.rs:564`)
- Icon names: HorizonUI names (`GitBranch`, `Check`) map to themselves; the Basic Catalog's Material-style names (`accountCircle`, `arrowBack`) map to the closest HorizonUI glyph. (`crates/horizon-a2ui/src/render/icons.rs:1`)

### Compose: horizon-compose-a2ui (android/horizon-a2ui/README.md)

Props Horizon Desktop has no equivalent for, and what is drawn instead:

| Component | Prop | Desktop |
|---|---|---|
| Sparkline | `animate` | ignored: nothing animates on mount |
| DataGrid | `stickyHeader` | ignored: the HzDataGrid header always stays above the scrolling rows |
| Tree | `onActivate` | fires on double click or Enter (HzTree's activation); a single click selects |
| Stat | `icon` | drawn from the shared icon table (`A2uiIcons`), as every icon prop is; `accountCircle` there is a user in a circle where the web draws a plain user |
| ProgressBar | `tone: "ai"` | a solid AI colour where the web draws a gradient |
| Accordion, ErrorCard, Timeline, PropertyGrid, ProgressSteps, Stepper, Banner, EmptyState | (layout) | no Horizon Desktop component: composed from desktop tokens (see `HorizonA2ui.substitutes`) |
| Link, TextArea, NumberField, TagInput, FileDrop, Tag, ResourceChip, AvatarStack | (layout) | no Horizon Desktop component: composed from desktop tokens and kit pieces (see `HorizonA2ui.substitutes`) |
| ButtonGroup | `children` | HzButtonGroup takes labelled buttons only: a group with any other child (an IconButton, a Row) draws the children in a row (attached: overlapping by 1px) |
| TagInput | `suggestions` | small soft buttons under the well while the field is focused; no ArrowUp / ArrowDown navigation of the web's tray |
| FileDrop | `accept` | the FileDialog filters by extension and probed MIME type; macOS's native dialog ignores AWT filters, so there any file can be picked (drops are not filtered, as on the web) |
| Select | `required` | no marker (HzSelect has none; the web sets only `aria-required`) |

<!-- a2ui-parity:generated:end -->
