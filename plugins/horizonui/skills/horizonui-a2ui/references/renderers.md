# HorizonUI renderers

Every renderer draws the same surface the same way: data binding, functions, checks and actions follow A2UI 1.0. All
of them hold two catalogs, the HorizonUI catalog and the A2UI basic catalog, draw all 67 components, and are checked
against the same fixtures. Compose and SwiftUI at 0.4.1, GPUI at 0.4.2, zgx at 0.4.3, web at 0.4.2.

| Platform | Package | Engine |
|---|---|---|
| Web (React 19) | `@horizonloop/a2ui` (npm) | `@a2ui/react`, `@a2ui/web_core` |
| iOS, macOS (SwiftUI) | product `HorizonA2UI` of `https://github.com/horizon-loop/horizon-native`, from 0.4.1 | A2UI SwiftUI renderer |
| Android, desktop JVM, iOS (Compose Multiplatform) | `com.horizonloop:horizon-compose-a2ui:0.4.1` (Maven Central) | its own A2UI 1.0 engine, common Kotlin |
| macOS (Rust, GPUI) | crate `horizon-a2ui` of `https://github.com/horizon-loop/horizon-gpui`, tag `v0.4.2` | its own A2UI 1.0 processor |
| macOS, Linux (Luau, zgx) | `horizon.a2ui`, built into horizon-zgx v0.4.3 | a Luau port of the GPUI processor |

## Web

```sh
npm i @horizonloop/a2ui @horizonloop/ui
```

```tsx
import "@horizonloop/ui/styles.css";
import { HorizonA2UISurface, createHorizonProcessor, useA2uiSurfaces } from "@horizonloop/a2ui";

// One per conversation: it holds the surfaces the agent creates. User actions come back for the agent.
const processor = createHorizonProcessor((action) => sendToAgent(action));
agent.onMessages((messages) => processor.processMessages(messages));

export function AgentAnswer() {
  const surfaces = useA2uiSurfaces(processor);
  return surfaces.map((s) => <HorizonA2UISurface key={s.id} surface={s} theme="dark" density="compact" />);
}
```

- `@horizonloop/a2ui/catalog.json` is the catalog file; `horizonCatalog` is the same catalog as an `@a2ui/web_core` `Catalog`, `horizonBasicCatalog` the basic one.
- `createHorizonProcessor(onAction, { validationConfig: STRICT_VALIDATION })` (from `@a2ui/web_core`) rejects unknown components and broken trees instead of skipping them.
- OpenUI: `horizonOpenUILibrary` from `@horizonloop/a2ui/openui` draws the same components from OpenUI Lang.

## SwiftUI (iOS and macOS)

```swift
// Package.swift
.package(url: "https://github.com/horizon-loop/horizon-native", from: "0.4.1"),
.product(name: "HorizonA2UI", package: "horizon-native")
```

```swift
import HorizonA2UI

let catalogs = HorizonA2UI.catalogs()             // HorizonUI first, then the basic catalog
let processor = MessageProcessor(catalogs: catalogs)
// For each surface:
Surface(viewModel: surface, catalogs: catalogs)
    .hzAutomaticTheme()                           // .hzDesktopAutomaticTheme() on macOS
```

Draws with HorizonMobile on iOS and HorizonDesktop on macOS. The A2UI Swift package needs Swift 6.1 (Xcode 16.3+);
its build-tool plugin asks for consent once in Xcode, and command-line `xcodebuild` needs `-skipPackagePluginValidation`.

## Compose (Android, desktop and iOS)

```kotlin
dependencies {
    implementation("com.horizonloop:horizon-compose-a2ui:0.4.1")   // KMP with iOS: in commonMain.dependencies
}
```

```kotlin
val session = remember { A2uiSession(onSend = { agent.send(it.text) }) }   // actions, agent calls, errors (1.0 JSON)
LaunchedEffect(agent) { agent.messages.collect { session.process(it) } }   // A2UI 1.0 messages in (JSON, JSONL)

HzTheme { Column { session.surfaceIds.forEach { HorizonA2uiSurface(session, it) } } }
```

Kotlin Multiplatform: Android (minSdk 26), desktop JVM, iosArm64 and iosSimulatorArm64. Draws with Horizon Mobile on
Android and iOS and Horizon Desktop on desktop, on its own A2UI 1.0 engine.

## Rust (GPUI)

```toml
[dependencies]
horizon-a2ui = { git = "https://github.com/horizon-loop/horizon-gpui", tag = "v0.4.2" }
```

```rust
struct Agent;
impl A2uiHost for Agent {
    fn send(&self, message: RendererMessage, _cx: &mut App) { transport.send(message.to_json()) }
}
let session = cx.new(|_| A2uiSession::new(MessageProcessor::default(), Rc::new(Agent)));
session.update(cx, |session, cx| session.process_str(jsonl, cx));
let view = cx.new(|cx| A2uiSurface::new(session.clone(), "main", cx));
```

## Luau (zgx)

`horizon.a2ui` ships inside the vendored `horizon/` folder of horizon-zgx v0.4.3 (see runtimes in the `horizonui` skill).

```lua
local horizon = require("@horizon")
local a2ui = horizon.a2ui

local session = a2ui.session {
	id = "chat",                                        -- optional: keeps the user's edits across zgx reloads
	on_send = function(message, text) send(text) end,   -- actions, agent calls, errors as exact JSON
}
session:process(text)                                  -- JSON, an array or JSON Lines; returns the errors
return a2ui.HzA2uiSurface { session = session, surface = "main", w_full = true }
```

`validation = "strict"` rejects instead of rendering progressively. The library makes no network or host calls: the
app owns the transport. Video and AudioPlayer draw an Open link; remote images draw a stand-in.

## Agent side: @horizonloop/a2ui-agent

`@horizonloop/a2ui-agent` (`npm i @horizonloop/a2ui-agent`) gives an agent what it needs to send valid HorizonUI surfaces, generated from
the catalog: `systemPrompt()`, `messageSchema()` (JSON Schema of A2UI 1.0 messages for structured outputs and tool
inputs), `validate(messages, { strict })` with the renderers' validation, and a CLI:
`npx @horizonloop/a2ui-agent validate surface.jsonl`. Until it ships, use `@a2ui/agent` as in SKILL.md.

## Inside an MCP App

MCP hosts that support MCP Apps draw a tool's `ui://` HTML resource in a sandboxed iframe. Bundle the web renderer
into one self-contained HTML file (`text/html;profile=mcp-app`), have the tools return the A2UI messages as an embedded
resource with `mimeType: "application/a2ui+json"`, and feed each tool result to the processor:

```ts
import { App } from "@modelcontextprotocol/ext-apps";

const app = new App({ name: "horizonui", version: "1.0.0" }, { availableDisplayModes: ["inline"] }, { autoResize: true });
const processor = createHorizonProcessor(async (action) => apply(await app.callServerTool({ name: "horizonui_action", arguments: { action } })));
app.ontoolresult = apply; // processor.processMessages(JSON.parse(block.resource.text)) for each a2ui+json block
await app.connect();
```

Give the action tool `_meta.ui.visibility: ["app"]` so only the app calls it. `examples/a2ui-mcp-app` in the
horizon-ui repository is a complete server, app and test harness.
