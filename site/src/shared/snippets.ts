import type { Language } from "@horizonloop/ui";
import type { Platform } from "./PlatformIcon";

/** horizon-native's released version (its VERSION_NAME): the Maven Central artifact
 * com.horizonloop:horizon-compose and the Swift package tag. Bump it when horizon-native releases. */
export const NATIVE_VERSION = "0.4.0";

/** horizon-gpui's release tag: Rust apps depend on it by git (it isn't on crates.io). Bump it when horizon-gpui tags. */
export const GPUI_VERSION = "0.4.0";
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
/** One way to use HorizonUI on a platform: a framework with its install line, its steps and its A2UI renderer. */
export interface InstallVariant {
  id: string;
  /** The framework: "React", "Compose", "SwiftUI", "GPUI", "zgx". */
  label: string;
  /** Language and targets, shown beside the label. */
  stack: string;
  /** Where it runs, drawn as platform marks beside the label. */
  platforms: Platform[];
  /** The hero's install card: the line(s) that add the library. */
  quick: { language: Language; code: string };
  steps: InstallStep[];
  /** Prose rather than code (the Prompt tab): its lines wrap instead of scrolling. */
  wrap?: boolean;
  /** The package that renders agents' A2UI surfaces with HorizonUI here; absent where there is none yet. */
  a2ui?: string;
}
/** One install tab: Web, Mobile or Desktop, with every framework HorizonUI ships for it. */
export interface InstallGuide {
  id: "web" | "mobile" | "desktop" | "prompt";
  label: string;
  variants: InstallVariant[];
}

const SWIFT_PACKAGE = `.package(url: "https://github.com/horizon-loop/horizon-native", from: "${NATIVE_VERSION}")`;
/** horizon-zgx is vendored into the app's script folder, from its release tag. */
export const ZGX_VERSION = "0.4.0";
const ZGX_CLONE = `git clone -b v${ZGX_VERSION} https://github.com/horizon-loop/horizon-zgx`;

/** The Prompt tab: one prompt for a coding agent, pointing it at install.md (site/src/shared/agent-install.ts), the
 * pattern of "paste this into your agent" setups: the agent reads a published guide rather than its memory, detects the
 * project's framework, asks when it can't tell, installs, checks with one component and reports. */
export const AGENT_PROMPT =
  "Add HorizonUI to this project. First read https://horizonui.dev/install.md, the setup guide for coding agents, and use its versions, not ones you remember. Scan the project to find its platform and UI framework. If there is no project yet, or it could go more than one way, ask me which platform and framework to use before installing anything. Then follow the guide's steps for that framework, render one HorizonUI component to check it works, offer to add the HorizonUI MCP server and skills the guide lists, and tell me what you changed.";
/** The second prompt: make the project's agent answer with HorizonUI surfaces (A2UI), from the guide's A2UI section. */
export const A2UI_PROMPT =
  "Make the agent in this project answer with HorizonUI surfaces through A2UI. First read https://horizonui.dev/install.md, its A2UI section, and use its versions. Find where the agent calls its model and where its answers are shown. On the agent side, add @horizonloop/a2ui-agent: its system prompt, the JSON Schema the model's provider can enforce, and validate() on every answer with one repair turn when it fails. On the client, draw the messages with the HorizonUI A2UI renderer for its platform. If it is unclear which agent or client to change, ask me first. Then send one test prompt, show me the surface, and tell me what you changed.";
export const PROMPT_GUIDE: InstallGuide = {
  id: "prompt", label: "Prompt",
  variants: [
    {
      id: "agent", label: "Build UI", stack: "Any coding agent", platforms: ["agent"], wrap: true,
      quick: { language: "plain", code: AGENT_PROMPT },
      steps: [
        { title: "Paste this into your coding agent, in your project", file: "Your coding agent", language: "plain", code: AGENT_PROMPT },
        { title: "The guide it reads: every platform's steps, and where the docs are", file: "install.md", language: "plain", code: "https://horizonui.dev/install.md" },
      ],
    },
    {
      id: "a2ui-agent", label: "Answer with UI", stack: "Your agent, any model", platforms: ["agent"], wrap: true, a2ui: "@horizonloop/a2ui-agent",
      quick: { language: "plain", code: A2UI_PROMPT },
      steps: [
        { title: "Paste this into your coding agent, in your agent's project", file: "Your coding agent", language: "plain", code: A2UI_PROMPT },
        { title: "The guide it reads: the kit, the schema per provider, the renderers", file: "install.md", language: "plain", code: "https://horizonui.dev/install.md" },
      ],
    },
  ],
};

