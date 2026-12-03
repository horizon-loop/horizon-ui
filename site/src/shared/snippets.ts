import type { Language } from "@horizonloop/ui";

/** horizon-native's released version (its VERSION_NAME): the Maven Central artifact
 * com.horizonloop:horizon-compose and the Swift package tag. Bump it when horizon-native releases. */
export const NATIVE_VERSION = "0.3.0";

/** horizon-gpui's release tag: Rust apps depend on it by git (it isn't on crates.io). Bump it when horizon-gpui tags. */
export const GPUI_VERSION = "0.3.0";
const GPUI_DEPENDENCY = `horizon = { git = "https://github.com/horizon-loop/horizon-gpui", tag = "v${GPUI_VERSION}" }`;

/** The native install lines, shown in the docs' Installation section. */
export const NATIVE_INSTALL = {
  kotlin: `dependencies {\n    // Android (the AAR) or Compose Desktop (the JVM jar): Gradle picks the variant\n    implementation("com.horizonloop:horizon-compose:${NATIVE_VERSION}")\n}`,
  swift: `dependencies: [\n    .package(url: "https://github.com/horizon-loop/horizon-native", from: "${NATIVE_VERSION}"),\n],\ntargets: [\n    // HorizonMobile for iOS, HorizonDesktop for macOS\n    .target(name: "App", dependencies: [.product(name: "HorizonDesktop", package: "horizon-native")]),\n]`,
  cargo: `[dependencies]\n# The only dependency: horizon re-exports its GPUI as horizon::gpui\n${GPUI_DEPENDENCY}`,
};

/** One step of an install guide: what to do, the file it goes in, and the code. */
export interface InstallStep {
  title: string;
  file: string;
  language: Language;
  code: string;
}
export interface InstallGuide {
  id: "web" | "android" | "desktop" | "ios" | "macos" | "rust";
  label: string;
  /** The runtime under the tab: shown beside the steps. */
  stack: string;
  /** The hero's install card: the line(s) that add the library. */
  quick: { language: Language; code: string };
  steps: InstallStep[];
  /** The package that renders agents' A2UI surfaces with HorizonUI on this platform; absent where there is none yet. */
  a2ui?: string;
  /** A second way to use the platform (iOS: Compose Multiplatform next to SwiftUI): `label` names this guide's own
   * way, and the tab shows a switch between the two. */
  alt?: { label: string; altLabel: string; stack: string; quick: { language: Language; code: string }; steps: InstallStep[]; a2ui?: string };
}

const SWIFT_PACKAGE = `.package(url: "https://github.com/horizon-loop/horizon-native", from: "${NATIVE_VERSION}")`;

/** The home page's install tabs: three steps per platform, from the package to a first component. The native code is
 * the samples' (horizon-native/samples) with the names checked against the libraries. Swift reads through the Kotlin
 * tokenizer, as in SNIPPETS. */
