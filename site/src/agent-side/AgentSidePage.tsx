import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Icons, SegmentedControl } from "@horizonloop/ui";
import { SiteChrome, siteHref } from "../shared/Chrome";
import { CLIENTS, Code, SKILLS, TOOLS } from "../agents/parts";
import { AgentReplay } from "./AgentReplay";
import { McpAppHost } from "./McpAppHost";

/* /a2ui/agents/: the tools an agent uses to answer with HorizonUI. Each section says what the tool is and how to add it
 * to an agent; the example agent's recorded answers replay through the real parser and the example MCP App runs in a
 * host in the page. */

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

function Kit() {
  const [tab, setTab] = useState(KIT[0].id);
  const code = KIT.find((k) => k.id === tab)?.code ?? "";
  const bench = useBenchHeadline();
  return (
    <div className="as-kit">
      <div className="as-codecard">
        <SegmentedControl aria-label="Provider" size="sm" value={tab} onValueChange={setTab} options={KIT.map((k) => ({ value: k.id, label: k.label }))} />
        <pre className="as-code"><code>{code}</code></pre>
      </div>
      <a className="as-benchcard" href={siteHref("agent-side", "bench")}>
        <p className="as-label">A2UI benchmark</p>
        {bench ? (
          <>
            <b className="as-big">40 / 40</b>
            <p>valid HorizonUI surfaces on the first try from {list(bench.firstTry.map((m) => m.label))}. With one repair turn, {list(bench.repaired.map((m) => m.label))} get every answer valid too.</p>
          </>
        ) : <p>40 agent-console prompts, every answer checked against the catalog.</p>}
        <span className="as-more">See every model and answer <Icons.ArrowRight aria-hidden="true" /></span>
      </a>
    </div>
  );
}

/** The tools, in page order: the hero's chips and the section anchors. */
const TOOL_CHIPS: { id: string; name: string; kind: string }[] = [
  { id: "example-agent", name: "Example agent", kind: "start from" },
  { id: "mcp-app", name: "MCP App", kind: "surfaces in hosts" },
  { id: "kit", name: "@horizonloop/a2ui-agent", kind: "agent kit" },
  { id: "mcp", name: "@horizonloop/mcp", kind: "MCP server" },
  { id: "skill", name: "horizonui skills", kind: "for coding agents" },
];

const EXAMPLE_RUN = `git clone https://github.com/horizon-loop/horizon-ui && cd horizon-ui && npm i
cd examples/a2ui-agent
ANTHROPIC_API_KEY=... A2UI_MODEL=<model> npm start -- "Summarize the last run"`;
const APP_BUILD = "cd horizon-ui/examples/a2ui-mcp-app && npm i && npm run build";
const APP_CONFIG = `{
  "mcpServers": {
    "horizonui-app": { "command": "npx", "args": ["tsx", "<path>/examples/a2ui-mcp-app/src/server.ts"] }
  }
}`;

/** A section's head: the tool's kind and name, what it is, and how to add it to an agent. */
function ToolHead({ kind, title, what, add }: { kind: string; title: ReactNode; what: ReactNode; add?: ReactNode }) {
  return (
    <div className="as-toolhead">
      <div><p className="eyebrow">{kind}</p><h2 className="display h2">{title}</h2></div>
      <div className="as-what">
        <p><b>What it is.</b> {what}</p>
        {add && <div className="as-add"><p><b>Add it to an agent.</b></p>{add}</div>}
      </div>
    </div>
  );
}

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

