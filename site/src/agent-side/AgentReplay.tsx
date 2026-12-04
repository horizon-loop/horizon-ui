import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Icons, SegmentedControl } from "@horizonloop/ui";
import type { Theme } from "@horizonloop/ui";
import type { ProcessableMessagePayload } from "@a2ui/web_core";
import { A2uiGenerator, CatalogConfig, ExpressFormatFactory, InMemoryCatalogProvider } from "@a2ui/agent";
import type { AgentToRendererMessage, StreamPart } from "@a2ui/agent";
import { HorizonA2UISurface, createHorizonProcessor, useA2uiSurfaces } from "../../../packages/a2ui/src/index";
import catalogDocument from "../../../a2ui/catalog.json";
import { SurfaceBoundary } from "../a2ui/Playground";
import { useOnScreen, useReducedMotion } from "../a2ui/live/hooks";

/* The example agent (examples/a2ui-agent), replayed: one of its recorded answers is fed in small chunks to the same
 * `@a2ui/agent` stream processor the agent uses, built from the HorizonUI catalog. Each A2UI message the processor has
 * checked against the catalog is listed and handed to @horizonloop/a2ui, so the surface builds as the answer arrives. */

interface Transcript { prompt: string; response: string }
const TRANSCRIPTS = import.meta.glob<Transcript>("../../../examples/a2ui-agent/transcripts/*.json", { eager: true, import: "default" });
/** The four recorded answers, in the order the example's README lists them. */
export const REPLAYS = ["approval-card", "run-summary", "settings-form", "diff-review"].map((id) => {
  const t = TRANSCRIPTS[`../../../examples/a2ui-agent/transcripts/${id}.json`];
  return { id, prompt: t.prompt, response: t.response };
});
export const REPLAY_LABELS: Record<string, string> = {
  "approval-card": "Approval", "run-summary": "Run summary", "settings-form": "Settings form", "diff-review": "Diff review",
};

const CATALOG_ID = "https://horizonui.dev/a2ui/v1/catalog.json";
/** What a HorizonUI renderer tells the agent it draws, as in examples/a2ui-agent/src/agent.ts. */
const RENDERER = { "1.0": { supportedCatalogIds: [CATALOG_ID] } };
/** Characters per chunk and the pause between chunks: a fast model's pace, slowed enough to read. */
const CHUNK = 14;
const TICK_MS = 28;

/** One generator for the page: the catalog is parsed once. */
let generator: A2uiGenerator | undefined;
const agentProcessor = () => {
  generator ??= new A2uiGenerator([new CatalogConfig(new InMemoryCatalogProvider(catalogDocument).load())], undefined, new ExpressFormatFactory());
  return generator.createProcessor(RENDERER);
};

/** A message's kind and target, for the checked list. */
function describe(m: AgentToRendererMessage): { kind: string; detail: string } {
  const r = m as unknown as Record<string, Record<string, unknown> | undefined>;
  if (r.createSurface) return { kind: "createSurface", detail: String(r.createSurface.surfaceId) };
  if (r.updateComponents) return { kind: "updateComponents", detail: `${(r.updateComponents.components as unknown[]).length} components` };
  if (r.updateDataModel) return { kind: "updateDataModel", detail: String(r.updateDataModel.path ?? "/") };
  if (r.deleteSurface) return { kind: "deleteSurface", detail: String(r.deleteSurface.surfaceId) };
  return { kind: Object.keys(m).find((k) => k !== "version") ?? "message", detail: "" };
}

interface Run { text: string; checked: { kind: string; detail: string }[]; rejected: string[]; done: boolean }
const EMPTY: Run = { text: "", checked: [], rejected: [], done: false };

export function AgentReplay({ theme }: { theme: Theme }) {
  const [id, setId] = useState(REPLAYS[0].id);
  const [serial, setSerial] = useState(0);
  const [run, setRun] = useState<Run>(EMPTY);
  const host = useRef<HTMLDivElement>(null);
  const seen = useOnScreen(host, { margin: "-20% 0px", once: true });
  const reduced = useReducedMotion();
  const replay = REPLAYS.find((r) => r.id === id) ?? REPLAYS[0];
  // A fresh renderer per run, so a replay starts from an empty surface.
  const renderer = useMemo(() => createHorizonProcessor(), [id, serial]);
  const surfaces = useA2uiSurfaces(renderer);
  const streamBox = useRef<HTMLPreElement>(null);

  useEffect(() => {
    if (!seen) return;
    setRun(EMPTY);
    const stream = agentProcessor().openStream({ afterRejectedBlock: "continue" });
    const take = (parts: StreamPart[]) => {
      for (const part of parts) {
        if (part.type === "a2ui") {
          renderer.processMessages(part.a2ui as unknown as ProcessableMessagePayload);
          setRun((r) => ({ ...r, checked: [...r.checked, ...part.a2ui.map(describe)] }));
        } else if (part.type === "error") {
          setRun((r) => ({ ...r, rejected: [...r.rejected, part.error.message] }));
        }
      }
    };
    const text = replay.response;
    if (reduced) {
      take(stream.feed(text));
      take(stream.close());
      setRun((r) => ({ ...r, text, done: true }));
      return;
    }
    let at = 0;
    const timer = setInterval(() => {
      const chunk = text.slice(at, at + CHUNK);
      at += CHUNK;
      setRun((r) => ({ ...r, text: r.text + chunk }));
      take(stream.feed(chunk));
      if (at >= text.length) {
        clearInterval(timer);
        take(stream.close());
        setRun((r) => ({ ...r, done: true }));
      }
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [seen, replay, renderer, reduced]);

  // Keep the newest streamed line in view.
  useEffect(() => {
    const box = streamBox.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [run.text]);

  return (
    <div ref={host} className="as-demo">
      <div className="as-bar">
        <SegmentedControl
          aria-label="Recorded answer"
          size="sm"
          value={id}
          onValueChange={(v) => setId(v)}
          options={REPLAYS.map((r) => ({ value: r.id, label: REPLAY_LABELS[r.id] }))}
        />
        <Button size="sm" variant="secondary" leading={<Icons.Refresh />} onClick={() => setSerial((s) => s + 1)} disabled={!run.done}>Replay</Button>
      </div>
      <p className="as-prompt"><span className="mono">user</span>{replay.prompt}</p>
      <div className="as-replay">
        <div className="as-pane">
          <p className="as-label">The stream <span className="mono">A2UI Express</span></p>
          <pre ref={streamBox} className="as-stream" aria-live="off">{run.text}{!run.done && <span className="as-caret" aria-hidden="true" />}</pre>
        </div>
        <div className="as-pane">
          <p className="as-label">Checked against the catalog</p>
          <ol className="as-checked">
            {run.checked.map((m, i) => (
              <li key={i}><Icons.Check aria-hidden="true" /><b className="mono">{m.kind}</b><span>{m.detail}</span></li>
            ))}
            {run.rejected.map((e, i) => <li key={`x${i}`} className="as-rejected"><Icons.Close aria-hidden="true" /><span>{e}</span></li>)}
          </ol>
          <p className="as-count mono">{run.checked.length} messages{run.done ? " · done" : ""}</p>
        </div>
        <div className="as-pane as-surfacepane">
          <p className="as-label">The surface <span className="mono">@horizonloop/a2ui</span></p>
          <SurfaceBoundary key={`${id}-${serial}`}>
            {surfaces.map((s) => <HorizonA2UISurface key={s.id} surface={s} theme={theme} className="as-surface" />)}
          </SurfaceBoundary>
        </div>
      </div>
    </div>
  );
}
