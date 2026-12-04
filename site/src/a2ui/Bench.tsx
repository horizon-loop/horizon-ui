import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Icons } from "@horizonloop/ui";
import { SiteChrome, siteHref } from "../shared/Chrome";
import { Answers } from "../bench/Answers";
import { HBars, Heatmap, Legend, Scatter } from "../bench/charts";
import type { BarRow } from "../bench/charts";
import {
  BUCKETS, ROUTES, TITAN_COMPACT, costPerValid, isResults, kTok, names, pct, route, routeColor, secs, short, summarize, usd,
} from "../bench/data";
import type { ModelResult, Results, Summary } from "../bench/data";

const FIRST = "var(--color-hz-cat-1)";
const SECOND = "var(--color-hz-cat-4)";

/** A card in the chart grid: title, one line on how to read it, the chart, its legend. */
function Card({ title, note, wide, legend, children }: { title: string; note: ReactNode; wide?: boolean; legend?: ReactNode; children: ReactNode }) {
  return (
    <article className="bn-card" data-wide={wide || undefined}>
      <h3>{title}</h3>
      <p className="bn-cap">{note}</p>
      {children}
      {legend}
    </article>
  );
}

/** A model's row as first try (solid) plus what one repair added (light), out of its runs. */
const tryBars = (key: string, label: string, sub: string | undefined, first: number, valid: number, color = FIRST): BarRow => ({
  key, label, sub,
  bars: [{
    segs: [{ value: first, color, title: `${label}: ${first} valid on the first try` }, { value: valid - first, color, light: true, title: `${valid - first} more after one repair` }],
    text: <><tspan className="bn-fg">{first}</tspan>{valid > first ? ` → ${valid}` : ""}</>,
  }],
});
const TRY_LEGEND = <Legend items={[{ label: "Valid on the first try", color: FIRST }, { label: "Valid after one repair turn", color: FIRST, light: true }]} />;

function Headline({ data, s }: { data: Results; s: Summary }) {
  const n = data.prompts.length;
  const field = s.models.length;
  const firstPct = s.firstTry / data.rows.length, validPct = s.valid / data.rows.length;
  const cheap = s.cheapest;
  const t = s.titan;
  const findings: { ok: boolean; text: ReactNode }[] = [
    {
      ok: true,
      text: <><b>One repair turn lifts the field from {pct(firstPct)} to {pct(validPct)}.</b> Handed the validator's errors, models fixed {s.fixed} of their {s.failed} failed first tries.</>,
    },
    ...(cheap ? [{
      ok: true,
      text: <><b>Every answer valid costs {usd(costPerValid(cheap)!)} each.</b> {cheap.label} is the cheapest model to get all {cheap.runs} answers valid, {cheap.firstTryValid} of them on the first try.</>,
    }] : []),
    ...(t ? [{
      ok: true,
      text: <><b>A strict schema carries a small model.</b> {t.label} scores {t.firstTryValid} first try and {t.valid} after repair with the full catalog schema enforced, against {TITAN_COMPACT.firstTry} and {TITAN_COMPACT.valid} with the compact one.</>,
    }] : []),
    {
      ok: false,
      text: <><b>Most failures are not about the catalog.</b> {s.bucketTotals.cut + s.bucketTotals.json} of {s.failed} failed first tries were cut off or not JSON; only {s.bucketTotals.prop + s.bucketTotals.component} got a component or a prop wrong.</>,
    },
  ];
  const stats: [string, string][] = [
    [String(field), "models"],
    [data.rows.length.toLocaleString("en"), "answers checked"],
    [pct(firstPct), "valid on the first try"],
    [pct(validPct), "valid after one repair"],
  ];
  return (
    <section id="headline" className="wrap sect">
      <div className="bn-headline">
        <div>
          <p className="eyebrow">{n} prompts · {field} models · strict validation</p>
          <h2 className="display bn-claim">
            {s.perfectFirst.length
              ? <>{names(s.perfectFirst.map((m) => m.label))} write valid A2UI <span className="bn-hi">{n} of {n}</span> on the first try.</>
              : <>{s.models[0].label} leads with <span className="bn-hi">{s.models[0].firstTryValid} of {n}</span> valid on the first try.</>}
          </h2>
          <ul className="bn-finds">
            {findings.map((f, i) => (
              <li key={i}><span className="bn-mark" data-ok={f.ok || undefined}>{f.ok ? <Icons.Check /> : <Icons.Warning />}</span><p>{f.text}</p></li>
            ))}
          </ul>
        </div>
        <aside className="bn-aside">
          <p>Same {n} prompts.<br />One repair turn.<br />The renderer's own checks.</p>
          <span className="mono">{data.date} · kit {data.versions.kit}</span>
        </aside>
      </div>
      <dl className="bn-stats">
        {stats.map(([v, k]) => <div key={k}><dd>{v}</dd><dt>{k}</dt></div>)}
      </dl>
    </section>
  );
}

