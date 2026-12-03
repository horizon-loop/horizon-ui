import { useEffect, useMemo, useRef, useState } from "react";
import { createHorizonProcessor } from "../../../../packages/a2ui/src/index";
import type { MessageProcessor, ProcessableMessagePayload } from "@a2ui/web_core";
import type { ReactCatalogComponent } from "@a2ui/react";
import type { A2uiComponent, Scenario } from "./scenario";

/* A scripted agent: it plays scenarios one after another, forever, the way a real agent would answer over A2UI. Per
 * scenario: the user's prompt is typed, sent, the agent thinks, then the surface streams in as A2UI 1.0 messages, lives
 * for a while with data-model updates, and the next prompt starts. Everything drawn comes from real messages through
 * @horizonloop/a2ui's processor; `log` holds the messages so a page can show the wire. */

export type AgentPhase = "typing" | "thinking" | "streaming" | "live";

export interface AgentTiming {
  /** Per typed character. */ typeMs: number;
  /** After the prompt is sent, before the first message. */ thinkMs: number;
  /** Between streamed messages. */ streamMs: number;
  /** Live-update tick. */ tickMs: number;
  /** Ticks to stay live before the next scenario. */ liveTicks: number;
}

export const DEFAULT_TIMING: AgentTiming = { typeMs: 28, thinkMs: 1100, streamMs: 320, tickMs: 1000, liveTicks: 7 };

/** A wire message, as the page shows it: its kind and the JSON sent. */
export interface WireMessage { n: number; kind: "createSurface" | "updateDataModel" | "updateComponents"; json: string }

export interface AgentState {
  scenario: Scenario;
  phase: AgentPhase;
  /** How much of the prompt is typed so far. */
  typed: string;
  /** The processor drawing this scenario's surface; a fresh one per scenario. */
  processor: MessageProcessor<ReactCatalogComponent>;
  /** Messages sent for this scenario, newest last. */
  log: WireMessage[];
  /** Scenarios finished since mount. */
  played: number;
}

const V = "1.0";
const CATALOG = "https://horizonui.dev/a2ui/v1/catalog.json";

/** Ids a component refers to: children (list or template), child, content, trigger, actions, footer, Banner's action,
 * Tabs' tabs[].child, Accordion's items[].content. */
function refs(c: A2uiComponent): string[] {
  const out: string[] = [];
  for (const k of ["child", "content", "trigger", "actions", "footer", "action"]) if (typeof c[k] === "string") out.push(c[k] as string);
  const ch = c.children;
  if (Array.isArray(ch)) out.push(...(ch as string[]));
  else if (ch && typeof ch === "object" && "componentId" in ch && typeof ch.componentId === "string") out.push(ch.componentId);
  for (const k of ["tabs", "items"]) {
    if (!Array.isArray(c[k])) continue;
    for (const it of c[k] as Record<string, unknown>[]) for (const f of ["child", "content"]) if (typeof it?.[f] === "string") out.push(it[f] as string);
  }
  return out;
}

/** The messages a scenario streams, in order, before its live updates: create, data, an empty root, then each root
 * child's components with the root grown by that child, so the surface grows a block at a time and every message
 * leaves a connected tree (strict validation rejects orphans). */
export function scenarioMessages(s: Scenario, surfaceId: string): unknown[] {
  const byId = new Map(s.components.map((c) => [c.id, c]));
  const root = byId.get("root") as A2uiComponent & { children?: string[] };
  const kids = root?.children ?? [];
  const sent = new Set(["root"]);
  const subtree = (id: string, acc: A2uiComponent[]): A2uiComponent[] => {
    const c = byId.get(id);
    if (!c || sent.has(id)) return acc;
    sent.add(id);
    acc.push(c);
    for (const r of refs(c)) subtree(r, acc);
    return acc;
  };
  const out: unknown[] = [{ version: V, createSurface: { surfaceId, catalogId: CATALOG } }];
  if (s.data) out.push({ version: V, updateDataModel: { surfaceId, path: "/", value: s.data } });
  out.push({ version: V, updateComponents: { surfaceId, components: [{ ...root, children: [] }] } });
  kids.forEach((k, i) => out.push({ version: V, updateComponents: { surfaceId, components: [...subtree(k, []), { ...root, children: kids.slice(0, i + 1) }] } }));
  return out;
}

const kindOf = (m: unknown) => Object.keys(m as object).find((k) => k !== "version") as WireMessage["kind"];

/** Plays `scenarios` in a loop. `paused` freezes it (e.g. while off screen); `startAt` picks the first scenario. */
export function useScriptedAgent(scenarios: Scenario[], { timing = DEFAULT_TIMING, paused = false, startAt = 0 }:
  { timing?: Partial<AgentTiming>; paused?: boolean; startAt?: number } = {}): AgentState {
  const t = { ...DEFAULT_TIMING, ...timing };
  const [index, setIndex] = useState(startAt % scenarios.length);
  const [played, setPlayed] = useState(0);
  const scenario = scenarios[index];
  // A fresh processor (and surface id) per scenario, so each answer starts clean.
  const processor = useMemo(() => createHorizonProcessor(), [index, played]); // eslint-disable-line react-hooks/exhaustive-deps
  const [phase, setPhase] = useState<AgentPhase>("typing");
  const [typed, setTyped] = useState("");
  const [log, setLog] = useState<WireMessage[]>([]);
  const step = useRef(0);

  useEffect(() => { setPhase("typing"); setTyped(""); setLog([]); step.current = 0; }, [processor]);

  useEffect(() => {
    if (paused) return;
    const surfaceId = `${scenario.id}-${played}`;
    const send = (m: unknown) => {
      processor.processMessages([m] as ProcessableMessagePayload);
      setLog((l) => [...l, { n: l.length + 1, kind: kindOf(m), json: JSON.stringify(m) }]);
    };
    let timer: ReturnType<typeof setTimeout>;
    if (phase === "typing") {
      timer = setTimeout(() => {
        if (typed.length < scenario.prompt.length) setTyped(scenario.prompt.slice(0, typed.length + 1 + (Math.random() < 0.3 ? 1 : 0)));
        else setPhase("thinking");
      }, typed.length < scenario.prompt.length ? t.typeMs : 450);
    } else if (phase === "thinking") {
      timer = setTimeout(() => setPhase("streaming"), t.thinkMs);
    } else if (phase === "streaming") {
      const messages = scenarioMessages(scenario, surfaceId);
      timer = setTimeout(() => {
        send(messages[step.current]);
        step.current += 1;
        if (step.current >= messages.length) { step.current = 0; setPhase("live"); } else setLog((l) => [...l]);
      }, step.current === 0 ? 0 : t.streamMs);
    } else {
      timer = setTimeout(() => {
        const tick = step.current;
        for (const p of scenario.live?.(tick) ?? []) send({ version: V, updateDataModel: { surfaceId, path: p.path, value: p.value } });
        step.current += 1;
        if (step.current >= t.liveTicks) { setPlayed((n) => n + 1); setIndex((i) => (i + 1) % scenarios.length); }
        else setLog((l) => [...l]);
      }, t.tickMs);
    }
    return () => clearTimeout(timer);
  }, [phase, typed, log, paused, processor]); // eslint-disable-line react-hooks/exhaustive-deps

  return { scenario, phase, typed, processor, log, played };
}
