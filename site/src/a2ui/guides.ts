import type { Language } from "@horizonloop/ui";
import { NATIVE_VERSION } from "../shared/snippets";

/** The catalog's id and published address. */
export const CATALOG_URL = "https://horizonui.dev/a2ui/v1/catalog.json";
const REPO = "https://github.com/horizon-loop/horizon-ui";

/** One platform's renderer: the line that adds it and the code that draws an agent's surfaces. */
export interface RendererGuide {
  id: "web" | "swiftui" | "compose" | "rust";
  label: string;
  /** The renderer it builds on, shown beside the tabs. */
  stack: string;
  install: { file: string; language: Language; code: string };
  use: { file: string; language: Language; code: string };
}

/** The renderers per platform. Native code follows each library's README (horizon-native, horizon-gpui). Swift reads
 * through the Kotlin tokenizer, as on the home page; TOML is plain. */
export const RENDERERS: RendererGuide[] = [
  {
    id: "web", label: "Web", stack: "@horizonloop/a2ui · @a2ui/react",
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
  },
  {
    id: "swiftui", label: "SwiftUI", stack: "HorizonA2UI · A2UI SwiftUI renderer",
    install: {
      file: "Package.swift", language: "kotlin",
      code: `.package(url: "https://github.com/horizon-loop/horizon-native", from: "${NATIVE_VERSION}"),
// iOS draws with HorizonMobile, macOS with HorizonDesktop
.product(name: "HorizonA2UI", package: "horizon-native")`,
    },
    use: {
      file: "AgentAnswer.swift", language: "kotlin",
      code: `import HorizonA2UI

let catalogs = HorizonA2UI.catalogs()
let processor = MessageProcessor(catalogs: catalogs)

// For each surface the agent creates:
Surface(viewModel: surface, catalogs: catalogs)
    .hzAutomaticTheme()   // .hzDesktopAutomaticTheme() on macOS`,
    },
  },
  {
    id: "compose", label: "Compose", stack: "horizon-compose-a2ui · androidx.a2ui · Android",
    install: { file: "build.gradle.kts", language: "kotlin", code: `implementation("com.horizonloop:horizon-compose-a2ui:${NATIVE_VERSION}")` },
    use: {
      file: "AgentAnswer.kt", language: "kotlin",
      code: `val processor = remember { HorizonA2ui.messageProcessor(context) }
LaunchedEffect(processor) { processor.collectMessages() }
LaunchedEffect(agent) { agent.messages.collect { json -> A2uiV10.process(processor, json) } }

val surfaces by processor.activeSurfaces.collectAsState()
HzTheme {
    Column { surfaces.forEach { HorizonA2uiSurface(it) } }
}`,
    },
  },
  {
    id: "rust", label: "Rust", stack: "horizon-a2ui · GPUI · macOS",
    install: {
      file: "Cargo.toml", language: "plain",
      code: `[dependencies]
# From the repository's main branch until the next tag
horizon-a2ui = { git = "https://github.com/horizon-loop/horizon-gpui", branch = "main" }`,
    },
    use: {
      file: "answer.rs", language: "rust",
      code: `let session = cx.new(|_| A2uiSession::new(MessageProcessor::default(), Rc::new(Agent)));
session.update(cx, |session, cx| session.process_str(jsonl, cx));
let view = cx.new(|cx| A2uiSurface::new(session.clone(), "main", cx));`,
    },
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

/** The agent side, in this repository. */
export const AGENT_LINKS: { title: string; body: string; href: string }[] = [
  { title: "Example agent", body: "TypeScript, @a2ui/agent: the catalog, the Express prompt, a streamed answer checked message by message.", href: `${REPO}/tree/main/examples/a2ui-agent` },
  { title: "MCP App", body: "An MCP server whose tools answer with HorizonUI surfaces, drawn by @horizonloop/a2ui inside an MCP App.", href: `${REPO}/tree/main/examples/a2ui-mcp-app` },
  { title: "Agent skill", body: "Teaches a coding agent the catalog: which component for what, item metadata, the renderers.", href: `${REPO}/tree/main/skills/horizonui-a2ui` },
];
