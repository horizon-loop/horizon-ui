import type { Language } from "@horizonloop/ui";
import { GPUI_VERSION, NATIVE_VERSION, ZGX_VERSION } from "../shared/snippets";
import type { Platform } from "../shared/PlatformIcon";

/** The catalog's id and published address. */
export const CATALOG_URL = "https://horizonui.dev/a2ui/v1/catalog.json";
const REPO = "https://github.com/horizon-loop/horizon-ui";

/** One framework's renderer: the line that adds it and the code that draws an agent's surfaces. */
export interface RendererVariant {
  id: string;
  label: string;
  /** The renderer and what it builds on, shown beside the switch. */
  stack: string;
  platforms: Platform[];
  install: { file: string; language: Language; code: string };
  use: { file: string; language: Language; code: string };
}
/** One tab of renderers, as the home page's install tabs: Web, Mobile, Desktop. */
export interface RendererTab {
  id: "web" | "mobile" | "desktop";
  label: string;
  variants: RendererVariant[];
}

const SWIFT_A2UI = (ui: string) => `.package(url: "https://github.com/horizon-loop/horizon-native", from: "${NATIVE_VERSION}"),
// HorizonA2UI draws with ${ui}
.product(name: "HorizonA2UI", package: "horizon-native")`;
/** The Compose renderer's code, the same on Android, desktop and iOS (horizon-native's horizon-compose-a2ui README). */
const COMPOSE_USE = `val session = remember { A2uiSession(onSend = { agent.send(it.text) }) }   // actions back to the agent
LaunchedEffect(agent) { agent.messages.collect { session.process(it) } }   // A2UI 1.0 messages in

HzTheme {
    Column { session.surfaceIds.forEach { HorizonA2uiSurface(session, it) } }
}`;
const SWIFT_USE = (theme: string) => `import HorizonA2UI

let catalogs = HorizonA2UI.catalogs()
let processor = MessageProcessor(catalogs: catalogs)

// For each surface the agent creates:
Surface(viewModel: surface, catalogs: catalogs)
    .${theme}()`;

/** The renderers per tab. Native code follows each library's README (horizon-native, horizon-gpui, horizon-zgx's
 * docs/A2UI.md). Swift reads through the Kotlin tokenizer, as on the home page; TOML and Luau are plain. The Compose
 * renderer is Kotlin Multiplatform: one session API on Android, desktop and iOS. */