export const INSTALL_GUIDES: InstallGuide[] = [
  {
    id: "web", label: "Web", stack: "React 19 · Tailwind 4", a2ui: "@horizonloop/a2ui",
    quick: { language: "bash", code: "npm i @horizonloop/ui" },
    steps: [
      { title: "Install the package", file: "Terminal", language: "bash", code: "npm i @horizonloop/ui" },
      { title: "Import the styles once", file: "main.tsx", language: "tsx", code: `import "@horizonloop/ui/styles.css";` },
      {
        title: "Wrap the app and use the components", file: "App.tsx", language: "tsx",
        code: `import { Button, HorizonProvider } from "@horizonloop/ui";\n\n<HorizonProvider theme="dark">\n  <Button variant="primary">Start a session</Button>\n</HorizonProvider>`,
      },
    ],
  },
  {
    id: "android", label: "Android", stack: "Kotlin · Jetpack Compose", a2ui: "horizon-compose-a2ui",
    quick: { language: "kotlin", code: `implementation("com.horizonloop:horizon-compose:${NATIVE_VERSION}")` },
    steps: [
      {
        title: "Add the dependency (Maven Central)", file: "build.gradle.kts", language: "kotlin",
        code: `dependencies {\n    implementation("com.horizonloop:horizon-compose:${NATIVE_VERSION}")\n}`,
      },
      {
        title: "Wrap the content in HzTheme", file: "MainActivity.kt", language: "kotlin",
        code: `setContent {\n    HzTheme {\n        AgentsScreen()\n    }\n}`,
      },
      {
        title: "Use the components", file: "AgentsScreen.kt", language: "kotlin",
        code: `HzLargeTitle("Agents", subtitle = "3 running, 1 waiting for you")\nHzTag("Running", tone = HzTone.Ok, dot = true)\nHzButton("Start a session", onClick = { start() })`,
      },
    ],
  },
  {
    id: "desktop", label: "Desktop", stack: "Compose Desktop · macOS, Windows, Linux",
    quick: { language: "kotlin", code: `implementation("com.horizonloop:horizon-compose:${NATIVE_VERSION}")\nimplementation(compose.desktop.currentOs)` },
    steps: [
      {
        title: "Add the dependency (Maven Central)", file: "build.gradle.kts", language: "kotlin",
        code: `dependencies {\n    implementation("com.horizonloop:horizon-compose:${NATIVE_VERSION}")\n    implementation(compose.desktop.currentOs)\n}`,
      },
      {
        title: "Open an HzWindow, wrap it in HzTheme", file: "Main.kt", language: "kotlin",
        code: `fun main() = application {\n    HzWindow(onCloseRequest = ::exitApplication, title = "Apollo") {\n        HzTheme(dark = isSystemInDarkTheme()) {\n            App()\n        }\n    }\n}`,
      },
      {
        title: "Use the components", file: "App.kt", language: "kotlin",
        code: `HzTitleBar(project = "billing-service", branch = "main")\nHzButton("Start", onClick = { start() }, variant = HzButtonVariant.Primary)\nHzBadge("Beta", tone = HzTone.Ai)`,
      },
    ],
  },
  {
    id: "ios", label: "iOS", stack: "Swift · SwiftUI", a2ui: "HorizonA2UI",
    quick: { language: "kotlin", code: `${SWIFT_PACKAGE}\n// product: HorizonMobile` },
    steps: [
      {
        title: "Add the package, product HorizonMobile", file: "Package.swift", language: "kotlin",
        code: `dependencies: [\n    ${SWIFT_PACKAGE},\n],\n// Xcode: File › Add Package Dependencies…, the same URL`,
      },
      {
        title: "Follow the system theme", file: "AgentsApp.swift", language: "kotlin",
        code: `import HorizonMobile\n\n@main\nstruct AgentsApp: App {\n    var body: some Scene {\n        WindowGroup { AgentsView().hzAutomaticTheme() }\n    }\n}`,
      },
      {
        title: "Use the components", file: "AgentsView.swift", language: "kotlin",
        code: `HzButton("Start a session") { start() }\nHzButton("Browse runs", variant: .secondary) { browse() }`,
      },
    ],
    alt: {
      label: "SwiftUI", altLabel: "Compose", stack: "Kotlin · Compose Multiplatform",
      quick: { language: "kotlin", code: `// commonMain, Kotlin Multiplatform (Android + iOS)\nimplementation("com.horizonloop:horizon-compose:${NATIVE_VERSION}")` },
      steps: [
        {
          title: "Add the dependency to commonMain", file: "build.gradle.kts", language: "kotlin",
          code: `kotlin {\n    iosArm64()\n    iosSimulatorArm64()\n    sourceSets.commonMain.dependencies {\n        implementation("com.horizonloop:horizon-compose:${NATIVE_VERSION}")\n    }\n}`,
        },
        {
          title: "Host the shared UI in a view controller", file: "MainViewController.kt", language: "kotlin",
          code: `// iosMain; the Swift app shows it with UIViewControllerRepresentable\nfun MainViewController(): UIViewController = ComposeUIViewController {\n    HzTheme {\n        AgentsScreen()\n    }\n}`,
        },
        {
          title: "Use the components, shared with Android", file: "AgentsScreen.kt", language: "kotlin",
          code: `HzLargeTitle("Agents", subtitle = "3 running, 1 waiting for you")\nHzTag("Running", tone = HzTone.Ok, dot = true)\nHzButton("Start a session", onClick = { start() })`,
        },
      ],
    },
  },
  {
    id: "macos", label: "macOS", stack: "Swift · SwiftUI", a2ui: "HorizonA2UI",
    quick: { language: "kotlin", code: `${SWIFT_PACKAGE}\n// product: HorizonDesktop` },
    steps: [
      {
        title: "Add the package, product HorizonDesktop", file: "Package.swift", language: "kotlin",
        code: `dependencies: [\n    ${SWIFT_PACKAGE},\n],\n// Xcode: File › Add Package Dependencies…, the same URL`,
      },
      {
        title: "Theme the window, move the traffic lights in", file: "ApolloApp.swift", language: "kotlin",
        code: `import HorizonDesktop\n\n@main\nstruct ApolloApp: App {\n    var body: some Scene {\n        WindowGroup {\n            ContentView().hzDesktopAutomaticTheme().hzWindowChrome()\n        }\n        .windowStyle(.hiddenTitleBar)\n    }\n}`,
      },
      {
        title: "Use the components", file: "ContentView.swift", language: "kotlin",
        code: `HzTitleBar(project: "billing-service", branch: "main", lights: .native) {\n    EmptyView()\n}\nHzButton("Start", variant: .primary) { start() }\nHzBadge("Beta", tone: .ai)`,
      },
    ],
  },
  {
    id: "rust", label: "Rust", stack: "Rust 1.98 · GPUI · macOS", a2ui: "horizon-a2ui",
    quick: { language: "plain", code: GPUI_DEPENDENCY },
    steps: [
      {
        title: "Add the dependency (git tag)", file: "Cargo.toml", language: "plain",
        code: `[dependencies]\n${GPUI_DEPENDENCY}`,
      },
      {
        title: "Register the assets, init, open a window", file: "main.rs", language: "rust",
        code: `use horizon::gpui::{App, WindowOptions, prelude::*};\nuse horizon::prelude::*;\n\nfn main() {\n    horizon::gpui_platform::application()\n        .with_assets(horizon::Assets)\n        .run(|cx: &mut App| {\n            horizon::init(ThemeOptions::new(ThemeName::Dark), cx);\n            cx.open_window(WindowOptions::default(), |window, cx| {\n                let hello = cx.new(|cx| Hello::new(window, cx));\n                horizon::infra::window_root(hello.into(), window, cx)\n            })\n            .expect("open window");\n        });\n}`,
      },
      {
        title: "Use the components", file: "app.rs", language: "rust",
        code: `Card::new("project")\n    .title("New project")\n    .actions(Badge::new("Rust"))\n    .child(FormField::new().label("Name").child(self.name.clone()))\n    .footer(Button::new("create", "Create").variant(ButtonVariant::Primary))`,
      },
    ],
  },
];

