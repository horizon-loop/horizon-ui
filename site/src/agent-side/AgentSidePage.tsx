import { useEffect, useState } from "react";
import { Icons, SegmentedControl } from "@horizonloop/ui";
import { SiteChrome, siteHref } from "../shared/Chrome";
import { AgentReplay } from "./AgentReplay";
import { McpAppHost } from "./McpAppHost";

/* /a2ui/agents/: the agent side of A2UI. The example agent's recorded answers replay through the real parser, the
 * example MCP App runs in a host in the page, then the agent kit with the benchmark's headline, and the skill. */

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
  const perfect = models.filter((m) => m.firstTryRate === 1);
  const repaired = models.filter((m) => m.validRate === 1).length;
  return { count: models.length, perfect, repaired };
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
            <b className="as-big">{bench.perfect.length} of {bench.count}</b>
            <p>models write a valid HorizonUI surface for every one of 40 prompts on the first try ({bench.perfect.map((m) => m.label).join(", ")}); {bench.repaired} do after one repair turn.</p>
          </>
        ) : <p>40 agent-console prompts, every answer checked against the catalog.</p>}
        <span className="as-more">See every model and answer <Icons.ArrowRight aria-hidden="true" /></span>
      </a>
    </div>
  );
}

export function AgentSidePage() {
  return (
    <SiteChrome page="agent-side">
      {(theme) => (
        <main className="as-page">
          <header className="wrap as-hero">
            <p className="eyebrow">A2UI · Agent side</p>
            <h1 className="display h1">Build the agent side.</h1>
            <p className="lede">An agent that answers with HorizonUI surfaces: the example agent, the MCP App, the kit and the skill. Both examples run below, from their own code.</p>
            <div className="as-installs">
              <code className="mono">npm i @horizonloop/a2ui-agent</code>
              <code className="mono">npx -y @horizonloop/mcp</code>
            </div>
          </header>

          <section className="wrap sect" id="example-agent">
            <div className="head2">
              <div><p className="eyebrow">Example agent</p><h2 className="display h2">A streamed answer, <span className="dim">checked live.</span></h2></div>
              <p className="sub">examples/a2ui-agent loads the catalog into <code>@a2ui/agent</code>, prompts in A2UI Express and reads the model's answer as it streams. These are its recorded answers, replayed through the same parser.</p>
            </div>
            <AgentReplay theme={theme} />
            <p className="as-source"><a href={`${REPO}/tree/main/examples/a2ui-agent`}>examples/a2ui-agent <Icons.ArrowUpRight aria-hidden="true" /></a> · run it with a model: <code>ANTHROPIC_API_KEY=… npm start -- "Summarize the last run"</code></p>
          </section>

          <section className="wrap sect" id="mcp-app">
            <div className="head2">
              <div><p className="eyebrow">MCP App</p><h2 className="display h2">Surfaces in any <span className="dim">MCP Apps host.</span></h2></div>
              <p className="sub">An MCP server whose tools answer with A2UI; the host draws them in the server's app, one HTML file with @horizonloop/a2ui. This page is the host: approve or deny and watch the app call the server back.</p>
            </div>
            <McpAppHost theme={theme} />
            <p className="as-source"><a href={`${REPO}/tree/main/examples/a2ui-mcp-app`}>examples/a2ui-mcp-app <Icons.ArrowUpRight aria-hidden="true" /></a> · add it to a host as a stdio server: <code>npx tsx src/server.ts</code></p>
          </section>

          <section className="wrap sect" id="kit">
            <div className="head2">
              <div><p className="eyebrow">Agent kit</p><h2 className="display h2">Your own agent, <span className="dim">any model.</span></h2></div>
              <p className="sub"><code>@horizonloop/a2ui-agent</code>: the system prompt, a JSON Schema the provider enforces, and the renderer's own checks for one repair turn.</p>
            </div>
            <Kit />
          </section>

          <section className="wrap sect" id="skill">
            <div className="head2">
              <div><p className="eyebrow">Agent skill</p><h2 className="display h2">For the coding agent <span className="dim">that builds it.</span></h2></div>
              <p className="sub">The horizonui-a2ui skill teaches the catalog: which component for what, item metadata, the renderers per platform. The MCP server serves the same docs offline.</p>
            </div>
            <div className="as-skill">
              <pre className="as-code"><code>{`claude plugin marketplace add horizon-loop/horizon-ui
claude plugin install horizonui@horizonui`}</code></pre>
              <div className="as-skilllinks">
                <a className="cat" href={`${REPO}/tree/main/skills/horizonui-a2ui`}><span className="top"><b>The skill</b><Icons.ArrowUpRight aria-hidden="true" /></span><p>skills/horizonui-a2ui: SKILL.md and its references.</p></a>
                <a className="cat" href={siteHref("agent-side", "agents")}><span className="top"><b>For coding agents</b><Icons.ArrowRight aria-hidden="true" /></span><p>llms.txt, Markdown docs, the MCP server and AGENTS.md.</p></a>
              </div>
            </div>
          </section>
        </main>
      )}
    </SiteChrome>
  );
}