export const RENDERERS: RendererTab[] = [
  {
    id: "web", label: "Web",
    variants: [{
      id: "react", label: "React", stack: "@horizonloop/a2ui · @a2ui/react", platforms: ["web"],
      install: { file: "Terminal", language: "bash", code: "npm i @horizonloop/a2ui @horizonloop/ui" },
      use: {
        file: "AgentAnswer.tsx", language: "tsx",
        code: `import "@horizonloop/ui/styles.css";
import { HorizonA2UISurface, createHorizonProcessor, useA2uiSurfaces } from "@horizonloop/a2ui";

// One per conversation; the user's actions come back for the agent.
const processor = createHorizonProcessor((action) => sendToAgent(action));
agent.onMessages((messages) => processor.processMessages(messages));

export function AgentAnswer() {
  const surfaces = useA2uiSurfaces(processor);
  return surfaces.map((s) => <HorizonA2UISurface key={s.id} surface={s} theme="dark" />);
}`,
      },
    }],
  },
  {
    id: "mobile", label: "Mobile",
    variants: [
      {
        id: "compose", label: "Compose", stack: "horizon-compose-a2ui · Kotlin · Android", platforms: ["android"],
        install: { file: "build.gradle.kts", language: "kotlin", code: `implementation("com.horizonloop:horizon-compose-a2ui:${NATIVE_VERSION}")` },
        use: { file: "AgentAnswer.kt", language: "kotlin", code: COMPOSE_USE },
      },
      {
        id: "swiftui", label: "SwiftUI", stack: "HorizonA2UI · A2UI SwiftUI renderer · iOS", platforms: ["apple"],
        install: { file: "Package.swift", language: "kotlin", code: SWIFT_A2UI("HorizonMobile") },
        use: { file: "AgentAnswer.swift", language: "kotlin", code: SWIFT_USE("hzAutomaticTheme") },
      },
      {
        id: "kmp", label: "Multiplatform", stack: "horizon-compose-a2ui · Kotlin · Android + iOS", platforms: ["android", "apple"],
        install: { file: "build.gradle.kts", language: "kotlin", code: `kotlin {\n    sourceSets.commonMain.dependencies {\n        implementation("com.horizonloop:horizon-compose-a2ui:${NATIVE_VERSION}")\n    }\n}` },
        use: { file: "AgentAnswer.kt", language: "kotlin", code: COMPOSE_USE },
      },
    ],
  },
  {
    id: "desktop", label: "Desktop",
    variants: [
      {
        id: "compose", label: "Compose", stack: "horizon-compose-a2ui · Kotlin · macOS, Windows, Linux", platforms: ["apple", "windows", "linux"],
        install: { file: "build.gradle.kts", language: "kotlin", code: `implementation("com.horizonloop:horizon-compose-a2ui:${NATIVE_VERSION}")` },
        use: { file: "AgentAnswer.kt", language: "kotlin", code: COMPOSE_USE },
      },
      {
        id: "swiftui", label: "SwiftUI", stack: "HorizonA2UI · A2UI SwiftUI renderer · macOS", platforms: ["apple"],
        install: { file: "Package.swift", language: "kotlin", code: SWIFT_A2UI("HorizonDesktop") },
        use: { file: "AgentAnswer.swift", language: "kotlin", code: SWIFT_USE("hzDesktopAutomaticTheme") },
      },
      {
        id: "gpui", label: "GPUI", stack: "horizon-a2ui · Rust · macOS", platforms: ["apple"],
        install: {
          file: "Cargo.toml", language: "plain",
          code: `[dependencies]
horizon-a2ui = { git = "https://github.com/horizon-loop/horizon-gpui", tag = "v${GPUI_VERSION}" }`,
        },
        use: {
          file: "answer.rs", language: "rust",
          code: `let session = cx.new(|_| A2uiSession::new(MessageProcessor::default(), Rc::new(Agent)));
session.update(cx, |session, cx| session.process_str(jsonl, cx));
let view = cx.new(|cx| A2uiSurface::new(session.clone(), "main", cx));`,
        },
      },
      {
        id: "zgx", label: "zgx", stack: "horizon.a2ui · Luau · macOS, Linux", platforms: ["apple", "linux"],
        install: {
          file: "Terminal", language: "plain",
          code: `# the renderer ships in the library, as horizon.a2ui
git clone -b v${ZGX_VERSION} https://github.com/horizon-loop/horizon-zgx
cp -R horizon-zgx/horizon ui/horizon`,
        },
        use: {
          file: "answer.luau", language: "plain",
          code: `local a2ui = require("@horizon").a2ui

-- One per conversation; the user's actions go back to the agent.
local session = a2ui.session {
\ton_send = function(message, text) send_to_agent(text) end,
}
session:process(jsonl)   -- each message, batch or JSON Lines from the agent

return a2ui.HzA2uiSurface { session = session, surface = "main", w_full = true }`,
        },
      },
    ],
  },
];

/** What the renderers do with a surface beyond drawing it, the same on every platform. */
export const PROTOCOL: { title: string; body: string }[] = [
  { title: "Messages", body: "createSurface, updateComponents, updateDataModel and deleteSurface, as one JSON array or a stream." },
  { title: "Data binding", body: "Props take a literal or {\"@path\": …}; inputs write the user's value back to their path." },
  { title: "Functions and checks", body: "The basic functions (formatString, formatNumber, required, regex …) and @checks on inputs." },
  { title: "Actions", body: "An action's event.context reads the data model; the renderer sends it to the agent." },
  { title: "Item actions", body: "Actions on a list item (a tree node, a grid row, a diff hunk) carry the item in metadata.extensions.horizonui." },
  { title: "Two catalogs", body: "The HorizonUI catalog, and the A2UI basic catalog under its own id for agents that only know that one." },
];

/** The agent side: each card opens its live demo or section on /a2ui/agents/, the last one the benchmark. Paths are
 * relative to /a2ui/. */
export const AGENT_LINKS: { title: string; body: string; href: string }[] = [
  { title: "Example agent", body: "TypeScript, @a2ui/agent: the catalog, the Express prompt, a streamed answer checked message by message.", href: "agents/#example-agent" },
  { title: "MCP App", body: "An MCP server whose tools answer with HorizonUI surfaces, drawn by @horizonloop/a2ui inside an MCP App.", href: "agents/#mcp-app" },
  { title: "Agent skill", body: "Teaches a coding agent the catalog: which component for what, item metadata, the renderers.", href: "agents/#skill" },
  { title: "Benchmark", body: "19 models, 40 prompts each: which write valid HorizonUI surfaces on the first try, and at what cost.", href: "bench/" },
];
