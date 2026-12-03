import { useEffect, useState } from "react";
import { SiteChrome, siteHref } from "../shared/Chrome";

/** One model's summary in results.json (scripts/a2ui-bench/run.ts writes it; the page only reads it). */
interface ModelResult {
  id: string;
  label: string;
  provider: string;
  endpoint?: string;
  weights?: string | null;
  billing?: "api" | "subscription" | "self-hosted";
  /** The upstream providers that served this model's answers, when a router reports them. */
  servedBy?: string[];
  tier: string;
  openWeight: boolean;
  mode: string;
  schemaFallback: boolean;
  runs: number;
  firstTryRate: number;
  validRate: number;
  medianLatencyMs: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  costUsd: number | null;
  coverage: { used: number; of: number; rate: number };
  expectHit: number;
}
interface Row { model: string; kind: string; firstTry: { valid: boolean }; repair?: { valid: boolean } }
interface Results {
  date: string;
  dryRun: boolean;
  method: { summary: string; anthropic?: string; openaiCodex?: string; openaiCompatible?: string; google?: string; cerebras?: string; openrouter?: string };
  versions: { kit: string; protocol: string; systemPromptTokens: number };
  kinds: string[];
  prompts: { id: string }[];
  models: ModelResult[];
  rows: Row[];
}

/** results.json is our own file, published with the site; check the fields the page reads before trusting it. */
function isResults(v: unknown): v is Results {
  return typeof v === "object" && v !== null && "models" in v && Array.isArray(v.models) && "rows" in v && Array.isArray(v.rows)
    && "kinds" in v && Array.isArray(v.kinds);
}

/** Where a model ran, in readers' words: the lab's API, or our own GPU box for open-weight models. */
const where = (m: ModelResult) =>
  m.provider === "anthropic" ? "Anthropic API"
    : m.provider === "openai-codex" ? "OpenAI, through a ChatGPT subscription"
      : m.provider === "google" ? "Google Gemini API"
        : m.endpoint === "cerebras" ? `${m.weights ?? "open weights"} · Cerebras API`
          : m.endpoint === "openrouter" ? `${m.weights ? `${m.weights} · ` : ""}through OpenRouter${servedBy(m.servedBy)}`
            : m.endpoint === "titan" ? `${m.weights ?? "open weights"} · self-hosted (vLLM, 2× RTX 3090)` : m.provider;
/** OpenRouter spreads a model over many providers; name the first few. */
const servedBy = (list: string[] | undefined) =>
  !list?.length ? "" : ` (${list.slice(0, 3).join(", ")}${list.length > 3 ? ` +${list.length - 3} more` : ""})`;
/** Cost per answer, or how the answers were paid for when there is no per-token price. */
const cost = (m: ModelResult) =>
  m.billing === "subscription" ? "subscription" : m.billing === "self-hosted" || m.costUsd === null ? "self-hosted" : usd(m.runs ? m.costUsd / m.runs : 0);
const pct = (n: number) => `${Math.round(n * 100)}%`;
const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const usd = (n: number) => (n === 0 ? "free" : n < 0.01 ? "<$0.01" : `$${n.toFixed(2)}`);

/** A share as a bar in the table cell, the number beside it. */
function Bar({ value }: { value: number }) {
  return (
    <span className="bn-bar">
      <span className="bn-track"><span className="bn-fill" style={{ width: pct(value) }} /></span>
      <b>{pct(value)}</b>
    </span>
  );
}

/** /a2ui/bench/: how well models write A2UI for the HorizonUI catalog with @horizonloop/a2ui-agent's prompt and schema. */
export function Bench() {
  const [data, setData] = useState<Results | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetch("results.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: unknown) => (isResults(j) ? setData(j) : setFailed(true)))
      .catch(() => setFailed(true));
  }, []);
  const models = data ? [...data.models].sort((a, b) => b.validRate - a.validRate || b.firstTryRate - a.firstTryRate) : [];
  const byKind = (m: string, kind: string) => {
    const rows = data?.rows.filter((r) => r.model === m && r.kind === kind) ?? [];
    return rows.length ? rows.filter((r) => r.firstTry.valid || r.repair?.valid).length / rows.length : 0;
  };
  return (
    <SiteChrome page="bench">
      {() => (
        <main className="bn-page">
          <header className="wrap bn-hero">
            <p className="eyebrow">A2UI benchmark</p>
            <h1 className="display h1">Which models <span className="dim">speak HorizonUI?</span></h1>
            <p className="lede">
              {data ? `${data.prompts.length} prompts` : "Prompts"} an agent console gets every day, answered as A2UI surfaces with the
              system prompt and JSON Schema from <code>@horizonloop/a2ui-agent</code>, then checked strictly against the catalog.
            </p>
          </header>

          <section className="wrap sect">
            {failed && <p className="bn-note">No results published yet.</p>}
            {data && (
              <>
                {data.dryRun && <p className="bn-note">These are dry-run numbers: our own scenarios replayed through the scoring, no model called.</p>}
                <div className="bn-table" role="region" aria-label="Results per model" tabIndex={0}>
                  <table>
                    <thead>
                      <tr><th>Model</th><th>Valid, first try</th><th>Valid after one repair</th><th>Catalog used</th><th>Median time</th><th>Cost per answer</th></tr>
                    </thead>
                    <tbody>
                      {models.map((m) => (
                        <tr key={m.id}>
                          <td><b>{m.label}</b><span>{where(m)}{m.schemaFallback ? " · schema in prompt" : ""}</span></td>
                          <td><Bar value={m.firstTryRate} /></td>
                          <td><Bar value={m.validRate} /></td>
                          <td className="mono">{m.coverage.used} of {m.coverage.of}</td>
                          <td className="mono">{secs(m.medianLatencyMs)}</td>
                          <td className="mono">{cost(m)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <h2 className="bn-h2">By kind of answer</h2>
                <div className="bn-table" role="region" aria-label="Valid answers by kind" tabIndex={0}>
                  <table>
                    <thead><tr><th>Model</th>{data.kinds.map((k) => <th key={k}>{k}</th>)}</tr></thead>
                    <tbody>
                      {models.map((m) => (
                        <tr key={m.id}><td><b>{m.label}</b></td>{data.kinds.map((k) => <td key={k} className="mono">{pct(byKind(m.id, k))}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <h2 className="bn-h2">Method</h2>
                <p className="bn-method">{data.method.summary}</p>
                {[data.method.anthropic, data.method.openaiCodex, data.method.google, data.method.cerebras, data.method.openrouter, data.method.openaiCompatible].filter(Boolean).map((t) => <p key={t} className="bn-method">{t}</p>)}
                <p className="bn-meta mono">
                  {data.date} · kit {data.versions.kit} · A2UI {data.versions.protocol} · system prompt ≈ {data.versions.systemPromptTokens.toLocaleString("en")} tokens ·{" "}
                  <a href="results.json">results.json</a> · <a href="https://github.com/horizon-loop/horizon-ui/tree/main/scripts/a2ui-bench">prompts and harness</a> ·{" "}
                  <a href={siteHref("bench", "a2ui")}>A2UI page</a>
                </p>
              </>
            )}
          </section>
        </main>
      )}
    </SiteChrome>
  );
}
