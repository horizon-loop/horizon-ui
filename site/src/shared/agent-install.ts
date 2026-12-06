import { version as WEB_VERSION } from "../../../package.json";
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

/** After the React steps: what the three steps leave to the agent, from fresh Vite and Next.js installs run headless. */
const REACT_NOTES = [
  "Notes for React:",
  "",
  "- Theme: `theme` is `\"light\"` or `\"dark\"`; the value in the examples is a placeholder. Use the theme the app shows now: its own light/dark setting if it has one; if its CSS follows the system (`prefers-color-scheme`), read `matchMedia(\"(prefers-color-scheme: dark)\")` in a client component and re-render when it changes; light if neither. A component in the other theme than its page looks broken.",
  "- Where the provider goes: at the app's root, around everything (Next.js App Router: inside `<body>` in `app/layout.tsx`; Vite: around the root component), so the components and the page share one theme. The provider paints its tree in the HorizonUI canvas, font and text colour and applies Tailwind's reset there (no default margins, headings at body size, unstyled lists and links); outside it, the page keeps its own styles. In an existing app with its own design, ask the user whether HorizonUI takes the whole app or only new screens, and wrap only those in the second case.",
  "- The app's own CSS still reaches inside the provider: global rules on bare elements (`h1`, `a`, `button`) beat the components' styles (plain CSS outranks Tailwind's layers), and font classes on the app's wrappers (`font-sans` in the Next.js starter) pass their font to the components. If a component looks off, scope such rules to the app's own markup.",
  "- Next.js App Router: the components are client components and the package marks them `\"use client\"`, so layouts and pages that are server components import `HorizonProvider` and the components from `@horizonloop/ui` directly; no re-export file is needed. Event handlers such as `onClick` go in a client component of the app's, as with any client component.",
  "",
];

/** install.md at the site root: the setup guide the Prompt tab points coding agents at. One section per framework, from
 * the same INSTALL_GUIDES the home page shows, so its versions and steps never drift from the site's. */
