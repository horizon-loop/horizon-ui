import { Fragment } from "react";
import { IconButton, Icons, SYNTAX_CLASS, highlight } from "@horizonloop/ui";
import type { Language } from "@horizonloop/ui";
import { copyText } from "../docs/Parts";

/* What /agents/ and /a2ui/agents/ both show: the MCP server's config per client, its tools, the skills' install, and a
 * code block with a copy key. */

const MCP = "npx -y @horizonloop/mcp";
/** The MCP server's config per client: each client's own documented format. */
export const CLIENTS: { id: string; label: string; file: string; language: Language; code: string }[] = [
  { id: "claude", label: "Claude Code", file: "Terminal", language: "bash", code: `claude mcp add horizonui -- ${MCP}` },
  { id: "codex", label: "Codex", file: "~/.codex/config.toml", language: "plain", code: `[mcp_servers.horizonui]\ncommand = "npx"\nargs = ["-y", "@horizonloop/mcp"]` },
  { id: "cursor", label: "Cursor", file: ".cursor/mcp.json", language: "json", code: `{\n  "mcpServers": {\n    "horizonui": { "command": "npx", "args": ["-y", "@horizonloop/mcp"] }\n  }\n}` },
  { id: "vscode", label: "VS Code", file: ".vscode/mcp.json", language: "json", code: `{\n  "servers": {\n    "horizonui": { "type": "stdio", "command": "npx", "args": ["-y", "@horizonloop/mcp"] }\n  }\n}` },
];

export const TOOLS: { name: string; body: string }[] = [
  { name: "search_components", body: "Find the component for a job, ranked by name, summary and props." },
  { name: "get_component", body: "A component's page: props, keyboard, examples, and its Compose, SwiftUI or GPUI counterpart." },
  { name: "get_install", body: "The install steps for one framework: React, Compose, SwiftUI, GPUI or zgx." },
  { name: "get_tokens", body: "The design tokens per theme: colours, spacing, radii, type and shadows." },
  { name: "validate_a2ui", body: "Checks A2UI messages against the catalog, strictly, and names the component and prop at fault." },
  { name: "render", body: "Draws a component or an A2UI surface to a PNG, light or dark, so the agent sees what it built." },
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
