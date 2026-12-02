# HorizonUI surfaces in an MCP App

An MCP server whose tools answer with HorizonUI surfaces. The tools return A2UI 1.0 messages as an
`application/a2ui+json` embedded resource; an MCP Apps host draws them in the server's app, `ui://horizonui/surface.html`,
a single HTML file that bundles `@horizonloop/a2ui`. When the user acts on a surface, the app calls the server's
app-only action tool and applies the messages it answers with. It follows the A2UI guide
[Render A2UI inside an MCP App](https://a2ui.org/guides/a2ui-in-mcp-apps/) and the
[MCP Apps specification](https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/2026-01-26/apps.mdx).

| Tool | Who calls it | Does |
|---|---|---|
| `horizonui_catalog` | the model | Returns the catalog's guidance and every component, to write a surface. |
| `horizonui_render` | the model | Shows the A2UI messages the model wrote, after checking them against the catalog (`validatePayload`); invalid messages come back as a tool error to fix. |
| `horizonui_example` | the model | Shows one of the shared fixtures: `approval-card`, `run-summary`, `settings-form`, `diff-review`. |
| `horizonui_action` | the app (`visibility: ["app"]`) | A user action on a surface. A decision on the approval example updates its status line; other actions are acknowledged. |

```text
src/server.ts      the MCP server (stdio)
app/main.tsx       the MCP App: ext-apps App + @horizonloop/a2ui, the host's light or dark theme
app/vite.config.ts builds dist/index.html, everything inlined (vite-plugin-singlefile)
test/              the server over stdio, and the app in Chromium under a minimal MCP Apps host
```

## Run it

The app builds `@horizonloop/a2ui` and `@horizonloop/ui` from this checkout. From the repository root:
`npm install && npm run css`; then here:

```sh
npm install
npm run build      # dist/index.html, the app the server serves
npm start          # the server on stdio
```

Add it to an MCP host that supports MCP Apps as a stdio server, with the absolute path of this folder:

```json
{
  "mcpServers": {
    "horizonui": { "command": "bash", "args": ["-c", "cd <path to examples/a2ui-mcp-app> && npx tsx src/server.ts"] }
  }
}
```

Or look at the tools with the MCP Inspector: `npx @modelcontextprotocol/inspector npx tsx src/server.ts`.

## Test

```sh
npm test
```

Builds the app, then:

- `test/server.test.ts` connects an MCP client over stdio: the tools and their `_meta.ui` (resource URI, visibility),
  the app resource (`text/html;profile=mcp-app`, no external scripts or styles), every example and a model-written
  surface valid against the catalog, invalid messages returned as a tool error, and the action tool's answer.
- `test/app.test.ts` is a minimal MCP Apps host (`test/host.ts`, the SDK's `AppBridge`) in Chromium: it loads the
  app into a `sandbox="allow-scripts"` srcdoc iframe, sends each example's tool result in light and dark, checks that
  it renders with no console errors, and clicks "Allow once" on the approval card so the decision travels app → host →
  server and back into the surface. Screenshots go to `screenshots/a2ui-mcp-app/` at the repository root.
