import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Accordion, Icons, SegmentedControl } from "@horizonloop/ui";
import { GitHubMark, SiteChrome, siteHref } from "../shared/Chrome";
import { AGENT_PROMPT, A2UI_PROMPT } from "../shared/snippets";
import { CLIENTS, Code, SKILLS, TOOLS } from "../agents/parts";
import { AgentReplay } from "./AgentReplay";
import { McpAppHost } from "./McpAppHost";

/* /a2ui/agents/: Agent Integrations. HorizonUI meets agents two ways: coding agents build with it, and your own agents
 * reply in it (A2UI). Each way lists what it supports; each integration opens for its steps. The two examples follow,
 * each with its code and running live; the hero links straight to them. */

const REPO = "https://github.com/horizon-loop/horizon-ui";

/** The kit's calls per provider: the prompt, the schema the provider can enforce, and the check. */
const KIT: { id: string; label: string; code: string }[] = [
  { id: "anthropic", label: "Claude", code: `import Anthropic from "@anthropic-ai/sdk";
import { systemPrompt, compactSchema, fromCompact, validate } from "@horizonloop/a2ui-agent";

const res = await new Anthropic().messages.create({
  model, max_tokens: 8000,
  system: systemPrompt({ encoding: "compact" }),
  messages: [{ role: "user", content: "Ask me before the migration runs" }],
  output_config: { format: { type: "json_schema", schema: compactSchema() } },
});
const messages = fromCompact(JSON.parse(res.content[0].text));
const { ok, errors } = validate(messages);   // repair once with errors if !ok` },
  { id: "openai", label: "OpenAI", code: `import OpenAI from "openai";
import { systemPrompt, compactSchema, fromCompact, validate } from "@horizonloop/a2ui-agent";

const res = await new OpenAI().responses.create({
  model,
  instructions: systemPrompt({ encoding: "compact" }),
  input: "Ask me before the migration runs",
  text: { format: { type: "json_schema", name: "a2ui_messages", strict: true, schema: compactSchema() } },
});
const messages = fromCompact(JSON.parse(res.output_text));
const { ok, errors } = validate(messages);` },
  { id: "gemini", label: "Gemini", code: `import { GoogleGenAI } from "@google/genai";
import { systemPrompt, compactSchema, fromCompact, validate } from "@horizonloop/a2ui-agent";

const res = await new GoogleGenAI({}).models.generateContent({
  model,
  contents: "Ask me before the migration runs",
  config: {
    systemInstruction: systemPrompt({ encoding: "compact" }),
    responseMimeType: "application/json",
    responseJsonSchema: compactSchema(),
  },
});
const messages = fromCompact(JSON.parse(res.text));
const { ok, errors } = validate(messages);` },
  { id: "open", label: "Open models", code: `// Any OpenAI-compatible server (vLLM, LM Studio, a gateway): the full strict schema
// suits smaller models better than the compact one.
import { systemPrompt, strictSchema, fromStrict, validate } from "@horizonloop/a2ui-agent";

const res = await fetch(\`\${baseUrl}/chat/completions\`, { method: "POST", headers, body: JSON.stringify({
  model,
  messages: [{ role: "system", content: systemPrompt({ encoding: "strict" }) },
             { role: "user", content: "Ask me before the migration runs" }],
  response_format: { type: "json_schema", json_schema: { name: "a2ui_messages", strict: true, schema: strictSchema() } },
}) });
const messages = fromStrict(JSON.parse((await res.json()).choices[0].message.content));
const { ok, errors } = validate(messages);` },
];

interface BenchModel { label: string; firstTryRate: number; validRate: number }
/** "a, b and c". */
const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

