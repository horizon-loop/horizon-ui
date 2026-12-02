# HorizonUI renderers

Each renderer is the platform's official A2UI renderer with HorizonUI drawing the components: data binding, functions,
checks and actions are the renderer's, so a surface behaves the same everywhere. All of them hold two catalogs, the
HorizonUI catalog and the A2UI basic catalog, and are checked against the same fixtures.

| Platform | Package | Builds on |
|---|---|---|
| Web (React 19) | `@horizonloop/a2ui` (npm) | `@a2ui/react`, `@a2ui/web_core` |
| iOS, macOS (SwiftUI) | product `HorizonA2UI` of `https://github.com/horizon-loop/horizon-native` | A2UI SwiftUI renderer |
| Android (Compose) | `com.horizonloop:horizon-compose-a2ui` (Maven Central) | `androidx.a2ui.compose:compose-ui` |
| Desktop (Rust, GPUI) | crate `horizon-a2ui` of `https://github.com/horizon-loop/horizon-gpui` | its own A2UI 1.0 processor |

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
.package(url: "https://github.com/horizon-loop/horizon-native", from: "0.2.2"),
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

## Compose (Android)

```kotlin
dependencies {
    implementation("com.horizonloop:horizon-compose-a2ui:0.2.2")
}
```

```kotlin
val processor = remember { HorizonA2ui.messageProcessor(context) }
LaunchedEffect(processor) { processor.collectMessages() }
LaunchedEffect(processor) { processor.outboundEvents.collect { agent.send(A2uiV10.toAgent(it)) } } // actions, errors
LaunchedEffect(agent) { agent.messages.collect { json -> A2uiV10.process(processor, json) } }     // A2UI 1.0 in

val surfaces by processor.activeSurfaces.collectAsState()
HzTheme { Column { surfaces.forEach { HorizonA2uiSurface(it) } } }
```

Android only (minSdk 26); the androidx renderer speaks A2UI v0.9.1 and `A2uiV10` translates 1.0 messages both ways.

## Rust (GPUI)

```toml
[dependencies]
horizon-a2ui = { git = "https://github.com/horizon-loop/horizon-gpui", branch = "main" }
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
