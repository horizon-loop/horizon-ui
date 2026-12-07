---
name: horizonui
description: Building or changing UI with HorizonUI, the agentic-first design system for IDEs, agents and devtools. Use when a project uses @horizonloop/ui (React) or its native siblings (horizon-compose on Android, desktop and iOS; HorizonMobile and HorizonDesktop in SwiftUI; horizon-gpui in Rust; horizon-zgx in Luau), when choosing which HorizonUI component fits a job, when theming (light, dark, tokens, the hz Tailwind utilities), setting density, or building agent consoles, chats, tool runs, approvals and diffs. For agents that answer with UI through A2UI, use the horizonui-a2ui skill.
---

# HorizonUI

HorizonUI is one agentic-first design system on five frameworks: React 19 with Tailwind 4, Compose (Android, desktop, iOS), SwiftUI
(iOS, macOS), Rust GPUI and Luau zgx. It ships 131 React components, a light and a dark theme, two densities and a
full set of agent components. Version 0.4.0 everywhere.

## Pick the task

| You are | Read |
|---|---|
| Adding HorizonUI to a project | [references/runtimes.md](references/runtimes.md), or fetch https://horizonui.dev/install.md |
| Choosing a component for a job | [references/components.md](references/components.md), then the component's page |
| Styling your own markup, theming, density, motion | [references/materials.md](references/materials.md) |
| Building an agent console, chat or review screen | The AI family in [references/components.md](references/components.md) |
| Porting a screen between runtimes | [references/runtimes.md](references/runtimes.md), name mapping |
| Letting an agent operate a page (agent bridge, permissions, WebMCP) | [references/agent-bridge.md](references/agent-bridge.md) |
| Building a component no HorizonUI component covers (keyboard hooks, hz tokens, agent bridge) | [references/build-a-component.md](references/build-a-component.md) |
| Letting an agent answer with HorizonUI surfaces | The `horizonui-a2ui` skill |

## Hard rules

1. Wrap the app in `HorizonProvider` (React), `HzTheme` (Compose), `.hzAutomaticTheme()` / `.hzDesktopAutomaticTheme()` (SwiftUI), `horizon::init` (GPUI) or `horizon.HzTheme.setup()` (zgx). Components need it for tokens, density and reduced motion.
2. Import `@horizonloop/ui/styles.css` once, at the app's entry. Its Tailwind preflight reset applies inside `HorizonProvider` only. Next.js App Router: server layouts and pages import the components directly; the package marks them `"use client"`.
3. Use a HorizonUI component before hand-rolling one. 131 exist; search them first.
4. Demo content: a component shows its built-in demo only when rendered with no props at all. Pass any data or content prop and the rest renders empty or neutral ("—", 0, an empty list), never invented data. So pass every piece of real data the component shows; a half-filled component looks blank, not demo-filled.
5. The AI gradient (`ai-1` to `ai-3`, violet to amber) marks AI at work. Live activity uses the gradient or its shimmer and stops when the activity stops. AI-originated things that are not live use the component's `ai` variant or tone. Gradient text uses `ai-text-1` to `ai-text-3`. Data visualisation, settings controls and decoration never use it.
6. Style your own markup with the `hz` Tailwind utilities (`bg-hz-surface`, `text-hz-fg-muted`, `rounded-hz-card`, `shadow-hz-2`, `text-hz-sm`). Tailwind's default palette is not in the build: `bg-blue-500` does nothing. Never hard-code colours.
7. Check every screen in light and dark. Tokens switch with `theme`; a hard-coded colour breaks one of them.
8. Props are data. The AI components fetch nothing and call no model: your app owns the network and the agent loop, the components render the state you pass (`streaming`, `status`, messages).

## Docs for agents

- https://horizonui.dev/llms.txt: the index, one line per component.
- https://horizonui.dev/docs/components/<slug>.md: one component: props with types and defaults, keyboard, examples, runtimes. The slug is the kebab-case name (`permission-prompt`).
- https://horizonui.dev/docs/components.json: every component and prop as JSON.
- https://horizonui.dev/install.md: setup per framework, with current versions. Prefer it to remembered versions.

Read the component's page before using props you have not seen in this project.

## MCP server

The HorizonUI MCP server serves the same docs, two ways:

- Hosted: `https://mcp.horizonui.dev/mcp` (Streamable HTTP, nothing to install, the latest release). 20 tool calls a minute; an optional GitHub sign-in, which the client offers when the limit is reached, raises it to 240.
- Local: `npx -y @horizonloop/mcp`, offline and matched to its version; the only one with `render`. If npx reports "No versions available", see the `min-release-age` warning in [references/runtimes.md](references/runtimes.md).

Its tools:

- `search_components(query)`: components for a job.
- `get_component(name, runtime?)`: one component's page, for a runtime.
- `get_install(framework)`: the install steps.
- `get_tokens(category?)`: token names and values.
- `validate_a2ui(messages, strict?)`: check A2UI messages against the HorizonUI catalog.
- `render(component | surface, theme)`: a PNG, to check the result by eye (local server only).