/** The benchmark's headline, read from its published results. */
function useBenchHeadline() {
  const [models, setModels] = useState<BenchModel[]>();
  useEffect(() => {
    fetch("../bench/results.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: { models?: BenchModel[] }) => setModels(j.models ?? []))
      .catch(() => setModels([]));
  }, []);
  if (!models?.length) return undefined;
  const firstTry = models.filter((m) => m.firstTryRate === 1);
  // Models that reach every answer valid only with the repair turn, best first try first.
  const repaired = models.filter((m) => m.validRate === 1 && m.firstTryRate < 1).sort((a, b) => b.firstTryRate - a.firstTryRate);
  return { firstTry, repaired };
}

/** The kit's call per provider, in tabs. */
function KitCode() {
  const [tab, setTab] = useState(KIT[0].id);
  const code = KIT.find((k) => k.id === tab)?.code ?? "";
  return (
    <div className="as-kittabs">
      <SegmentedControl aria-label="Provider" size="sm" value={tab} onValueChange={setTab} options={KIT.map((k) => ({ value: k.id, label: k.label }))} />
      <Code code={code} language="typescript" label={`the ${KIT.find((k) => k.id === tab)?.label} example`} />
    </div>
  );
}

const EXAMPLE_RUN = `git clone https://github.com/horizon-loop/horizon-ui && cd horizon-ui && npm i
cd examples/a2ui-agent
ANTHROPIC_API_KEY=... A2UI_MODEL=<model> npm start -- "Summarize the last run"`;
const APP_BUILD = "cd horizon-ui/examples/a2ui-mcp-app && npm i && npm run build";
const APP_CONFIG = `{
  "mcpServers": {
    "horizonui-app": { "command": "npx", "args": ["tsx", "<path>/examples/a2ui-mcp-app/src/server.ts"] }
  }
}`;

function McpClients() {
  const [client, setClient] = useState(CLIENTS[0].id);
  const c = CLIENTS.find((x) => x.id === client) ?? CLIENTS[0];
  return (
    <>
      <div className="as-clienthead">
        <SegmentedControl aria-label="Client" size="sm" value={client} onValueChange={setClient} options={CLIENTS.map((x) => ({ value: x.id, label: x.label }))} />
        <span className="mono">{c.file}</span>
      </div>
      <Code code={c.code} language={c.language} label={`the ${c.label} config`} />
    </>
  );
}

/** One integration: what it is and works with, shown closed; how to add it, inside. */
interface Integration { id: string; name: string; works: string; what: ReactNode; how: ReactNode }

const CODING: Integration[] = [
  { id: "prompt", name: "Install prompt", works: "Any coding agent", what: "One prompt: the agent reads install.md, finds your framework, installs HorizonUI and checks one component.",
    how: <><p>Paste it into your coding agent, in your project.</p><Code code={AGENT_PROMPT} language="plain" label="the install prompt" /></> },
  { id: "mcp", name: "MCP server · @horizonloop/mcp", works: "Claude Code, Codex, Cursor, VS Code", what: "Docs, install steps and tokens inside the agent; checks A2UI and renders components to PNG. Offline, matched to its release.",
    how: <><p>Add it to your agent. It runs with <code>npx</code>, nothing to install.</p><McpClients /><ul className="as-tools">{TOOLS.map((t) => <li key={t.name}><b className="mono">{t.name}</b><span>{t.body}</span></li>)}</ul></> },
  { id: "skills", name: "Skills · horizonui, horizonui-a2ui", works: "Claude Code; other agents copy the folders", what: "Teach the agent HorizonUI: which component for what, the tokens and rules, and A2UI for generative UI.",
    how: <><p>Install the plugin. Other agents copy <code>plugins/horizonui/skills/</code> into their skills directory.</p><Code code={SKILLS} language="bash" label="the plugin install" /></> },
  { id: "docs", name: "Docs for agents · llms.txt", works: "Any agent that reads the web", what: "An index, a Markdown page per component and everything in one file, generated from the source.",
    how: <ul className="as-links">{["llms.txt", "llms-full.txt", "docs/components/button.md", "docs/components.json", "install.md"].map((f) => <li key={f}><a className="mono" href={`/${f}`}>{f}</a></li>)}</ul> },
];

const A2UI: Integration[] = [
  { id: "kit", name: "Agent kit · @horizonloop/a2ui-agent", works: "Claude, OpenAI, Gemini, open models", what: "The system prompt, a JSON Schema the model's provider enforces, and the renderer's checks for one repair turn.",
    how: <><p>Install it in your agent's project, then call your model with the prompt and schema.</p><Code code="npm i @horizonloop/a2ui-agent" language="bash" label="the kit install" /><KitCode /></> },
  { id: "renderers", name: "Renderers", works: "React, Compose, SwiftUI, GPUI, zgx", what: "Your app draws the agent's messages with HorizonUI on its platform, and sends the user's actions back.",
    how: <><p>On the web:</p><Code code={"npm i @horizonloop/a2ui"} language="bash" label="the React renderer install" /><p>Native: <code>horizon-compose-a2ui</code> (Compose), <code>HorizonA2UI</code> (SwiftUI), <code>horizon-a2ui</code> (GPUI), <code>horizon.a2ui</code> (zgx). Setup per platform is in <a href="/install.md">install.md</a>.</p></> },
  { id: "prompt-a2ui", name: "A2UI prompt", works: "Any coding agent", what: "One prompt that wires your agent and client to answer with HorizonUI.",
    how: <><p>Paste it into your coding agent, in your agent's project.</p><Code code={A2UI_PROMPT} language="plain" label="the A2UI prompt" /></> },
];

/** One example: what it is and works with, its code on GitHub and how to run it, then the example itself, live. */
function Example({ id, name, what, works, path, children, demo }: { id: string; name: string; what: string; works: string[]; path: string; children: ReactNode; demo: ReactNode }) {
  return (
    <article className="as-example" id={id}>
      <div className="as-exhead">
        <div className="as-exintro">
          <h3>{name}</h3>
          <p>{what}</p>
          <ul className="as-exworks">{works.map((w) => <li key={w}>{w}</li>)}</ul>
          <a className="pill pill-key hz-key hz-focus-ring" href={`${REPO}/tree/main/${path}`}><GitHubMark />{path}</a>
        </div>
        <div className="as-exrun">{children}</div>
      </div>
      {demo}
    </article>
  );
}

/** A group of integrations: closed, each row says what it is and what it works with; open, how to add it. */
function Integrations({ items }: { items: Integration[] }) {
  return (
    <Accordion
      variant="card"
      className="as-acc"
      items={items.map((i) => ({
        value: i.id,
        title: i.name,
        meta: i.works,
        content: <div className="as-how"><p className="as-whatline">{i.what}</p>{i.how}</div>,
      }))}
    />
  );
}

export function AgentSidePage() {
  const bench = useBenchHeadline();
  return (
    <SiteChrome page="agent-side">
      {(theme) => (
        <main className="as-page">
          <header className="wrap as-hero">
            <p className="eyebrow">HorizonUI for agents</p>
            <h1 className="display h1">Agent Integrations</h1>
            <p className="lede">Two ways in: coding agents build your UI with HorizonUI, and your own agent replies in it. Pick an integration and open it for the steps, or start from the two examples, running live on this page.</p>
            <div className="ctas">
              <a className="pill bg-hz-ink-fill text-hz-on-ink shadow-hz-fill hz-focus-ring" href="#examples">See the examples<Icons.ArrowRight aria-hidden="true" /></a>
              <a className="pill pill-key hz-key hz-focus-ring" href="#build">Coding agents</a>
              <a className="pill pill-key hz-key hz-focus-ring" href="#reply">Your agent</a>
            </div>
          </header>

          <section className="wrap sect" id="build">
            <div className="as-grouphead">
              <h2 className="display h2">Coding agents <span className="dim">build with HorizonUI.</span></h2>
              <p>Works with Claude Code, Codex, Cursor, VS Code and any agent that reads the web.</p>
            </div>
            <Integrations items={CODING} />
          </section>

          <section className="wrap sect" id="reply">
            <div className="as-grouphead">
              <h2 className="display h2">Your agent <span className="dim">replies in HorizonUI.</span></h2>
              <p>Through A2UI 1.0: any model with structured outputs on the agent side, a HorizonUI renderer on the client.{bench && bench.firstTry.length > 0 && <> In the <a href={siteHref("agent-side", "bench")}>benchmark</a>, {list(bench.firstTry.map((m) => m.label))} reply with valid HorizonUI 40 of 40 on the first try.</>}</p>
            </div>
            <Integrations items={A2UI} />
          </section>

          <section className="wrap sect" id="examples">
            <div className="as-grouphead">
              <h2 className="display h2">Two examples, <span className="dim">running live.</span></h2>
              <p>Working code to start from, open source in the repo. Both run below on this page: the agent's recorded answers through the real parser, and the MCP App in a host, with this page as the host.</p>
            </div>
            <Example id="example-agent" name="Example agent" path="examples/a2ui-agent" demo={<AgentReplay theme={theme} />}
              what="A complete TypeScript agent that answers in HorizonUI: the catalog, the prompt, a streamed answer checked message by message."
              works={["TypeScript", "Claude or any OpenAI-compatible model", "Runs without a key"]}>
              <Code code={EXAMPLE_RUN} language="bash" label="the example agent's run" />
              <p className="as-exnote"><code>npm run dry-run</code> replays the recorded answers, no key needed.</p>
            </Example>
            <Example id="mcp-app" name="MCP App" path="examples/a2ui-mcp-app" demo={<McpAppHost theme={theme} />}
              what="An MCP server whose tools answer with HorizonUI surfaces, drawn in the host's chat; clicks come back as tool calls."
              works={["MCP Apps hosts", "Light and dark, from the host", "Every surface checked against the catalog"]}>
              <Code code={APP_BUILD} language="bash" label="the app build" />
              <Code code={APP_CONFIG} language="json" label="the host config" />
            </Example>
          </section>
        </main>
      )}
    </SiteChrome>
  );
}
