# a2ui

The HorizonUI catalog for [A2UI](https://a2ui.org) 1.0, published as `https://horizonui.dev/a2ui/v1/catalog.json`, and what every HorizonUI renderer is checked against.

- `catalog.json`: the catalog. Generated; do not edit. It holds the A2UI basic components (nine of them merged with their HorizonUI counterparts: Button, Card, CheckBox, Column, Divider, Row, Slider, Tabs, TextField) and the rest of the agent-facing HorizonUI components.
- `instructions.md`: the catalog's `instructions`, written by hand.
- `fixtures/`: A2UI 1.0 message streams (JSON arrays of messages) that every renderer draws for the cross-platform comparison.
- `parity/`: the cross-runtime comparison. `REPORT.md` scores every fixture on the web, GPUI, SwiftUI (macOS, iOS) and Compose (Android) renderers and lists their substitutes and gaps; `fixtures/` holds the fixtures only the comparison draws (`basic-catalog-all`, from horizon-native); `eval/` is a dataset for the A2UI eval framework (Inspect AI). `npm run a2ui:parity` reruns it all; `npm run openui:parity` scores each native runtime's OpenUI shots against its A2UI shots (and the web's, for the desktop runtimes) into `parity/openui/`.
- `spec/`: the A2UI 1.0 schemas the tests validate against, copied verbatim from `@a2ui/web_core` (Apache-2.0, `spec/LICENSE`).

Regenerate after changing a component's props, `scripts/a2ui-spec.ts` or `instructions.md`: `npm run a2ui:catalog` (it also writes `packages/a2ui/src/catalog.gen.ts`). `tests/a2ui` fails while either file is stale. `npm run a2ui:fixtures` renders the fixtures in Chromium into `screenshots/a2ui/`.

A2UI packages: `@a2ui/react` and `@a2ui/web_core` 0.17.0, `@a2ui/agent` 0.3.0. They were installed on 2026-12-02 with a one-off `--min-release-age=0`, approved by the owner, before the usual 3-day release age had passed; later installs keep the 3-day gate.