export function installMd(siteUrl: string): string {
  const out = [
    "# Install HorizonUI (for coding agents)",
    "",
    "HorizonUI is an agentic-first tactile design system for IDEs, agent consoles and dense tools, on the web and natively on Android, iOS, macOS, Windows and Linux. You are adding it to the user's project.",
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
    "A web page with no bundler (server-rendered templates, static HTML, a tool that writes HTML) follows \"Web pages with no build step\", and an IDE webview also \"IDE webviews\": take that path without asking the user to add a bundler, and without writing a build script of your own. Check \"What is not supported\" before installing anything on the web.",
    "",
    "> **Warning: npm's `min-release-age`.** If `npm i` or `npx` reports \"No versions available\" (`ENOVERSIONS`), or installs an older HorizonUI than this page names, the user's npm holds back releases younger than `min-release-age` days (`npm config get min-release-age` shows it). That is the user's security setting. Do not change it, do not edit `.npmrc`, and do not add flags that get around it. Stop and tell the user, with their options: wait until the release is old enough; exempt HorizonUI in their `.npmrc` (`min-release-age-exclude[]=@horizonloop/*`; `npx` ignores it); or run that one command with `--min-release-age=0` (the local MCP server: `npx -y --min-release-age=0 @horizonloop/mcp`). Do only what they choose. The hosted MCP server (below) needs no npm, so this never blocks it.",
    "",
    "## Find the framework",
    "",
    "| Framework | Platform | Look for |",
    "| --- | --- | --- |",
  ];
  for (const g of INSTALL_GUIDES) for (const v of g.variants) out.push(`| ${v.label} (${v.stack}) | ${g.label} | ${DETECT[v.id] ?? ""} |`);
  out.push(
    "| Web page, no build step | Web | HTML written by templates (Django, Rails, Flask, Go, PHP) or by a tool, with `<script src>` tags and no package.json, or one without a bundler |",
    "| IDE webview | Web | a VS Code extension (`vscode.window.createWebviewPanel`), an IDE plugin with a JCEF browser (`JBCefBrowser`), Electron or Tauri |",
  );
  out.push("");
  for (const g of INSTALL_GUIDES) {
    for (const v of g.variants) {
      out.push(`## ${g.label}: ${v.label}`, "", `${v.stack}.${v.a2ui ? ` A2UI renderer (agents' generated UI): ${v.a2ui}.` : ""}`, "");
      v.steps.forEach((s, i) => {
        out.push(`${i + 1}. ${s.title} (${s.file})`, "", "```" + fence(s.file, s.language), s.code, "```", "");
      });
      if (v.id === "react") out.push(...REACT_NOTES);
    }
  }
  const cdn = `https://cdn.jsdelivr.net/npm/@horizonloop`;
  out.push(
    "## npm installs: package manager and monorepo",
    "",
    "- Use the project's package manager, from its lockfile: `package-lock.json` npm (`npm i`), `pnpm-lock.yaml` pnpm (`pnpm add`), `yarn.lock` yarn (`yarn add`), `bun.lock` or `bun.lockb` bun (`bun add`).",
    "- In a monorepo, install in the app's package (`pnpm add --filter <app>`, `npm i -w <app>`, or from the app's folder), not at the root.",
    "",
    "## Web pages with no build step",
    "",
    `HorizonUI's components are React 19. A page with no bundler runs them from browser builds, either from a CDN through an import map (online only) or as files you copy into the project (offline, locked down, IDE webviews). Version ${WEB_VERSION}; both packages share it.`,
    "",
    "### Route 1: import map from a CDN",
    "",
    "One React for everything: esm.sh's `external` makes the packages import the React of the import map.",
    "",
    "```html",
    `<link rel="stylesheet" href="${cdn}/ui@${WEB_VERSION}/dist/horizon-ui.css">`,
    "<script type=\"importmap\">",
    "{",
    "  \"imports\": {",
    "    \"react\": \"https://esm.sh/react@19.3.1\",",
    "    \"react/\": \"https://esm.sh/react@19.3.1/\",",
    "    \"react-dom\": \"https://esm.sh/react-dom@19.3.1\",",
    "    \"react-dom/\": \"https://esm.sh/react-dom@19.3.1/\",",
    `    "@horizonloop/ui": "https://esm.sh/@horizonloop/ui@${WEB_VERSION}?external=react,react-dom",`,
    `    "@horizonloop/a2ui": "https://esm.sh/@horizonloop/a2ui@${WEB_VERSION}?external=react,react-dom,@horizonloop/ui"`,
    "  }",
    "}",
    "</script>",
    "<div id=\"root\"></div>",
    "<script type=\"module\">",
    "  import { createElement as h } from \"react\";",
    "  import { createRoot } from \"react-dom/client\";",
    "  import { HorizonProvider, Button } from \"@horizonloop/ui\";",
    "  createRoot(document.getElementById(\"root\")).render(",
    "    h(HorizonProvider, { theme: \"light\" }, h(Button, { variant: \"primary\" }, \"Start a session\")));",
    "</script>",
    "```",
    "",
    "### Route 2: the browser build, as files",
    "",
    `Classic scripts that set window globals: \`react.global.js\` sets \`React\` and \`ReactDOM\` (with \`createRoot\`), \`horizon-ui.global.js\` sets \`HorizonUI\`, and \`a2ui.global.js\` sets \`HorizonA2UI\`, in that order. All three ship in the npm packages under \`dist/browser/\`, with each file's third-party licences beside it (\`*.LICENSES.txt\`) and \`integrity.json\` holding its SRI hashes. Download them into the project's static folder (for example from ${cdn}/ui@${WEB_VERSION}/dist/browser/ and ${cdn}/a2ui@${WEB_VERSION}/dist/browser/), or load them from there with \`integrity\` and \`crossorigin\`. \`dist/browser/horizon-ui.css\` loads its fonts from \`dist/browser/fonts/\`; copy that folder with it. A page that already has React 19 on \`window.React\` and \`window.ReactDOM\` skips \`react.global.js\`.`,
    "",
    "```html",
    "<link rel=\"stylesheet\" href=\"/static/horizonui/horizon-ui.css\">",
    "<script src=\"/static/horizonui/react.global.js\"></script>",
    "<script src=\"/static/horizonui/horizon-ui.global.js\"></script>",
    "<script src=\"/static/horizonui/a2ui.global.js\"></script>  <!-- only for A2UI surfaces -->",
    "<div id=\"root\"></div>",
    "<script src=\"/static/app.js\"></script>",
    "```",
    "",
    "```js",
    "// app.js: no JSX without a build step; React.createElement instead.",
    "const h = React.createElement, { HorizonProvider, Card, Button } = HorizonUI;",
    "ReactDOM.createRoot(document.getElementById(\"root\")).render(",
    "  h(HorizonProvider, { theme: \"light\" }, h(Card, { title: \"Deploy\" }, h(Button, { variant: \"primary\" }, \"Start\"))));",
    "```",
    "",
    "A2UI on such a page: `HorizonA2UI.createHorizonProcessor(onAction)`, `processor.processMessages(messages)`, and in a component `HorizonA2UI.useA2uiSurfaces(processor)` mapped to `h(HorizonA2UI.HorizonA2UISurface, { key: s.id, surface: s })`.",
    "",
    "Without Tailwind: the stylesheet is precompiled, so the components need no Tailwind at all. Your own markup can use the classes the stylesheet already holds (the `hz` utilities the components use and the layout families the README lists) and the tokens as CSS variables (`var(--color-hz-surface)`, `var(--radius-hz-card)`); any other utility needs your own CSS or a Tailwind 4 build of yours.",
    "",
    "## IDE webviews",
    "",
    "VS Code, JCEF browsers in IDE plugins, Electron and Tauri. With a bundler in the extension's build, install from npm as for React; without one, use route 2 with the files packaged in the extension, not a CDN.",
    "",
    "- Content Security Policy: the browser builds use no `eval`. Allow the files' origin for scripts, styles and fonts (VS Code: `webview.cspSource`, and `localResourceRoots` covering the folder). Use `dist/browser/horizon-ui.css` (fonts as files) where the policy has no `data:` in `font-src`; `dist/horizon-ui.css` inlines them.",
    "- Modal dialogs and sheets add one `<style>` element that locks page scroll. Under a `style-src` without `'unsafe-inline'`, give it the page's nonce: `window.__webpack_nonce__ = \"<nonce>\"` before the scripts load, and the nonce in `style-src`. Without either, the page behind a dialog can still scroll; nothing else breaks.",
    "- Theme from the host: pass `\"light\"` or `\"dark\"` to `HorizonProvider`'s `theme`, and re-render when it changes. VS Code puts `vscode-light`, `vscode-dark` or `vscode-high-contrast` on `<body>` (watch it with a MutationObserver); JCEF and Electron hosts send it from the plugin or main process (JCEF plugins: `JBColor.isBright()`, Electron: `nativeTheme.shouldUseDarkColors`); Tauri's window reports it to `matchMedia(\"(prefers-color-scheme: dark)\")`.",
    "",
    "## What is not supported",
    "",
    "- React 18 and older: the components need React 19. Upgrade React if the user agrees; otherwise stop and say so, do not install.",
    "- Vue, Svelte, Angular, Solid and plain JavaScript UIs: the components are React only. What works there: the stylesheet and its tokens as CSS variables for the app's own markup, or a React island mounted with the browser build (route 2) into one element. Do not port components by hand.",
    "- Hz utility classes the stylesheet does not hold: they need a Tailwind 4 build of your own (see \"Without Tailwind\").",
    "",
  );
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
    "- MCP server (docs, install steps, tokens, A2UI validation), hosted at `https://mcp.horizonui.dev/mcp` with nothing to install. Claude Code: `claude mcp add --transport http horizonui https://mcp.horizonui.dev/mcp`. Codex, Cursor and VS Code configs: " + `${siteUrl}agents/. Signing in is optional: without it the server answers 20 tool calls a minute; when the user accepts the GitHub sign-in the client offers, 240. It serves the latest HorizonUI release.`,
    "- The same MCP server locally, for offline use, a pinned version or PNG renders (`render` exists only there): `claude mcp add horizonui -- npx -y @horizonloop/mcp`. If npx reports \"No versions available\", follow the `min-release-age` warning at the top of this page.",
    "- Skills (horizonui, horizonui-a2ui), Claude Code: `claude plugin marketplace add horizon-loop/horizon-ui`, then `claude plugin install horizonui@horizonui`. Other agents: copy the two folders in `plugins/horizonui/skills/` of https://github.com/horizon-loop/horizon-ui into their skills directory.",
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
    "- Everything sits inside one `HorizonProvider` at the app's root, its theme (`light` or `dark`) matching the app's. Check both themes.",
    "- Style your own markup with the `hz` token utilities (`bg-hz-surface`, `text-hz-fg-muted`, `rounded-hz-card`, `shadow-hz-2`), never raw colours or Tailwind's default palette.",
    "- A component rendered with no props shows demo content; pass real data props in app code.",
    "- The AI gradient (`ai-1` to `ai-3`) marks AI at work only: live agent activity, AI actions and suggestions. Never on data, settings or decoration.",
    `- Agents answering with UI: HorizonUI is an A2UI catalog (${siteUrl}a2ui/v1/catalog.json); validate messages before sending.`,
    `- Tools: the HorizonUI MCP server (https://mcp.horizonui.dev/mcp, or \`npx -y @horizonloop/mcp\` locally) searches, reads and validates HorizonUI; the local one also renders (${siteUrl}agents/).`,
    "<!-- horizonui:end -->",
    "",
  ].join("\n");
}