export function AgentSidePage() {
  return (
    <SiteChrome page="agent-side">
      {(theme) => (
        <main className="as-page">
          <header className="wrap as-hero">
            <p className="eyebrow">A2UI · Agent tools</p>
            <h1 className="display h1">Tools that let agents <span className="dim">answer with UI.</span></h1>
            <p className="lede">HorizonUI is agentic-first: everything an agent needs to reply with its surfaces is one install away. The example agent and the MCP App run live below, from their own code.</p>
            <nav className="as-chips" aria-label="The tools">
              {TOOL_CHIPS.map((t) => (
                <a key={t.id} href={`#${t.id}`}><b>{t.name}</b><span>{t.kind}</span></a>
              ))}
            </nav>
          </header>

          <section className="wrap sect" id="example-agent">
            <ToolHead
              kind="Example agent"
              title={<>A streamed answer, <span className="dim">checked live.</span></>}
              what={<>A TypeScript agent on <code>@a2ui/agent</code>: it loads the HorizonUI catalog, prompts the model in A2UI Express and checks every message as the answer streams. Start your agent from it. Below, its recorded answers replay through the same parser.</>}
              add={<Code code={EXAMPLE_RUN} language="bash" label="the example agent's run" />}
            />
            <AgentReplay theme={theme} />
            <p className="as-source"><a href={`${REPO}/tree/main/examples/a2ui-agent`}>examples/a2ui-agent <Icons.ArrowUpRight aria-hidden="true" /></a></p>
          </section>

          <section className="wrap sect" id="mcp-app">
            <ToolHead
              kind="MCP App"
              title={<>Surfaces in any <span className="dim">MCP Apps host.</span></>}
              what="An MCP server whose tools answer with HorizonUI surfaces. The host draws them in the server's app, one HTML file with @horizonloop/a2ui, and the user's clicks come back to the server as tool calls. Below, this page is the host."
              add={<><Code code={APP_BUILD} language="bash" label="the app build" /><Code code={APP_CONFIG} language="json" label="the host config" /></>}
            />
            <McpAppHost theme={theme} />
            <p className="as-source"><a href={`${REPO}/tree/main/examples/a2ui-mcp-app`}>examples/a2ui-mcp-app <Icons.ArrowUpRight aria-hidden="true" /></a></p>
          </section>

          <section className="wrap sect" id="kit">
            <ToolHead
              kind="Agent kit"
              title={<>Your own agent, <span className="dim">any model.</span></>}
              what={<><code>@horizonloop/a2ui-agent</code>: the system prompt, a JSON Schema the model's provider enforces, and the renderer's own checks for one repair turn, all generated from the catalog.</>}
              add={<Code code="npm i @horizonloop/a2ui-agent" language="bash" label="the kit install" />}
            />
            <Kit />
          </section>

          <section className="wrap sect" id="mcp">
            <ToolHead
              kind="MCP server"
              title={<>HorizonUI inside <span className="dim">the coding agent.</span></>}
              what={<><code>@horizonloop/mcp</code> gives a coding agent the docs, install steps and tokens, checks A2UI messages and renders surfaces to PNG, offline and matched to its release.</>}
              add={<McpClients />}
            />
            <ul className="as-tools">
              {TOOLS.map((t) => <li key={t.name}><b className="mono">{t.name}</b><span>{t.body}</span></li>)}
            </ul>
          </section>

          <section className="wrap sect" id="skill">
            <ToolHead
              kind="Skills"
              title={<>For the coding agent <span className="dim">that builds it.</span></>}
              what={<>Two skills in one plugin: <b>horizonui</b> for building with the components and tokens, <b>horizonui-a2ui</b> for generative UI: which component for what, item metadata, the renderers per platform. Other agents copy the <code>skills/</code> folders into their skills directory.</>}
              add={<Code code={SKILLS} language="bash" label="the plugin install" />}
            />
            <div className="as-skilllinks">
              <a className="cat" href={`${REPO}/tree/main/skills`}><span className="top"><b>The skills</b><Icons.ArrowUpRight aria-hidden="true" /></span><p>skills/horizonui and skills/horizonui-a2ui: SKILL.md and their references.</p></a>
              <a className="cat" href={siteHref("agent-side", "agents")}><span className="top"><b>Everything for coding agents</b><Icons.ArrowRight aria-hidden="true" /></span><p>The install prompt, llms.txt, Markdown docs and the AGENTS.md block.</p></a>
            </div>
          </section>
        </main>
      )}
    </SiteChrome>
  );
}
