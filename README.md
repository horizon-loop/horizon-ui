<p align="center"><img src="docs/brand/horizonui-card.png" alt="HorizonUI: one design system for IDEs, agents and devtools. A HorizonLoop project." width="100%"></p>

# HorizonUI

HorizonUI is an agentic-first tactile design system for AI agents, IDEs and dense tools: coding agents build with it (Markdown docs, an MCP server, skills) and agents answer in it (A2UI). On the web it is React 19, built on Tailwind v4 and Radix primitives, ships a light and a dark theme with two densities, and includes everything an IDE-style app needs: window chrome, dock panels, a code editor surface, data grids, settings screens and a full set of components for AI agents. The demo agent in the playground is called Apollo.

Website: [horizonui.dev](https://horizonui.dev/), with [docs](https://horizonui.dev/docs/) (a page per component: live preview, examples, props, keyboard, runtimes), a [kitchen sink](https://horizonui.dev/kitchensink/) of every component, live, and an [llms.txt](https://horizonui.dev/llms.txt).

## Every platform, one look, generative UI included

The same tokens, components and looks on the web and natively, each with an [A2UI](https://horizonui.dev/a2ui/) renderer, so an agent can answer with HorizonUI on any of them.

| Platform | Framework | Library | A2UI renderer |
| --- | --- | --- | --- |
| Web | React 19 · Tailwind 4 | `npm i @horizonloop/ui` | `npm i @horizonloop/a2ui` |
| Android | Jetpack Compose | [`com.horizonloop:horizon-compose:0.4.1`](https://github.com/horizon-loop/horizon-native) | `com.horizonloop:horizon-compose-a2ui:0.4.1` |
| iOS 17+ | SwiftUI | [horizon-native](https://github.com/horizon-loop/horizon-native) Swift package, product `HorizonMobile` | product `HorizonA2UI` |
| Android + iOS | Compose Multiplatform | [`com.horizonloop:horizon-compose:0.4.1`](https://github.com/horizon-loop/horizon-native) in `commonMain` | `com.horizonloop:horizon-compose-a2ui:0.4.1` in `commonMain` |
| macOS 14+ | SwiftUI | [horizon-native](https://github.com/horizon-loop/horizon-native) Swift package, product `HorizonDesktop` | product `HorizonA2UI` |
| macOS, Windows, Linux | Compose Desktop | [`com.horizonloop:horizon-compose:0.4.1`](https://github.com/horizon-loop/horizon-native) + `compose.desktop.currentOs` | `com.horizonloop:horizon-compose-a2ui:0.4.1` |
| macOS | Rust · GPUI | [horizon-gpui](https://github.com/horizon-loop/horizon-gpui), git tag `v0.4.5` | `horizon-a2ui`, same tag |
| macOS, Linux | Luau · zgx | [horizon-zgx](https://github.com/horizon-loop/horizon-zgx) v0.4.3, vendored `horizon/` | `horizon.a2ui`, built in |

Step-by-step installs for each are on [horizonui.dev](https://horizonui.dev/#install); every renderer draws the same [A2UI 1.0 catalog](https://horizonui.dev/a2ui/v1/catalog.json) of 67 components.

## For agents

Paste this into Claude Code, Codex, Cursor or any coding agent, in your project:

> Add HorizonUI to this project. First read https://horizonui.dev/install.md, the setup guide for coding agents, and use its versions, not ones you remember. Scan the project to find its platform and UI framework. If there is no project yet, or it could go more than one way, ask me which platform and framework to use before installing anything. Then follow the guide's steps for that framework, render one HorizonUI component to check it works, and tell me what you changed.

| What | Where |
| --- | --- |
| Docs agents read | [llms.txt](https://horizonui.dev/llms.txt), a Markdown page per component at `https://horizonui.dev/docs/components/<name>.md`, [llms-full.txt](https://horizonui.dev/llms-full.txt), [components.json](https://horizonui.dev/docs/components.json) |
| Context7 | Library [`/horizon-loop/horizon-ui`](https://context7.com/horizon-loop/horizon-ui) (repo, skills, A2UI) and [`/llmstxt/horizonui_dev_llms_txt`](https://context7.com/llmstxt/horizonui_dev_llms_txt) (every component page) |
| Skills (horizonui, horizonui-a2ui) | `claude plugin marketplace add horizon-loop/horizon-ui` then `claude plugin install horizonui@horizonui`; other agents: copy [`plugins/horizonui/skills/`](plugins/horizonui/skills/) |
| MCP server: search, read, install, tokens, validate A2UI | Hosted: `claude mcp add --transport http horizonui https://mcp.horizonui.dev/mcp` (20 tool calls a minute, 240 after an optional GitHub sign-in). Local, offline, pinned, and with `render` to PNG: `claude mcp add horizonui -- npx -y @horizonloop/mcp`. Codex, Cursor and VS Code configs on [horizonui.dev/agents](https://horizonui.dev/agents/) |
| Agents answering with UI | [`@horizonloop/a2ui-agent`](packages/a2ui-agent/): system prompt, JSON Schema for structured outputs, validator |

## Install

HorizonUI is published on npm as `@horizonloop/ui`:

```sh
npm install @horizonloop/ui
```

To use an unreleased build, build it from this repository and install it from the local path (or add it as a workspace package in a monorepo):

```sh
# in this repository
npm install
npm run build

# in your app
npm install /path/to/horizon-ui
```

The package depends on `radix-ui`, `lucide-react`, `clsx` and `tailwind-merge`; they are installed with it and are not copied into `dist/index.js`. React and React DOM 19 are peer dependencies.

Import the stylesheet once and the components from the package:

```tsx
import "@horizonloop/ui/styles.css";
import { HorizonProvider, Button } from "@horizonloop/ui";
```

> **Warning:** with npm's `min-release-age` set, a HorizonUI release younger than it does not install ("No versions available" when no older one qualifies). Your choice how to handle it: wait, exempt HorizonUI with `min-release-age-exclude[]=@horizonloop/*` in your `.npmrc` (npx ignores it), or run a command with `--min-release-age=0` (`npx -y --min-release-age=0 @horizonloop/mcp`). The install guide tells coding agents to leave the setting alone and ask you. The hosted MCP server needs no npm.

### Without a bundler

Pages with no build step (server-rendered templates, static HTML, IDE webviews) load the browser build in `dist/browser/`, also on jsDelivr and unpkg: `react.global.js` (`window.React`, `window.ReactDOM`), `horizon-ui.global.js` (`window.HorizonUI`) and, from `@horizonloop/a2ui`, `a2ui.global.js` (`window.HorizonA2UI`), in that order, with `dist/browser/horizon-ui.css` (fonts as files in `dist/browser/fonts/`, for a Content Security Policy without `data:`). Each script's third-party licences sit beside it, and `integrity.json` lists SRI hashes. They use no `eval`.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@horizonloop/ui@0.4.2/dist/browser/horizon-ui.css">
<script src="https://cdn.jsdelivr.net/npm/@horizonloop/ui@0.4.2/dist/browser/react.global.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@horizonloop/ui@0.4.2/dist/browser/horizon-ui.global.js"></script>
<div id="root"></div>
<script>
  const h = React.createElement, { HorizonProvider, Button } = HorizonUI;
  ReactDOM.createRoot(document.getElementById("root")).render(
    h(HorizonProvider, { theme: "dark" }, h(Button, { variant: "primary" }, "Start a session")));
</script>
```

An import map from esm.sh works too, and [install.md](https://horizonui.dev/install.md) covers it, IDE webviews (CSP, the host's theme) and what is not supported.

## Provider, theme, density and scale

Every component needs a `HorizonProvider` above it. It sets the theme tokens, the density and the reduced-motion switch for everything inside.

```tsx
<HorizonProvider theme="dark" density="compact" scale="small">
  <App />
</HorizonProvider>
```

`theme` is `"light"` or `"dark"`. `density` changes control heights and row sizes. `scale` is the size of the whole UI, after macOS control sizes: `"small"`, `"regular"` (the default) or `"large"`. It changes control heights, paddings, gaps, icon sizes and corner radii, and at large the type steps up 1px; depth and colour stay the same, and every clickable size stays at least 24px (WCAG 2.5.8). `reducedMotion` turns off all HorizonUI animation; the operating-system setting is honoured as well. Each setting inherits from the nearest provider above, so one panel can run at a different scale.

`scale` sets Tailwind's `--spacing`, so your own Tailwind v4 spacing utilities inside the provider follow it too: `p-4` is 14px at small and 18px at large, and so are widths and heights such as `w-64`. Type, radius, container and fraction utilities and arbitrary values (`p-[16px]`) don't change. To keep an area at regular spacing, put `[--spacing:0.25rem]` on its wrapper.

## Styling

- Design tokens are exposed as Tailwind utilities with the `hz` prefix: `bg-hz-surface`, `text-hz-fg-muted`, `rounded-hz-card`, `shadow-hz-2`, `text-hz-sm`. Use these in your own markup so it follows the theme. Tailwind's default palette is not part of the build.
- The stylesheet does not scan your source. It contains the library's own classes plus a shipped set of layout families (flex, grid, gap, padding, margin, sizing, position, overflow and text utilities for the common values). If you need another value, add your own utility or an inline style.
- Motion utilities (`hz-animate-fade-in`, `hz-animate-slide-up`, `hz-transition` and others) share one set of durations and easing curves and switch off with reduced motion.

### The reset and using a host Tailwind v4 setup

`@horizonloop/ui/styles.css` is a compiled Tailwind v4 build. It carries Tailwind's preflight reset scoped to HorizonUI's trees: the `HorizonProvider` element and the wrappers its portals (dialogs, menus, toasts) render into. Inside them, headings, lists, links, buttons and inputs start unstyled; the rest of the page keeps its own base styles. Your own markup inside the provider gets the reset too.

The stylesheet declares the same layer order Tailwind v4 uses (`@layer theme, base, components, utilities`), so it merges with a host that uses Tailwind v4:

- Importing it next to a host Tailwind v4 stylesheet is safe: the host's own preflight still resets its page.
- The stylesheet also defines Tailwind's default theme variables (`--spacing`, `--font-sans`, `--default-*`). If your host customises any of them in its own `@theme`, import `@horizonloop/ui/styles.css` before the host stylesheet so the host's values win within the same layer. HorizonUI's own tokens are all prefixed (`--color-hz-*`, `--radius-hz-*`, `--text-hz-*`, `--spacing-hz-*`) and never collide with the host's.
- Unlayered host CSS always beats layered CSS, whatever the import order: a host rule on bare `button`, `a` or `h1` reaches inside the provider and restyles the components. Scope such rules to your own markup.

### Next.js App Router

The components are client components, and the package marks them `"use client"`: layouts and pages that are server components import `HorizonProvider` and any component from `@horizonloop/ui` directly. `cn`, `Icons`, `FileIcon`, `fileKindFromName`, `fuzzyMatch` and `highlight` stay plain exports, callable on the server.

### The AI gradient rule

The AI colours are three tokens (`ai-1`, `ai-2`, `ai-3`) running from violet to amber. They mark AI at work:

- Live activity uses the gradient or its shimmer: a streaming caret, a running agent's ring, the AI key in the title bar while an agent runs, a shimmering "Apollo · working" status. It stops when the activity stops.
- Things that come from the AI but are not live (an AI-originated action such as the AI button or a "refactor finished" notification, a suggestion badge) use the `ai` variant or tone of the component: the AI button is filled with the gradient, tones are a single tinted mid-hue with ink text.
- Gradient text (the shimmer on a working status) uses `ai-text-1` to `ai-text-3`, the same hues darkened in the light theme so every point of the sweep reads at 4.5:1 or better; fills, rings and the dark theme use `ai-1` to `ai-3`.
- Data visualisation, settings controls and decoration never use it; they stay on ink and the neutral palette.

## Components

- Foundations: HorizonProvider, Stack, Inline, Divider, Groove, Tray, ScrollArea, SplitPane, Kbd, VisuallyHidden, Portal.
- Actions: Button, IconButton, SplitButton, ButtonGroup, ToggleButton, SegmentedControl, Toolbar, Key, Link, Spinner.
- Inputs: TextField, TextArea, SearchField, NumberField, Select, Combobox, TagInput, Checkbox, Radio, Switch, Slider, FormField, InlineEdit, ShortcutInput, ColorSwatchPicker, FileDrop.
- Data: Badge, Tag, Avatar, StatusDot, StatusPill, Card, Stat, Sparkline, Tree, Timeline, PropertyGrid, DataGrid, ResourceTable, FilteredTable, ChangeTable and related displays.
- Feedback: Toaster and `toast`, Banner, InlineAlert, ProgressBar, ProgressRing, Skeleton, EmptyState, Loader, ErrorCard, ConfirmPopover.
- Overlays and navigation: Dialog, Sheet, Popover, HoverCard, Tooltip, DropdownMenu, ContextMenu, CommandPalette, Tabs, Accordion, Breadcrumbs, Pagination, Sidebar, Stepper, ActionBar.
- Shell: AppFrame, TitleBar, RunControl, DockBar, DockPanel, StatusBar, EditorTabs, PathBar, CodeEditor, Minimap, Terminal, ProblemsList, SettingsLayout.
- AI: ChatThread, ChatMessage, PromptComposer, StreamedAnswer, Markdown, ThoughtTrace, AgentStatus, ToolRun, PlanChecklist, PermissionPrompt, DiffReview, CodeBlock, ContextMeter, ContextTray, InlineSuggestion, SelectionToolbar, ModelPicker, SessionList, TokenUsage, WorkflowGraph, InsightCarousel, ParameterPanel, DecisionCard, AgentLiveView, Blueprint, Question, ReviewFinding.

The playground (`npm run dev`) shows every component in light and dark, and three composed screens: an IDE with an Apollo chat, an agent dashboard and a settings page. The website (`site/`) reuses those specimens for its kitchen sink; `.github/workflows/site.yml` publishes it to GitHub Pages on every push to `main`.

The docs app (`site/docs/`) is generated from the code on every site build, never written per component. `scripts/docs-data.ts` reads each component's JSDoc, props (type, default, description) and documented keys from the TypeScript source, and its examples from the stories in `.design-sync/previews/`; the same data writes `llms.txt`. Which components also exist in horizon-gpui and Horizon Mobile comes from `site/src/docs/runtimes.json`, written by `npm run docs:runtimes` with both repositories checked out next to this one; CI has neither, so commit the JSON after re-running it.

## AI components are prop-driven

None of the AI components fetch anything or call a model. They render the state you give them. Your app owns the network, the agent loop and the session store; the components show messages, tool runs, permission requests and streaming text.

To stream an answer, keep the partial text in state and pass it with `streaming`:

```tsx
import { useEffect, useState } from "react";
import { StreamedAnswer } from "@horizonloop/ui";

function Answer({ source }: { source: () => AsyncIterable<string> }) {
  const [partial, setPartial] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setPartial("");
    setDone(false);
    (async () => {
      for await (const chunk of source()) {
        if (cancelled) return;
        setPartial((p) => p + chunk);
      }
      if (!cancelled) setDone(true);
    })();
    return () => { cancelled = true; };
  }, [source]);

  return <StreamedAnswer streaming={!done} content={partial} />;
}
```

While `streaming` is true the answer shows a caret and `aria-busy`; when it turns false the caret goes, and sources and follow-up chips appear if you passed them. `ChatThread` takes `suggestions` (an array of prompt strings) for the empty-state hero; each one is reported through `onSuggestion`, and none are shown unless you pass them. Demo content: a component shows its built-in demo only when it is rendered with no props at all (class names, refs, `aria-*`, `data-*`, event handlers and pure presentation props such as `size`, `variant`, `tone`, `open` or `state` do not count). As soon as you pass any data or content prop, even `cost={undefined}`, the rest renders empty or neutral ("—", 0, an empty list) and never mixes in invented data. `Toaster` is the one exception: it shows demo toasts only with `demo`.

## Agents can use your page

`@horizonloop/ui/agent` (preview) lets an agent read the components on a page and call their actions directly: one `act`
with every step of a task, instead of reading the accessibility tree and clicking. Pass the bridge to the provider:

```tsx
import { createAgent, registerTools } from "@horizonloop/ui/agent";

const agent = createAgent({ allow: (step) => !step.confirm });
registerTools(agent, { allow: (step) => !step.confirm }); // the browser's agent, through WebMCP

<HorizonProvider agent={agent}><App /></HorizonProvider>;
```

Every `on…Change` callback gets `{ source: "user" | "agent", cancel() }` as its second argument. Marks control what an agent
may do: `data-agent-hidden`, `data-agent-confirm="…"` and `data-agent-secret`. The guide:
[docs/agent-bridge.md](https://horizonui.dev/docs/agent-bridge.md).

A component of your own can use the same hooks HorizonUI's components use: `@horizonloop/ui/behaviors` (`useRoving`,
`useListNav`, `useGlide`, `ownsEscape`, `revealIn`, `useAgentNode`). Then it handles keys the way the shipped ones do,
and it joins the bridge. The guide: [docs/build-a-component.md](https://horizonui.dev/docs/build-a-component.md).

## Icons

Icons come from Lucide (ISC, portions MIT) and are re-exported through the `Icons` namespace, so your code depends on HorizonUI names. File-type icons are HorizonUI's own neutral monograms. Third-party licences and notices are listed in `THIRD_PARTY_NOTICES.md`.

## Scripts

| Script | What it does |
|---|---|
| `npm run build` | Builds tokens, fonts, CSS, JS and types, then runs the class check |
| `npm test` | Runs the test suite (Vitest, jsdom) |
| `npm run dev` | Starts the playground with hot reload on port 5188 |
| `npm run playground:build` | Builds the playground for screenshots |
| `npm run site:dev` | Starts the website (home page, docs and kitchen sink) with hot reload on port 5190 |
| `npm run site:build` | Builds the library, then the website (docs data and `llms.txt` included) into `site/dist/` |
| `npm run docs:runtimes` | Rescans `../horizon-gpui` and `../horizon-native` and rewrites `site/src/docs/runtimes.json` |
| `npm run screenshots [ids]` | Captures every section (or the given ids) in light and dark into `screenshots/` |
| `npm run check` | Renders every export and fails if a class has no matching CSS |
| `npm run typecheck` | Type-checks the library, tests, playground and website |

## Licence

Apache License 2.0, copyright 2026 HorizonLoop SRL. See `LICENSE` and `NOTICE`. If you redistribute HorizonUI or a work derived from it, include the `NOTICE` file so HorizonLoop SRL is credited as the author (Apache-2.0 section 4(d)). Third-party software and fonts are listed in `THIRD_PARTY_NOTICES.md`.
