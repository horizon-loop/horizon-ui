import { INSTALL_GUIDES } from "./snippets";

/** How a coding agent tells which install a project needs: the files to look for, per framework id in INSTALL_GUIDES. */
const DETECT: Record<string, string> = {
  react: "package.json with react (Vite, Next.js or another React 19 app)",
  android: "build.gradle.kts with the com.android.application or com.android.library plugin, no Kotlin Multiplatform",
  ios: "an .xcodeproj or Package.swift targeting iOS, SwiftUI views",
  kmp: "build.gradle.kts with kotlin(\"multiplatform\") and iosArm64() / android targets sharing Compose UI",
  compose: "build.gradle.kts with the Compose Multiplatform plugin and compose.desktop (a JVM desktop app)",
  macos: "an .xcodeproj or Package.swift targeting macOS, SwiftUI views",
  gpui: "Cargo.toml depending on gpui (or a Zed-style Rust app)",
  zgx: "zgx.json and a ui/ folder of .luau scripts with a .luaurc",
};

/** The code fence's language: the site reads Swift through the Kotlin tokenizer and TOML and Luau as plain; an
 * agent's reader should see the real language. */
function fence(file: string, language: string): string {
  if (file.endsWith(".swift")) return "swift";
  if (file.endsWith(".toml")) return "toml";
  if (file.endsWith(".luau")) return "lua";
  if (file.endsWith(".luaurc")) return "json";
  return language === "plain" ? "" : language;
}

/** install.md at the site root: the setup guide the Prompt tab points coding agents at. One section per framework, from
 * the same INSTALL_GUIDES the home page shows, so its versions and steps never drift from the site's. */
export function installMd(siteUrl: string): string {
  const out = [
    "# Install HorizonUI (for coding agents)",
    "",
    "HorizonUI is an agentic-first, tactile design system for IDEs, agent consoles and dense tools, on the web and natively on Android, iOS, macOS, Windows and Linux. You are adding it to the user's project.",
    "",
    "## How to proceed",
    "",
    "1. Find the platform and UI framework from the project's files (table below). Use the versions on this page, not ones you remember.",
    "2. If there is no project yet, or it matches more than one row, ask the user which platform and framework to use before installing anything.",
    "3. Follow that framework's steps below, then render one HorizonUI component (a Button) to check that it builds and shows.",
    "4. Add the HorizonUI block at the end of this page to the project's `AGENTS.md` (or `CLAUDE.md`, if that is the file the project has; create `AGENTS.md` if neither exists). Replace the block if one is already there.",
    "5. Offer to add the HorizonUI MCP server and skills to the coding agent (\"Tools for the coding agent\" below).",
    "6. Tell the user what you changed and where the docs are.",
    "",
    "If the user asked for an agent that answers with UI (generative UI, A2UI), follow the A2UI section instead.",
    "",
    "## Find the framework",
    "",
    "| Framework | Platform | Look for |",
    "| --- | --- | --- |",
  ];
  for (const g of INSTALL_GUIDES) for (const v of g.variants) out.push(`| ${v.label} (${v.stack}) | ${g.label} | ${DETECT[v.id] ?? ""} |`);
  out.push("");
  for (const g of INSTALL_GUIDES) {
    for (const v of g.variants) {
      out.push(`## ${g.label}: ${v.label}`, "", `${v.stack}.${v.a2ui ? ` A2UI renderer (agents' generated UI): ${v.a2ui}.` : ""}`, "");
      v.steps.forEach((s, i) => {
        out.push(`${i + 1}. ${s.title} (${s.file})`, "", "```" + fence(s.file, s.language), s.code, "```", "");
      });
    }
  }
  const renderers = [...new Map(INSTALL_GUIDES.flatMap((g) => g.variants.filter((v) => v.a2ui).map((v) => [v.a2ui!, v.label] as const))).entries()];
  out.push(
    "## A2UI: an agent that answers with HorizonUI",
    "",
    "HorizonUI is an A2UI 1.0 catalog. The agent sends A2UI messages; the client draws them with HorizonUI. Change the agent first, then the client.",
    "",
    "1. Find where the agent calls its model and where its answers reach the user. Ask the user if there is more than one agent or client.",
    "2. Install the kit in the agent's project:",
    "",
    "```bash",
    "npm i @horizonloop/a2ui-agent",
    "```",
    "",
    "3. Use its system prompt and the JSON Schema the model's provider enforces: `compactSchema()` with Anthropic, OpenAI and Gemini structured outputs (decode with `fromCompact()`); `strictSchema()` with OpenAI-compatible servers such as vLLM or LM Studio (decode with `fromStrict()`). Validate every answer; when it fails, send the errors back for one repair turn.",
    "",
    "```ts",
    "import { systemPrompt, compactSchema, fromCompact, validate } from \"@horizonloop/a2ui-agent\";",
    "",
    "const system = systemPrompt({ encoding: \"compact\" });",
    "// call the model with `system` and structured output = compactSchema(), then:",
    "const messages = fromCompact(JSON.parse(outputText));",
    "const { ok, errors } = validate(messages);   // !ok: one repair turn with `errors`",
    "```",
    "",
    `4. Draw the messages on the client with the HorizonUI renderer for its platform: ${renderers.map(([pkg, label]) => `\`${pkg}\` (${label})`).join(", ")}. On the web: \`npm i @horizonloop/a2ui\`, then \`createHorizonProcessor()\`, \`processMessages(messages)\` and \`<HorizonA2UISurface>\` for each surface.`,
    "5. Send one test prompt (for example \"Ask me before the migration runs\") and show the user the surface.",
    "",
    `Live examples, an MCP App and every tool: ${siteUrl}a2ui/agents/. The catalog: ${siteUrl}a2ui/v1/catalog.json.`,
    "",
    "## Tools for the coding agent",
    "",
    "- MCP server (docs, install steps, tokens, A2UI validation, PNG renders), Claude Code: `claude mcp add horizonui -- npx -y @horizonloop/mcp`. Codex, Cursor and VS Code configs: " + `${siteUrl}agents/.`,
    "- Skills (horizonui, horizonui-a2ui), Claude Code: `claude plugin marketplace add horizon-loop/horizon-ui`, then `claude plugin install horizonui@horizonui`. Other agents: copy the `skills/` folders from https://github.com/horizon-loop/horizon-ui into their skills directory.",
    "",
    "## Where the docs are",
    "",
    `- Component index for agents: ${siteUrl}llms.txt (everything in one file: ${siteUrl}llms-full.txt)`,
    "- Context7 library ids: /llmstxt/horizonui_dev_llms_txt (every component page) and /horizon-loop/horizon-ui (the repo). Not /websites/horizon-ui, an unrelated Chakra UI template.",
    `- One Markdown page per component, with props and examples: ${siteUrl}docs/components/<name>.md (for example ${siteUrl}docs/components/button.md)`,
    `- Every component as data: ${siteUrl}docs/components.json`,
    `- Generative UI (A2UI catalog and renderers): ${siteUrl}a2ui/`,
    `- Tools for agents (MCP server, skills): ${siteUrl}agents/`,
    "",
    "## The AGENTS.md block",
    "",
    "```markdown",
    agentsSnippet(siteUrl).trim(),
    "```",
    "",
  );
  return out.join("\n");
}

