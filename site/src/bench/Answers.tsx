/* "Read the answers": a prompt and two models side by side, each with its verdict and its answer drawn live by
 * @horizonloop/a2ui. Answers load on demand from surfaces/<model>/<prompt>.json (site/vite.config.ts serves them). */
import { useEffect, useMemo, useState } from "react";
import { Badge, Icons, InlineAlert, Select } from "@horizonloop/ui";
import type { Theme } from "@horizonloop/ui";
import { STRICT_VALIDATION } from "@a2ui/web_core";
import type { ProcessableMessagePayload } from "@a2ui/web_core";
import { HorizonA2UISurface, createHorizonProcessor } from "../../../packages/a2ui/src/index";
import { SurfaceBoundary } from "../a2ui/Playground";
import { Code } from "../agents/parts";
import { ROUTES, humanize, kTok, route, secs, short, surfaceUrl, usd } from "./data";
import type { ModelResult, Results, Row } from "./data";

/** Each answer file is fetched once per page view. */
const cache = new Map<string, Promise<unknown[]>>();
const load = (url: string) => {
  let p = cache.get(url);
  if (!p) {
    p = fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${url}: ${r.status}`)))).then((j: unknown) => (Array.isArray(j) ? j : [j]));
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
};

/** One answer's messages through a strict processor, drawn. */
function Surface({ url, theme }: { url: string; theme: Theme }) {
  const [state, setState] = useState<{ url: string; messages?: unknown[]; error?: string }>({ url });
  useEffect(() => {
    let live = true;
    load(url).then((messages) => live && setState({ url, messages }), (e: unknown) => live && setState({ url, error: e instanceof Error ? e.message : String(e) }));
    return () => { live = false; };
  }, [url]);
  const messages = state.url === url ? state.messages : undefined;
  const drawn = useMemo(() => {
    if (!messages) return undefined;
    try {
      const processor = createHorizonProcessor(undefined, { validationConfig: STRICT_VALIDATION });
      processor.processMessages(messages as ProcessableMessagePayload);
      return { surfaces: [...processor.model.surfacesMap.values()] };
    } catch (e) {
      return { error: e instanceof Error ? e.message : String(e) };
    }
  }, [messages]);
  if (state.url === url && state.error) return <InlineAlert tone="danger" title="The answer did not load">{state.error}</InlineAlert>;
  if (!drawn) return <div className="bn-wait" aria-busy="true" />;
  if (drawn.error) return <InlineAlert tone="danger" title="Not rendered">{drawn.error}</InlineAlert>;
  return (
    <>
      <div className="bn-stage">
        <SurfaceBoundary key={url}>
          {drawn.surfaces?.map((s) => <HorizonA2UISurface key={s.id} surface={s} theme={theme} className="bn-surface" />)}
        </SurfaceBoundary>
      </div>
      {/* What the model sent. It takes the pane's leftover height, so the shorter answer of a pair shows more of it. */}
      <div className="bn-json">
        <p className="bn-jsonhead mono">The A2UI it sent · {messages!.length} {messages!.length === 1 ? "message" : "messages"}</p>
        <Code code={JSON.stringify(messages, null, 2)} language="json" label="the A2UI messages" />
      </div>
    </>
  );
}

function Errors({ title, errors }: { title: string; errors: string[] }) {
  return (
    <div className="bn-errs">
      <b>{title}</b>
      <ul>{errors.slice(0, 6).map((e, i) => <li key={i} className="mono">{e}</li>)}</ul>
      {errors.length > 6 && <span className="mono">+{errors.length - 6} more</span>}
    </div>
  );
}

function Pane({ models, model, onModel, row, theme }: { models: ModelResult[]; model: ModelResult; onModel: (id: string) => void; row?: Row; theme: Theme }) {
  const url = row?.valid && row.surface ? surfaceUrl(row.surface) : null;
  const cost = row?.usage?.costUsd;
  return (
    <article className="bn-pane">
      <header className="bn-panehead">
        <Select
          size="sm" aria-label="Model" className="bn-pick" value={model.id} onValueChange={onModel}
          options={models.map((m) => ({ value: m.id, label: m.label, description: `${m.valid}/${m.runs}`, group: ROUTES.find((r) => r.id === route(m))!.label }))}
        />
        <span className="bn-route">{short(model)}</span>
      </header>
      {row ? (
        <>
          <div className="bn-verdict">
            {row.firstTry.valid
              ? <Badge tone="success" variant="soft" icon={<Icons.Check />}>Valid, first try</Badge>
              : row.valid
                ? <Badge tone="warning" variant="soft" icon={<Icons.Tool />}>Valid after one repair</Badge>
                : <Badge tone="danger" variant="soft" icon={<Icons.Close />}>Invalid</Badge>}
            <span className="mono">
              {secs(row.latencyMs)}
              {row.usage ? ` · ${kTok(row.usage.inputTokens)} in · ${kTok(row.usage.outputTokens)} out` : ""}
              {typeof cost === "number" && cost > 0 ? ` · ${usd(cost)}` : ""}
            </span>
          </div>
          {!row.firstTry.valid && <Errors title={row.valid ? "First try, before the repair" : "First try"} errors={row.firstTry.errors} />}
          {!row.valid && row.repair && <Errors title="After one repair" errors={row.repair.errors} />}
          {url ? <Surface url={url} theme={theme} /> : <p className="bn-none">No valid answer to draw.</p>}
        </>
      ) : <p className="bn-none">No answer recorded.</p>}
    </article>
  );
}

/** The browser: kind, then prompt, then two models. Starts on the best model against the best self-hosted one, at the
 * first prompt both answered validly, so the page opens on two drawn answers. */
export function Answers({ data, ranked, theme }: { data: Results; ranked: ModelResult[]; theme: Theme }) {
  const kinds = data.kinds.filter((k) => data.prompts.some((p) => p.kind === k));
  const row = (model: string, prompt: string) => data.rows.find((r) => r.model === model && r.prompt === prompt);
  const [pair, setPair] = useState<[string, string]>(() => {
    const other = ranked.find((m) => route(m) === "self") ?? ranked[1] ?? ranked[0];
    return [ranked[0].id, other.id];
  });
  const [promptId, setPromptId] = useState(() => {
    const ordered = kinds.flatMap((k) => data.prompts.filter((p) => p.kind === k));
    return (ordered.find((p) => row(pair[0], p.id)?.valid && row(pair[1], p.id)?.valid) ?? ordered[0]).id;
  });
  const prompt = data.prompts.find((p) => p.id === promptId)!;
  const byId = (id: string) => ranked.find((m) => m.id === id)!;
  return (
    <div className="bn-browser">
      <div className="a2l-filters bn-kinds" role="toolbar" aria-label="Kind of prompt">
        {kinds.map((k) => (
          <button key={k} type="button" className="a2l-filter hz-focus-ring" aria-pressed={prompt.kind === k}
            onClick={() => setPromptId(data.prompts.find((p) => p.kind === k)!.id)}>
            {k}<span>{data.prompts.filter((p) => p.kind === k).length}</span>
          </button>
        ))}
      </div>
      <div className="bn-prompts" role="toolbar" aria-label="Prompt">
        {data.prompts.filter((p) => p.kind === prompt.kind).map((p) => (
          <button key={p.id} type="button" className="bn-chip mono hz-focus-ring" aria-pressed={p.id === promptId} onClick={() => setPromptId(p.id)}>{humanize(p.id)}</button>
        ))}
      </div>
      <figure className="bn-prompt">
        <span className="bn-kind">{prompt.kind}</span>
        <blockquote>{prompt.prompt}</blockquote>
        {prompt.expect?.length ? <figcaption className="mono">Expected: {prompt.expect.join(", ")}</figcaption> : null}
      </figure>
      <div className="bn-pair">
        {pair.map((id, i) => (
          <Pane key={i} models={ranked} model={byId(id)} row={row(id, promptId)} theme={theme}
            onModel={(m) => setPair((p) => (i === 0 ? [m, p[1]] : [p[0], m]))} />
        ))}
      </div>
    </div>
  );
}