function Charts({ data, s }: { data: Results; s: Summary }) {
  const { models } = s;
  const runs = Math.max(...models.map((m) => m.runs));
  const priced = models.map(costPerValid).filter((c): c is number => c !== null);
  const routeLegend = <Legend items={ROUTES.filter((r) => models.some((m) => route(m) === r.id)).map((r) => ({ label: r.label, color: r.color, dot: true }))} />;
  const failing = models.filter((m) => m.firstTryValid < m.runs).sort((a, b) => a.firstTryValid - b.firstTryValid);
  const t = s.titan, twin = s.cerebrasTwin;
  const strictKb = data.versions.strictSchemaBytes, compactKb = data.versions.compactSchemaBytes;
  return (
    <section id="charts" className="wrap sect">
      <p className="eyebrow">The results</p>
      <h2 className="display bn-h2">Every model, every prompt</h2>
      <div className="bn-grid">
        <Card wide title="Leaderboard" note={`Valid answers out of ${runs}: on the first try, then after one repair turn with the validator's errors. Best first.`} legend={TRY_LEGEND}>
          <HBars label={`Valid answers per model out of ${runs}, first try and after one repair`} max={runs} ticks={[0, 10, 20, 30, 40].filter((v) => v <= runs)} labelW={240} track
            rows={models.map((m) => tryBars(m.id, m.label, short(m), m.firstTryValid, m.valid))} />
        </Card>

        <Card wide title="Cost against quality" note="Dollars per valid answer (log scale) against the share valid after repair. Subscription and self-hosted models have no per-token price; they stand in their own lane." legend={routeLegend}>
          <Scatter label="Cost per valid answer against share valid after repair, per model" lane="no per-token price"
            x={{ min: Math.min(0.001, ...priced) , max: Math.max(0.2, ...priced), ticks: [0.001, 0.003, 0.01, 0.03, 0.1], fmt: (v) => `$${v}`, log: true, title: "cost per valid answer" }}
            y={{ min: 0.6, max: 1, ticks: [0.6, 0.7, 0.8, 0.9, 1], fmt: pct, title: "valid after repair" }}
            points={models.map((m) => {
              const c = costPerValid(m);
              return { key: m.id, label: m.label, x: c, y: m.validRate, color: routeColor(m), title: `${m.label}: ${pct(m.validRate)} valid, ${c === null ? (m.billing ?? "no price") : `${usd(c)} per valid answer`}` };
            })} />
        </Card>

        <Card title="Speed against quality" note="Median seconds to the first answer (log scale) against the share valid on the first try." legend={routeLegend}>
          <Scatter label="Median first-answer time against first-try valid share, per model"
            x={{ min: 1, max: 100, ticks: [1, 3, 10, 30, 100], fmt: (v) => `${v} s`, log: true, title: "median time to the first answer" }}
            y={{ min: 0.2, max: 1, ticks: [0.25, 0.5, 0.75, 1], fmt: pct, title: "valid first try" }}
            points={models.map((m) => ({ key: m.id, label: m.label, x: Math.max(1, m.medianLatencyMs / 1000), y: m.firstTryRate, color: routeColor(m), title: `${m.label}: ${secs(m.medianLatencyMs)} median, ${pct(m.firstTryRate)} first try` }))} />
        </Card>

        <Card title="By kind of answer" note="Share valid after repair, per model and kind of prompt; the field's average last.">
          <Heatmap label="Share valid after repair per model and kind of prompt" color="var(--color-hz-cat-6)" cols={data.kinds}
            rows={[
              ...models.map((m) => ({ key: m.id, label: m.label, cells: data.kinds.map((k) => s.byKind(m.id, k)) })),
              { key: "all", label: "All models", strong: true, cells: data.kinds.map((k) => s.byKind(null, k)) },
            ]} />
        </Card>

        <Card wide title="Why first tries fail" note={`Each of the ${s.failed} invalid first tries, by its validator errors. Models with every first try valid are left out.`}
          legend={<Legend items={BUCKETS.filter((b) => s.bucketTotals[b.id]).map((b) => ({ label: `${b.label} ${s.bucketTotals[b.id]}`, color: b.color }))} />}>
          <HBars label="Invalid first tries per model, by cause" max={Math.max(...failing.map((m) => m.runs - m.firstTryValid))} labelW={200} ticks={[0, 10, 20, 30].filter((v) => failing.some((m) => m.runs - m.firstTryValid >= v))}
            rows={failing.map((m) => {
              const f = s.failures.get(m.id)!;
              return { key: m.id, label: m.label, bars: [{ segs: BUCKETS.map((b) => ({ value: f[b.id], color: b.color, title: `${b.label}: ${f[b.id]}` })), text: String(m.runs - m.firstTryValid) }] };
            })} />
        </Card>

        <Card title="Catalog coverage" note={`How many of the catalog's ${s.catalogSize} components each model used across its valid answers. Together they used ${s.componentsUsed}.`}>
          <HBars label={`Catalog components used per model, of ${s.catalogSize}`} max={s.catalogSize} ticks={[0, 20, 40, s.catalogSize]} labelW={170} track barH={8}
            rows={[...models].sort((a, b) => b.coverage.used - a.coverage.used).map((m) => ({
              key: m.id, label: m.label, bars: [{ segs: [{ value: m.coverage.used, color: "var(--color-hz-cat-2)" }], text: String(m.coverage.used) }],
            }))} />
        </Card>

        <Card title="The components answers reach for" note={`The ${s.topComponents.length} most used components: how many of the ${s.valid} valid answers use each.`}>
          <HBars label="Most used components across valid answers" max={s.valid} ticks={[0, 200, 400, 600].filter((v) => v <= s.valid)} labelW={130} track
            rows={s.topComponents.map(([c, n]) => ({ key: c, label: c, bars: [{ segs: [{ value: n, color: "var(--color-hz-cat-7)" }], text: String(n) }] }))} />
        </Card>

        <Card wide title="Tokens per answer" note={`Average input and output tokens on the first try. Input is the ${kTok(data.versions.systemPromptTokens)}-token system prompt plus the prompt, in each model's own tokenizer; output includes reasoning.`}
          legend={<Legend items={[{ label: "Input", color: FIRST }, { label: "Output", color: SECOND }]} />}>
          <HBars label="Average input and output tokens per model" max={Math.max(...models.map((m) => Math.max(m.avgInputTokens, m.avgOutputTokens)))} labelW={170} barH={7}
            ticks={[0, 10_000, 20_000, 30_000].filter((v) => v <= Math.max(...models.map((m) => m.avgInputTokens)))} tick={(v) => (v ? `${v / 1000}k` : "0")}
            rows={[...models].sort((a, b) => b.avgInputTokens + b.avgOutputTokens - a.avgInputTokens - a.avgOutputTokens).map((m: ModelResult) => ({
              key: m.id, label: m.label,
              bars: [
                { segs: [{ value: m.avgInputTokens, color: FIRST }], text: kTok(m.avgInputTokens) },
                { segs: [{ value: m.avgOutputTokens, color: SECOND }], text: kTok(m.avgOutputTokens) },
              ],
            }))} />
        </Card>

        {t && (
          <Card title="Second lane: the schema" legend={TRY_LEGEND}
            note={<>The same weights on our own box ({short(t)}), with the full catalog schema enforced{strictKb ? ` (${Math.round(strictKb / 1000)} kB)` : ""} and with the compact one{compactKb ? ` (${(compactKb / 1000).toFixed(1)} kB, props as JSON text)` : ""}. Constrained decoding does the typing a small model cannot.</>}>
            <HBars label={`${t.label}: full strict schema against the compact schema`} max={runs} ticks={[0, 10, 20, 30, 40]} labelW={170} track
              rows={[
                tryBars("strict", "Full strict schema", secs(t.medianLatencyMs), t.firstTryValid, t.valid),
                tryBars("compact", "Compact schema", secs(TITAN_COMPACT.medianLatencyMs), TITAN_COMPACT.firstTry, TITAN_COMPACT.valid),
              ]} />
          </Card>
        )}
        {t && twin && (
          <Card title="Second lane: where it runs" legend={TRY_LEGEND}
            note={<>{t.weights} with the compact schema on Cerebras (unquantized) and on our two RTX 3090s (INT4). Same prompts, same schema: precision and serving move first tries from {TITAN_COMPACT.firstTry} to {twin.firstTryValid}.</>}>
            <HBars label="The same open weights on Cerebras and self-hosted INT4, compact schema" max={runs} ticks={[0, 10, 20, 30, 40]} labelW={170} track
              rows={[
                tryBars("cerebras", "Cerebras, unquantized", `${secs(twin.medianLatencyMs)} median`, twin.firstTryValid, twin.valid),
                tryBars("titan", "Self-hosted, INT4", `${secs(TITAN_COMPACT.medianLatencyMs)} median`, TITAN_COMPACT.firstTry, TITAN_COMPACT.valid),
              ]} />
          </Card>
        )}
      </div>
    </section>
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
  const s = useMemo(() => (data ? summarize(data) : null), [data]);
  return (
    <SiteChrome page="bench">
      {(theme) => (
        <main className="bn-page">
          <header className="wrap bn-hero">
            <p className="eyebrow">A2UI benchmark</p>
            <h1 className="display h1">
              {s && data
                ? <>{s.allValid.length} of {s.models.length} models <span className="dim">end with every answer valid.</span></>
                : <>Which models <span className="dim">speak HorizonUI?</span></>}
            </h1>
            <p className="lede">
              {data ? `${data.prompts.length} prompts` : "Prompts"} an agent console gets every day, answered as A2UI surfaces with the
              system prompt and JSON Schema from <code>@horizonloop/a2ui-agent</code>, checked strictly against the catalog, with one
              repair turn for answers that fail.
            </p>
          </header>

          {failed && <p className="wrap sect bn-note">No results published yet.</p>}
          {data?.dryRun && <p className="wrap sect bn-note">These are dry-run numbers: our own scenarios replayed through the scoring, no model called.</p>}
          {data && s && (
            <>
              <Headline data={data} s={s} />
              <Charts data={data} s={s} />
              <section id="answers" className="wrap sect">
                <p className="eyebrow">Every answer</p>
                <h2 className="display bn-h2">Read the answers</h2>
                <p className="bn-intro">Pick a prompt and two models. Each valid answer is drawn live by <code>@horizonloop/a2ui</code>, exactly as the model sent it; invalid ones show the validator's errors.</p>
                <Answers data={data} ranked={s.models} theme={theme} />
              </section>
              <section id="method" className="wrap sect">
                <p className="eyebrow">Method</p>
                <h2 className="display bn-h2">How it was run</h2>
                <div className="bn-method">
                  <p>{data.method.summary}</p>
                  {[data.method.anthropic, data.method.openaiCodex, data.method.google, data.method.cerebras, data.method.openrouter, data.method.openaiCompatible]
                    .filter(Boolean).map((p) => <p key={p}>{p}</p>)}
                </div>
                <div className="bn-downloads">
                  <a className="pill bn-dl" href="results.json" download><Icons.Download />results.json</a>
                  <a className="pill bn-dl" href="https://github.com/horizon-loop/horizon-ui/tree/main/scripts/a2ui-bench"><Icons.ExternalLink />Prompts and harness</a>
                  <a className="pill bn-dl" href={siteHref("bench", "a2ui")}><Icons.ArrowUpRight />The A2UI page</a>
                </div>
                <p className="bn-meta mono">
                  {data.date} · kit {data.versions.kit} · A2UI {data.versions.protocol} · system prompt ≈ {data.versions.systemPromptTokens.toLocaleString("en")} tokens
                  {data.totalCostUsd ? ` · whole run ${usd(data.totalCostUsd)}` : ""}
                </p>
              </section>
            </>
          )}
        </main>
      )}
    </SiteChrome>
  );
}