/** One component in each runtime: the React code and its GPUI, Compose and SwiftUI counterparts, checked against those
 * libraries' APIs. The home page's runtime tabs and the docs page's Usage tabs show the same snippets; add a component
 * here only with snippets verified in ../horizon-gpui and ../horizon-native. */
export interface RuntimeSnippet {
  id: "react" | "gpui" | "compose" | "swift";
  label: string;
  /** Short tab label on the docs page. */
  tab: string;
  file: string;
  language: Language;
  code: string;
}
export interface ComponentSnippets {
  runtimes: RuntimeSnippet[];
  /** Where Horizon Mobile has no counterpart: the building block its snippets use instead. */
  mobileClosest?: string;
}

/* Swift has no tokenizer of its own; its call-and-closure syntax reads correctly through the Kotlin one. */
export const SNIPPETS: Record<string, ComponentSnippets> = {
  Toolbar: {
    mobileClosest: "HzIconButton row",
    runtimes: [
      {
        id: "react", label: "React", tab: "tsx", file: "Tools.tsx", language: "tsx",
        code: `import { Icons, Key, Toolbar, ToolbarSeparator } from "@horizonloop/ui";

<Toolbar aria-label="Canvas tools">
  <Key icon={<Icons.Pointer />} label="Select" />
  <Key icon={<Icons.StickyNote />} label="Note" defaultPressed live />
  <ToolbarSeparator />
  <Key icon={<Icons.Sparkles />} label="Ask Apollo" tone="ai" />
</Toolbar>`,
      },
      {
        id: "gpui", label: "GPUI · Rust", tab: "rs", file: "tools.rs", language: "rust",
        code: `use horizon::prelude::*;

Toolbar::new("canvas")
    .aria_label("Canvas tools")
    .child(Key::new("select", IconName::Pointer).label("Select"))
    .child(Key::new("note", IconName::StickyNote).default_pressed(true))
    .child(ToolbarSeparator::new())
    .child(Key::new("ask", IconName::Sparkles).tone(KeyTone::Ai))`,
      },
      {
        id: "compose", label: "Compose", tab: "kt", file: "Tools.kt", language: "kotlin",
        code: `// Mobile has no Toolbar: round HzIconButtons, the on one raised.
Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
    HzIconButton(HzIcons.Search, "Search", { tool = 0 }, on = tool == 0)
    HzIconButton(HzIcons.Terminal, "Terminal", { tool = 1 }, on = tool == 1)
    HzIconButton(HzIcons.Sparkle, "Ask Apollo", { tool = 2 }, on = tool == 2)
}`,
      },
      {
        id: "swift", label: "SwiftUI", tab: "swift", file: "Tools.swift", language: "kotlin",
        code: `// Mobile has no Toolbar: HzIconButton(isOn:) in an HStack.
HStack(spacing: 4) {
    HzIconButton(.search, label: "Search", isOn: tool == 0) { tool = 0 }
    HzIconButton(.terminal, label: "Terminal", isOn: tool == 1) { tool = 1 }
    HzIconButton(.spark, label: "Ask Apollo", isOn: tool == 2) { tool = 2 }
}`,
      },
    ],
  },
};