/** The block install.md asks agents to put in the project's AGENTS.md, also served alone at /agents-snippet.md: what a
 * later session needs to keep building with HorizonUI the way it is meant to be used. Fenced by markers so it can be
 * replaced on an upgrade. */
export function agentsSnippet(siteUrl: string): string {
  return [
    "<!-- horizonui:start -->",
    "## UI: HorizonUI",
    "",
    "This project's UI uses HorizonUI (React: `@horizonloop/ui`; native: horizon-native, horizon-gpui or horizon-zgx).",
    "",
    `- Before writing UI, find the component: ${siteUrl}llms.txt lists them all; read its page at ${siteUrl}docs/components/<name>.md for props and examples. Use a component before hand-rolling markup.`,
    "- Everything sits inside one `HorizonProvider` (theme `light` or `dark`, density). Check both themes.",
    "- Style your own markup with the `hz` token utilities (`bg-hz-surface`, `text-hz-fg-muted`, `rounded-hz-card`, `shadow-hz-2`), never raw colours or Tailwind's default palette.",
    "- A component rendered with no props shows demo content; pass real data props in app code.",
    "- The AI gradient (`ai-1` to `ai-3`) marks AI at work only: live agent activity, AI actions and suggestions. Never on data, settings or decoration.",
    `- Agents answering with UI: HorizonUI is an A2UI catalog (${siteUrl}a2ui/v1/catalog.json); validate messages before sending.`,
    `- Tools: the \`@horizonloop/mcp\` MCP server searches, reads, validates and renders HorizonUI (${siteUrl}agents/).`,
    "<!-- horizonui:end -->",
    "",
  ].join("\n");
}