/** The home page's install tabs: three steps per framework, from the package to a first component. The native code is
 * the samples' (horizon-native/samples, horizon-zgx's README) with the names checked against the libraries. Swift reads
 * through the Kotlin tokenizer, as in SNIPPETS; Luau has no tokenizer and shows plain. */
export const INSTALL_GUIDES: InstallGuide[] = [
  {
    id: "web", label: "Web",
    variants: [{
      id: "react", label: "React", stack: "React 19 · Tailwind 4", platforms: ["web"], a2ui: "@horizonloop/a2ui",
      quick: { language: "bash", code: "npm i @horizonloop/ui" },
      steps: [
        { title: "Install the package", file: "Terminal", language: "bash", code: "npm i @horizonloop/ui" },
        { title: "Import the styles once", file: "main.tsx", language: "tsx", code: `import "@horizonloop/ui/styles.css";` },
        {
          title: "Wrap the app and use the components", file: "App.tsx", language: "tsx",
          code: `import { Button, HorizonProvider } from "@horizonloop/ui";\n\n<HorizonProvider theme="dark">\n  <Button variant="primary">Start a session</Button>\n</HorizonProvider>`,
        },
      ],
    }],
  },
  {
    id: "mobile", label: "Mobile",
    variants: [
      {
        id: "android", label: "Compose", stack: "Kotlin · Android", platforms: ["android"], a2ui: "horizon-compose-a2ui",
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
        id: "ios", label: "SwiftUI", stack: "Swift · iOS", platforms: ["apple"], a2ui: "HorizonA2UI",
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
      },
      {
        id: "kmp", label: "Multiplatform", stack: "Kotlin · Android + iOS", platforms: ["android", "apple"], a2ui: "horizon-compose-a2ui",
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
    ],
  },
  {
    id: "desktop", label: "Desktop",
    variants: [
      {
        id: "compose", label: "Compose", stack: "Kotlin · macOS, Windows, Linux", platforms: ["apple", "windows", "linux"], a2ui: "horizon-compose-a2ui",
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
        id: "macos", label: "SwiftUI", stack: "Swift · macOS", platforms: ["apple"], a2ui: "HorizonA2UI",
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
        id: "gpui", label: "GPUI", stack: "Rust 1.98 · macOS", platforms: ["apple"], a2ui: "horizon-a2ui",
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
      {
        id: "zgx", label: "zgx", stack: "Luau · macOS, Linux", platforms: ["apple", "linux"], a2ui: "horizon.a2ui",
        quick: { language: "bash", code: `${ZGX_CLONE}\ncp -R horizon-zgx/horizon ui/horizon` },
        steps: [
          {
            title: "Vendor the library into the app's scripts", file: "Terminal", language: "plain",
            code: `${ZGX_CLONE}\ncp -R horizon-zgx/horizon ui/horizon`,
          },
          {
            title: "Alias it in the app's .luaurc", file: "ui/.luaurc", language: "json",
            code: `{\n  "aliases": {\n    "horizon": "./horizon"\n  }\n}`,
          },
          {
            title: "Set up the theme, use the components", file: "app.luau", language: "plain",
            code: `local horizon = require("@horizon")\nhorizon.HzTheme.setup()\n\nlocal notify = ui.state("notify", true)\n\nreturn horizon.HzCard {\n\ttitle = "Notifications",\n\thorizon.HzSwitch { is_on = notify, title = "Email me when a build fails" },\n\tactions = { horizon.HzButton { title = "Save", variant = "primary" } },\n}`,
          },
        ],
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
