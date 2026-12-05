import { useState } from "react";
import { SegmentedControl } from "@horizonloop/ui";
import { SiteChrome, siteHref } from "../shared/Chrome";
import { AGENT_PROMPT } from "../shared/snippets";
import { CLIENTS, Code, SKILLS, TOOLS } from "./parts";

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

const KIT = `import { messageSchema, systemPrompt, validate } from "@horizonloop/a2ui-agent";

// Any model with structured outputs: the prompt teaches the catalog, the schema shapes the answer.
const answer = await model.generate({ system: systemPrompt(), schema: messageSchema(), prompt });

const { ok, errors } = validate(answer);   // not ok: send the errors back for one repair turn`;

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
              HorizonUI is agentic-first. Coding agents read its real API, follow its rules and check their work against it.
              Agents that answer with UI send A2UI surfaces that validate before they render.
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
              <p>Two skills, as one plugin: <b>horizonui</b> for building with the components, materials and tokens, and <b>horizonui-a2ui</b> for generative UI. Other agents copy the <code>plugins/horizonui/skills/</code> folders into their skills directory.</p></div></div>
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
