import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Icons, InlineAlert } from "@horizonloop/ui";
import type { Theme } from "@horizonloop/ui";
import { STRICT_VALIDATION } from "@a2ui/web_core";
import type { ProcessableMessagePayload } from "@a2ui/web_core";
import { HorizonA2UISurface, createHorizonProcessor } from "../../../packages/a2ui/src/index";
import type { Scenario } from "./live/scenario";
import { surfaceMessages, useOnScreen } from "./live/hooks";
import { SurfaceBoundary } from "./Playground";

/* Every scripted scenario as a finished surface: all its messages at once through a strict processor, drawn once the
 * card nears the screen. A card's button hands its messages to the playground. */

function SampleSurface({ scenario, theme }: { scenario: Scenario; theme: Theme }) {
  const drawn = useMemo(() => {
    try {
      const processor = createHorizonProcessor(undefined, { validationConfig: STRICT_VALIDATION });
      processor.processMessages(surfaceMessages(scenario, `sample-${scenario.id}`) as ProcessableMessagePayload);
      return { surfaces: [...processor.model.surfacesMap.values()] };
    } catch (e) {
      return { error: e instanceof Error ? e.message : String(e) };
    }
  }, [scenario]);
  if (drawn.error) return <InlineAlert tone="danger" title="Not rendered">{drawn.error}</InlineAlert>;
  return (
    <SurfaceBoundary>
      {drawn.surfaces?.map((s) => <HorizonA2UISurface key={s.id} surface={s} theme={theme} className="a2l-surface" />)}
    </SurfaceBoundary>
  );
}

function SampleCard({ scenario, theme, onOpen }: { scenario: Scenario; theme: Theme; onOpen: (s: Scenario) => void }) {
  const host = useRef<HTMLElement>(null);
  const near = useOnScreen(host, { margin: "600px", once: true });
  const count = scenario.components.length;
  return (
    <article ref={host} className="a2l-card" data-kind={scenario.kind} data-id={scenario.id}>
      <header className="a2l-cardhead">
        <span className="a2l-cardkind">{scenario.kind}</span>
        <b>{scenario.title}</b>
      </header>
      <p className="a2l-cardprompt">{scenario.prompt}</p>
      <div className="a2l-cardstage">{near ? <SampleSurface scenario={scenario} theme={theme} /> : <div className="a2l-cardwait" />}</div>
      <footer className="a2l-cardfoot">
        <span className="mono">{count} components{scenario.live ? " · live data" : ""}</span>
        <Button size="sm" variant="secondary" trailing={<Icons.ArrowDown />} onClick={() => onOpen(scenario)}>Open in playground</Button>
      </footer>
    </article>
  );
}

/** The first filter, on by default: nine of the best-looking surfaces, at least one per kind. */
const PREVIEW = ["api-health", "prod-deploy-approval", "react-upgrade-plan", "checkout-incident", "pr-review", "release-pipeline",
  "preview-env-form", "signin-blueprint", "billing-owners"];

const COL_MIN = 340;
const GAP = 12;
/** Height to assume for a card before it has been measured. */
const guess = (s: Scenario) => 220 + Math.min(14, s.components.length) * 30;

/** The columns that fit `el`'s width (up to 3), and each card's natural height as measured, by scenario id. A card's
 * natural height is its head, prompt and footer plus its surface (capped as the stage caps it), not its stretched size. */
function useLayout(el: HTMLElement | null) {
  const [cols, setCols] = useState(3);
  const [heights, setHeights] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!el) return;
    const measure = () => {
      setCols(Math.max(1, Math.min(3, Math.floor((el.clientWidth + GAP) / (COL_MIN + GAP)))));
      const next: Record<string, number> = {};
      el.querySelectorAll<HTMLElement>(".a2l-card").forEach((card) => {
        const stage = card.querySelector<HTMLElement>(".a2l-cardstage");
        const inner = stage?.firstElementChild as HTMLElement | null;
        const rest = [...card.children].filter((c) => c !== stage).reduce((h, c) => h + (c as HTMLElement).offsetHeight, 0);
        next[card.dataset.id!] = rest + Math.min(640, (inner?.offsetHeight ?? 280) + 40);
      });
      setHeights((h) => (Object.keys(next).some((k) => Math.abs((h[k] ?? 0) - next[k]) > 4) ? { ...h, ...next } : h));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const mo = new MutationObserver(() => el.querySelectorAll(".a2l-cardstage > *").forEach((n) => ro.observe(n)));
    mo.observe(el, { childList: true, subtree: true });
    measure();
    return () => { ro.disconnect(); mo.disconnect(); };
  }, [el]);
  return { cols, heights };
}

/** The gallery: chips (Preview, All, then by kind) over columns balanced by height; the last card of each column
 * stretches so all columns end on one line. */
export function Samples({ scenarios, kinds, theme, onOpen }: { scenarios: Scenario[]; kinds: string[]; theme: Theme; onOpen: (s: Scenario) => void }) {
  const [kind, setKind] = useState("Preview");
  const [grid, setGrid] = useState<HTMLDivElement | null>(null);
  const { cols, heights } = useLayout(grid);
  const preview = PREVIEW.map((id) => scenarios.find((s) => s.id === id)).filter((s): s is Scenario => s !== undefined);
  const shown = kind === "Preview" ? preview : kind === "All" ? scenarios : scenarios.filter((s) => s.kind === kind);
  const filters = [{ kind: "Preview", n: preview.length }, { kind: "All", n: scenarios.length }, ...kinds.map((k) => ({ kind: k, n: scenarios.filter((s) => s.kind === k).length }))];
  // In reading order, each card goes to the column that is shortest so far.
  const columns: Scenario[][] = Array.from({ length: Math.min(cols, Math.max(1, shown.length)) }, () => []);
  const sums = columns.map(() => 0);
  for (const s of shown) {
    const i = sums.indexOf(Math.min(...sums));
    columns[i].push(s);
    sums[i] += (heights[s.id] ?? guess(s)) + GAP;
  }
  return (
    <>
      <div className="a2l-filters" role="toolbar" aria-label="Filter samples by kind">
        {filters.map((f) => (
          <button key={f.kind} type="button" className="a2l-filter hz-focus-ring" aria-pressed={kind === f.kind} onClick={() => setKind(f.kind)}>
            {f.kind}<span>{f.n}</span>
          </button>
        ))}
      </div>
      <div ref={setGrid} className="a2l-grid" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }} aria-live="polite">
        {columns.map((col, i) => (
          <div key={i} className="a2l-col">{col.map((s) => <SampleCard key={s.id} scenario={s} theme={theme} onOpen={onOpen} />)}</div>
        ))}
      </div>
    </>
  );
}
