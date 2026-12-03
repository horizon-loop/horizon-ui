# Runtimes

One look on five frameworks, all at 0.4.0. Install lines come from https://horizonui.dev/install.md; fetch it when in
doubt, it carries the current versions. Each has an A2UI renderer (see the `horizonui-a2ui` skill).

| Framework | Platforms | Library | Root |
|---|---|---|---|
| React 19 · Tailwind 4 | Web | `@horizonloop/ui` (npm) | `HorizonProvider` |
| Compose | Android, desktop JVM, iOS (Multiplatform) | `com.horizonloop:horizon-compose:0.4.0` (Maven Central) | `HzTheme` |
| SwiftUI | iOS 17+ (`HorizonMobile`), macOS 14+ (`HorizonDesktop`) | Swift package `https://github.com/horizon-loop/horizon-native`, from 0.4.0 | `.hzAutomaticTheme()`, `.hzDesktopAutomaticTheme()` |
| Rust · GPUI | macOS | `horizon` from `https://github.com/horizon-loop/horizon-gpui`, tag `v0.4.0` (not on crates.io) | `horizon::init` |
| Luau · zgx | macOS, Linux | `horizon-zgx` v0.4.0, vendored as `horizon/` | `horizon.HzTheme.setup()` |

## Names across runtimes

| React | Compose, SwiftUI | GPUI | zgx |
|---|---|---|---|
| `<Button variant="primary">` | `HzButton(...)` | `Button::new(id, label).variant(ButtonVariant::Primary)` | `horizon.HzButton { variant = "primary" }` |
| `<Card title=…>` | `HzCard` | `Card::new(id).title(…)` | `horizon.HzCard { title = … }` |
| `tone="ai"` | `HzTone.Ai` (Compose), `.ai` (SwiftUI) | `KeyTone::Ai` and per-component tone enums | `tone = "ai"` |

- Compose and SwiftUI prefix every component with `Hz`. Phone and desktop are separate kits: `com.horizonloop.mobile` / `HorizonMobile` follow mobile patterns (`HzLargeTitle`, round `HzIconButton`s); `com.horizonloop.desktop` / `HorizonDesktop` carry the desktop shell (`HzWindow`, `HzTitleBar`).
- GPUI keeps the React names as builder structs from `horizon::prelude::*`, each with an element id first.
- zgx prefixes with `Hz` and takes a props table.
- Not every component exists everywhere. Each component page's Runtimes section (and `get_component(name, runtime)` on the MCP server) names the counterpart, or the closest building block when there is none.

## React

```sh
npm i @horizonloop/ui
```

```tsx
import "@horizonloop/ui/styles.css"; // once, at the entry
import { Button, HorizonProvider } from "@horizonloop/ui";

<HorizonProvider theme="dark">
  <Button variant="primary">Start a session</Button>
</HorizonProvider>
```

React and React DOM 19 are peer dependencies.

## Compose (Android, desktop, iOS)

```kotlin
dependencies {
    implementation("com.horizonloop:horizon-compose:0.4.0")
    implementation(compose.desktop.currentOs) // desktop only
}
// Kotlin Multiplatform: the same coordinate in sourceSets.commonMain.dependencies, with iosArm64() and iosSimulatorArm64()
```

```kotlin
setContent { HzTheme { AgentsScreen() } }                         // Android
fun main() = application {                                       // desktop
    HzWindow(onCloseRequest = ::exitApplication, title = "Apollo") {
        HzTheme(dark = isSystemInDarkTheme()) { App() }
    }
}
fun MainViewController(): UIViewController = ComposeUIViewController { HzTheme { AgentsScreen() } } // iosMain
```

## SwiftUI (iOS, macOS)

```swift
dependencies: [.package(url: "https://github.com/horizon-loop/horizon-native", from: "0.4.0")],
targets: [.target(name: "App", dependencies: [.product(name: "HorizonDesktop", package: "horizon-native")])] // HorizonMobile on iOS
```

```swift
import HorizonMobile
WindowGroup { AgentsView().hzAutomaticTheme() }
// macOS: import HorizonDesktop; ContentView().hzDesktopAutomaticTheme().hzWindowChrome() with .windowStyle(.hiddenTitleBar)
HzButton("Start a session") { start() }
```

## Rust (GPUI)

```toml
[dependencies]
# The only dependency: horizon re-exports its GPUI as horizon::gpui
horizon = { git = "https://github.com/horizon-loop/horizon-gpui", tag = "v0.4.0" }
```

```rust
horizon::gpui_platform::application()
    .with_assets(horizon::Assets)
    .run(|cx: &mut App| {
        horizon::init(ThemeOptions::new(ThemeName::Dark), cx);
        cx.open_window(WindowOptions::default(), |window, cx| {
            let hello = cx.new(|cx| Hello::new(window, cx));
            horizon::infra::window_root(hello.into(), window, cx)
        }).expect("open window");
    });
```

Needs Rust 1.98.

## Luau (zgx)

```sh
git clone -b v0.4.0 https://github.com/horizon-loop/horizon-zgx
cp -R horizon-zgx/horizon ui/horizon
```

Alias it in `ui/.luaurc`: `{ "aliases": { "horizon": "./horizon" } }`.

```lua
local horizon = require("@horizon")
horizon.HzTheme.setup()

return horizon.HzCard {
	title = "Notifications",
	horizon.HzSwitch { is_on = ui.state("notify", true), title = "Email me when a build fails" },
	actions = { horizon.HzButton { title = "Save", variant = "primary" } },
}
```
