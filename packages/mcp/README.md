# @horizonloop/mcp

HorizonUI for coding agents: an [MCP](https://modelcontextprotocol.io) server that lets an agent find HorizonUI components, read their exact props and examples, get the install steps and design tokens, check A2UI messages against the HorizonUI catalog and render components and A2UI surfaces to PNG to see what it built.

It runs two ways:

| | Hosted: `https://mcp.horizonui.dev/mcp` | Local: `npx -y @horizonloop/mcp` |
| --- | --- | --- |
| Needs | Nothing: an MCP client that speaks Streamable HTTP | Node 20 or later |
| Version | The latest HorizonUI release | The version it was installed at (0.4.0 answers for `@horizonloop/ui` 0.4.0); works offline |
| Tools | All but `render` (it needs a local browser) | All six |
| Limits | 20 tool calls a minute per IP; 240 per account after an optional GitHub sign-in | None |

Everything either one answers from is generated from the same sources as [horizonui.dev](https://horizonui.dev/docs/).

## Add the hosted server

**Claude Code**

```sh
claude mcp add --transport http horizonui https://mcp.horizonui.dev/mcp
```

**Codex**, in `~/.codex/config.toml`:

```toml
[mcp_servers.horizonui]
url = "https://mcp.horizonui.dev/mcp"
```

**Cursor**, in `.cursor/mcp.json` (or `~/.cursor/mcp.json` for every project):

```json
{
  "mcpServers": {
    "horizonui": { "url": "https://mcp.horizonui.dev/mcp" }
  }
}
```

**VS Code**, in `.vscode/mcp.json`:

```json
{
  "servers": {
    "horizonui": { "type": "http", "url": "https://mcp.horizonui.dev/mcp" }
  }
}
```

Chat apps that take a custom connector (claude.ai, ChatGPT) take the same URL.

**Signing in.** Without it, the server answers 20 tool calls a minute from one IP address. The 21st gets an HTTP 401 that points at the server's OAuth metadata, so the client offers to sign in: that opens a page on mcp.horizonui.dev, then GitHub. GitHub is asked for no scopes, so the server learns your account id and login and nothing else (no email, no repositories). Signed in, the limit is 240 tool calls a minute for your account.

**What the hosted server keeps.** It runs on Cloudflare Workers, which sees your IP address to answer. We never log or store request bodies (your search words, the A2UI messages you validate): each request is answered and forgotten. Signed in, the server keeps your GitHub id and login beside your token, in Cloudflare KV. Each tool call sends one event to our analytics (PostHog, EU): the tool's name and the name your MCP client gives itself, never the arguments, your IP address or your account. Details: [horizonui.dev/privacy](https://horizonui.dev/privacy/).

## Add the local server

The server runs over stdio with `npx -y @horizonloop/mcp`. Node 20 or later.

**Claude Code**

```sh
claude mcp add horizonui -- npx -y @horizonloop/mcp
```

**Codex**, in `~/.codex/config.toml`:

```toml
[mcp_servers.horizonui]
command = "npx"
args = ["-y", "@horizonloop/mcp"]
```

**Cursor**, in `.cursor/mcp.json` (or `~/.cursor/mcp.json` for every project):

```json
{
  "mcpServers": {
    "horizonui": { "command": "npx", "args": ["-y", "@horizonloop/mcp"] }
  }
}
```

**VS Code**, in `.vscode/mcp.json`:

```json
{
  "servers": {
    "horizonui": { "type": "stdio", "command": "npx", "args": ["-y", "@horizonloop/mcp"] }
  }
}
```

## Tools

| Tool | Arguments | Returns |
| --- | --- | --- |
| `search_components` | `query`, `family?` | Components ranked by name, summary, prop names and description: name, family, one-line summary and the URL of its Markdown doc. `family` is one of Foundations, Actions, Inputs, Data, Feedback, Overlays, Navigation, Shell, AI. |
| `get_component` | `name`, `runtime?` | The component's Markdown page: import, description, props table with types and defaults, keyboard, examples, related components. `runtime` (`compose`, `swiftui` or `gpui`) adds its native counterpart and a usage snippet. |
| `get_install` | `framework` | That framework's setup steps with code: `react`, `android`, `ios`, `kmp`, `compose`, `macos`, `gpui`, `zgx`. An unknown id lists the valid ones. |
| `get_tokens` | `category?` | Design tokens with their CSS variables and Tailwind utilities, light and dark: `colors`, `spacing`, `radius`, `text`, `shadow`, `gradient`, `font`, `motion`. All of them when omitted. |
| `validate_a2ui` | `messages`, `strict = true` | Runs A2UI 1.0 messages (a JSON array, one envelope, or JSONL text) through the `@horizonloop/a2ui` processor, both catalogs, strict validation by default. Returns `ok`, or every problem, up to 20 per message: a message's own fields (a version other than `"1.0"`, an unknown catalog, an unknown key), each component's props, and the tree (no `root`, a child id no component has, a component nothing under the root lists), each with its component id and type, the JSON path of the faulty value in the message, and what is expected there (`expected one of "low", "medium", "high", got "extreme"`). `strict: false` allows only the tree faults a surface streamed in parts has (orphans, dangling children, no root yet); unknown component types and bad props are still reported. |
| `render` | `target`, `theme = light`, `width?` | A PNG of a component's first story (`target: "Button"`) or of A2UI messages, drawn by HorizonUI in a headless browser. Local server only. |

## Resources

| URI | Content |
| --- | --- |
| `horizonui://catalog` | The A2UI catalog (`https://horizonui.dev/a2ui/v1/catalog.json`), JSON |
| `horizonui://components/<slug>` | One component's Markdown page, e.g. `horizonui://components/permission-prompt`; listed for every component |
| `horizonui://getting-started` | Install, provider, styling and the rules every component follows, Markdown |

## Rendering

`render` and `shot` need a Chromium-based browser; nothing is downloaded. They use an installed Google Chrome, then Microsoft Edge, then a Chromium found on the `PATH` or in the standard install folders (`/Applications` on macOS, `/usr/bin` and `/snap/bin` on Linux, Program Files on Windows), then Playwright's own Chromium. With none of these the tool says so; `npx playwright install chromium` installs one.

Stories are rendered at their own size where they have one (overlays and full screens, e.g. Dialog at 900 × 600), else 960 px wide and cropped to their height; A2UI surfaces at 720 px. Images are at device scale 2.

## CLI

The package's bin, `horizonui-mcp`, is the MCP server when run with no command, and has two commands for a terminal or a script:

```sh
# A component's first story, or an A2UI file (.json array or .jsonl), to PNG
npx -y @horizonloop/mcp shot Button --theme dark --out button.png
npx -y @horizonloop/mcp shot surface.jsonl --width 640

# Validate A2UI messages (strict; --relaxed allows orphans, dangling children and a missing root). Exits 1 when a message is rejected.
npx -y @horizonloop/mcp validate surface.jsonl
```

`shot` writes `<target>-<theme>.png` in the current folder unless `--out` is given. `validate -` reads stdin.

## Building from the repository

```sh
npm run build                              # @horizonloop/ui first: the render page uses its dist/horizon-ui.css
npm run build -w @horizonloop/mcp          # dist/: data.json, server.js, cli.js, render/
npm run smoke -w @horizonloop/mcp          # calls every tool and resource over stdio; renders need a browser
npm run build:worker -w @horizonloop/mcp   # also dist-worker/worker.js, the hosted server
npm run test:worker -w @horizonloop/mcp    # every tool over HTTP in wrangler dev (no Cloudflare account), limits, 413
```

The hosted server deploys from `.github/workflows/mcp-worker.yml` on release tags.

## License

Apache-2.0
