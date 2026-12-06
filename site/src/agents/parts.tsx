import { Fragment, useState } from "react";
import { IconButton, Icons, SegmentedControl, SYNTAX_CLASS, highlight } from "@horizonloop/ui";
import type { Language } from "@horizonloop/ui";
import { copyText } from "../docs/Parts";

/* What /agents/ and /a2ui/agents/ both show: the MCP server's config per client, its tools, the skills' install, and a
 * code block with a copy key. */

const MCP = "npx -y @horizonloop/mcp";
/** The hosted MCP server (Cloudflare Workers, Streamable HTTP): nothing to install, always the latest release. */
const HOSTED = "https://mcp.horizonui.dev/mcp";
type McpConfig = { file: string; language: Language; code: string };
/** The MCP server's config per client, hosted and local: each client's own documented format. Chat apps only take the
 * hosted server, as a custom connector. */
export const CLIENTS: { id: string; label: string; hosted: McpConfig; local?: McpConfig }[] = [
  { id: "claude", label: "Claude Code",
    hosted: { file: "Terminal", language: "bash", code: `claude mcp add --transport http horizonui ${HOSTED}` },
    local: { file: "Terminal", language: "bash", code: `claude mcp add horizonui -- ${MCP}` } },
  { id: "codex", label: "Codex",
    hosted: { file: "~/.codex/config.toml", language: "plain", code: `[mcp_servers.horizonui]\nurl = "${HOSTED}"` },
    local: { file: "~/.codex/config.toml", language: "plain", code: `[mcp_servers.horizonui]\ncommand = "npx"\nargs = ["-y", "@horizonloop/mcp"]` } },
  { id: "cursor", label: "Cursor",
    hosted: { file: ".cursor/mcp.json", language: "json", code: `{\n  "mcpServers": {\n    "horizonui": { "url": "${HOSTED}" }\n  }\n}` },
    local: { file: ".cursor/mcp.json", language: "json", code: `{\n  "mcpServers": {\n    "horizonui": { "command": "npx", "args": ["-y", "@horizonloop/mcp"] }\n  }\n}` } },
  { id: "vscode", label: "VS Code",
    hosted: { file: ".vscode/mcp.json", language: "json", code: `{\n  "servers": {\n    "horizonui": { "type": "http", "url": "${HOSTED}" }\n  }\n}` },
    local: { file: ".vscode/mcp.json", language: "json", code: `{\n  "servers": {\n    "horizonui": { "type": "stdio", "command": "npx", "args": ["-y", "@horizonloop/mcp"] }\n  }\n}` } },
  { id: "chat", label: "claude.ai, ChatGPT",
    hosted: { file: "Settings → Connectors → Add custom connector", language: "plain", code: HOSTED } },
];

/** Hosted or local, then the client: its config file and the config, with a copy key. Hosted adds the privacy line. */
export function McpClients({ headClass, size }: { headClass: string; size?: "sm" }) {
  const [where, setWhere] = useState<"hosted" | "local">("hosted");
  const [client, setClient] = useState(CLIENTS[0].id);
  const shown = CLIENTS.filter((x) => where === "hosted" || x.local);
  const c = shown.find((x) => x.id === client) ?? shown[0];
  const cfg = where === "hosted" ? c.hosted : c.local!;
  return (
    <>
      <div className={headClass}>
        <SegmentedControl aria-label="Server" size={size} value={where} onValueChange={(v) => setWhere(v as "hosted" | "local")}
          options={[{ value: "hosted", label: "Hosted" }, { value: "local", label: "Local" }]} />
      </div>
      <div className={headClass}>
        <SegmentedControl aria-label="Client" size={size} value={c.id} onValueChange={setClient} options={shown.map((x) => ({ value: x.id, label: x.label }))} />
        <span className="mono">{cfg.file}</span>
      </div>
      <Code code={cfg.code} language={cfg.language} label={`the ${c.label} config`} />
      {where === "hosted" && <p className="mcp-note">Hosted, we keep no request bodies; each tool call counts as one anonymous event. <a href="/privacy/">Privacy</a></p>}
    </>
  );
}

export const TOOLS: { name: string; body: string }[] = [
  { name: "search_components", body: "Find the component for a job, ranked by name, summary and props." },
  { name: "get_component", body: "A component's page: props, keyboard, examples, and its Compose, SwiftUI or GPUI counterpart." },
  { name: "get_install", body: "The install steps for one framework: React, Compose, SwiftUI, GPUI or zgx." },
  { name: "get_tokens", body: "The design tokens per theme: colours, spacing, radii, type and shadows." },
  { name: "validate_a2ui", body: "Checks A2UI messages against the catalog, strictly, and names the component and prop at fault." },
  { name: "render", body: "Draws a component or an A2UI surface to a PNG, light or dark, so the agent sees what it built. Local server only: it needs a browser on your machine." },
];

export const SKILLS = "claude plugin marketplace add horizon-loop/horizon-ui\nclaude plugin install horizonui@horizonui";
/** A code block with syntax colours and a copy key. */
export function Code({ code, language, label }: { code: string; language: Language; label: string }) {
  return (
    <div className="guide-code hz-well">
      <pre aria-label={label} data-wrap={language === "plain" && !code.includes("\n") ? true : undefined}>
        {highlight(code, language).map((line, i) => (
          <Fragment key={i}>
            {i > 0 && "\n"}
            {line.tokens.map((t, j) => <span key={j} className={SYNTAX_CLASS[t.kind ?? "plain"]}>{t.text}</span>)}
          </Fragment>
        ))}
      </pre>
      <IconButton variant="ghost" size="sm" label={`Copy ${label}`} icon={<Icons.Copy />} onClick={() => copyText(code, label)} />
    </div>
  );
}
