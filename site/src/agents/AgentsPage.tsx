import { Fragment } from "react";
import { IconButton, Icons, SYNTAX_CLASS, SegmentedControl, highlight } from "@horizonloop/ui";
import type { Language } from "@horizonloop/ui";
import { useState } from "react";
import { SiteChrome, siteHref } from "../shared/Chrome";
import { AGENT_PROMPT } from "../shared/snippets";
import { copyText } from "../docs/Parts";

const SITE = "https://horizonui.dev/";

/** What an agent can read, each a static file on this site (scripts/agent-docs.ts, site/vite.config.ts). */
const READ: { path: string; body: string }[] = [
  { path: "llms.txt", body: "The index: every component with a one-line summary and a link to its page." },
  { path: "docs/components/button.md", body: "One Markdown page per component: props with types and defaults, keyboard, every example's code, native counterparts." },
  { path: "llms-full.txt", body: "Everything in one file: getting started, install, all component pages and the A2UI instructions." },
  { path: "docs/components.json", body: "Every component as data, for tools that check code: props, stories, keyboard, runtimes." },
  { path: "install.md", body: "Setup for coding agents: find the project's framework, install, check with one component." },
  { path: "agents-snippet.md", body: "The block install.md adds to a project's AGENTS.md, so later sessions keep the rules." },
];

const MCP = "npx -y @horizonloop/mcp";
/** The MCP server's config per client: each client's own documented format. */
const CLIENTS: { id: string; label: string; file: string; language: Language; code: string }[] = [
  { id: "claude", label: "Claude Code", file: "Terminal", language: "bash", code: `claude mcp add horizonui -- ${MCP}` },
  { id: "codex", label: "Codex", file: "~/.codex/config.toml", language: "plain", code: `[mcp_servers.horizonui]\ncommand = "npx"\nargs = ["-y", "@horizonloop/mcp"]` },
  { id: "cursor", label: "Cursor", file: ".cursor/mcp.json", language: "json", code: `{\n  "mcpServers": {\n    "horizonui": { "command": "npx", "args": ["-y", "@horizonloop/mcp"] }\n  }\n}` },
  { id: "vscode", label: "VS Code", file: ".vscode/mcp.json", language: "json", code: `{\n  "servers": {\n    "horizonui": { "type": "stdio", "command": "npx", "args": ["-y", "@horizonloop/mcp"] }\n  }\n}` },
];

const TOOLS: { name: string; body: string }[] = [
  { name: "search_components", body: "Find the component for a job, ranked by name, summary and props." },
  { name: "get_component", body: "A component's page: props, keyboard, examples, and its Compose, SwiftUI or GPUI counterpart." },
  { name: "get_install", body: "The install steps for one framework: React, Compose, SwiftUI, GPUI or zgx." },
  { name: "get_tokens", body: "The design tokens per theme: colours, spacing, radii, type and shadows." },
  { name: "validate_a2ui", body: "Checks A2UI messages against the catalog, strictly, and names the component and prop at fault." },
  { name: "render", body: "Draws a component or an A2UI surface to a PNG, light or dark, so the agent sees what it built." },
];

const SKILLS = "claude plugin marketplace add horizon-loop/horizon-ui\nclaude plugin install horizonui@horizonui";
const KIT = `import { messageSchema, systemPrompt, validate } from "@horizonloop/a2ui-agent";

// Any model with structured outputs: the prompt teaches the catalog, the schema shapes the answer.
const answer = await model.generate({ system: systemPrompt(), schema: messageSchema(), prompt });

const { ok, errors } = validate(answer);   // not ok: send the errors back for one repair turn`;

function Code({ code, language, label }: { code: string; language: Language; label: string }) {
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

/** /agents/: every way an agent works with HorizonUI, from one prompt to the MCP server, on one page. */
export function AgentsPage() {
  const [client, setClient] = useState(CLIENTS[0].id);
  const c = CLIENTS.find((x) => x.id === client) ?? CLIENTS[0];
  return (
    <SiteChrome page="agents">
      {() => (
        <main className="ag-page">
          <header className="wrap ag-hero">
            <p className="eyebrow">For agents</p>
            <h1 className="display h1">Built to be <span className="dim">built with.</span></h1>
            <p className="lede">
              Coding agents read HorizonUI's real API, follow its rules and check their work against it. Agents that answer
              with UI send A2UI surfaces that validate before they render.
            </p>
          </header>

          <section className="wrap sect ag-sect">
            <div className="ag-head"><span className="ag-n">01</span><div><h2 className="ag-h2">Hand it to your agent</h2>
              <p>Paste this into Claude Code, Codex, Cursor or any coding agent, in your project. It reads the guide, finds your framework, asks when it can't tell, installs and checks.</p></div></div>
            <Code code={AGENT_PROMPT} language="plain" label="the prompt" />
          </section>

          <section className="wrap sect ag-sect">
            <div className="ag-head"><span className="ag-n">02</span><div><h2 className="ag-h2">Let it read the docs</h2>
              <p>Plain files an agent fetches, generated from the source on every release, so they never drift from the code.</p></div></div>
            <ul className="ag-files">
              {READ.map((r) => (
                <li key={r.path}><a className="mono" href={`${SITE}${r.path}`}>{r.path}</a><span>{r.body}</span></li>
              ))}
            </ul>
          </section>

          <section className="wrap sect ag-sect">
            <div className="ag-head"><span className="ag-n">03</span><div><h2 className="ag-h2">Give it the skills</h2>
              <p>Two skills, as one plugin: <b>horizonui</b> for building with the components, materials and tokens, and <b>horizonui-a2ui</b> for generative UI. Other agents copy the <code>skills/</code> folders into their skills directory.</p></div></div>
            <Code code={SKILLS} language="bash" label="the plugin install" />
          </section>

          <section className="wrap sect ag-sect">
            <div className="ag-head"><span className="ag-n">04</span><div><h2 className="ag-h2">Give it tools</h2>
              <p>The MCP server bundles the docs and the catalog for the release it ships with, and works offline.</p></div></div>
            <div className="ag-mcp">
              <div className="ag-mcp-head">
                <SegmentedControl aria-label="Client" value={client} onValueChange={setClient} options={CLIENTS.map((x) => ({ value: x.id, label: x.label }))} />
                <span className="mono">{c.file}</span>
              </div>
              <Code code={c.code} language={c.language} label={`the ${c.label} config`} />
            </div>
            <ul className="ag-tools">
              {TOOLS.map((t) => <li key={t.name}><b className="mono">{t.name}</b><span>{t.body}</span></li>)}
            </ul>
          </section>

          <section className="wrap sect ag-sect">
            <div className="ag-head"><span className="ag-n">05</span><div><h2 className="ag-h2">Answer in HorizonUI</h2>
              <p>For agents that reply with UI: a system prompt, a JSON Schema for structured outputs and a validator, all generated from the <a href={siteHref("agents", "catalog")}>A2UI catalog</a>. <a href={siteHref("agents", "a2ui")}>See agents generate UI</a>.</p></div></div>
            <Code code="npm i @horizonloop/a2ui-agent" language="bash" label="the kit install" />
            <Code code={KIT} language="typescript" label="the kit example" />
          </section>
        </main>
      )}
    </SiteChrome>
  );
}
