# Changelog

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
