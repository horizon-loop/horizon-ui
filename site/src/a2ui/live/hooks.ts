import { useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import type { AgentState, AgentTiming, WireMessage } from "./agent";
import type { A2uiComponent, Scenario } from "./scenario";

/* What the /a2ui/ page needs around the scripted agents: when to pause them, how fast to play them, what to count and
 * what to show of the wire. */

/** Whether the element is on screen (within `margin`); `once` keeps it true after the first sighting. */
export function useOnScreen(ref: RefObject<HTMLElement | null>, { margin = "0px", once = false } = {}) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      setOn(e.isIntersecting);
      if (once && e.isIntersecting) io.disconnect();
    }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin, once]);
  return on;
}

/** False while the tab is in the background. */
export function usePageVisible() {
  const [visible, setVisible] = useState(() => !document.hidden);
  useEffect(() => {
    const sync = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  return visible;
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduced;
}

/** Reduced motion: the prompt appears whole (typing takes a blink) and everything else runs at half speed. */
export function agentTiming(reduced: boolean, base: Partial<AgentTiming> = {}): Partial<AgentTiming> {
  if (!reduced) return base;
  return { ...base, typeMs: 1, thinkMs: 2200, streamMs: 700, tickMs: 2000 };
}

/** Starts false and turns true `ms` after mount, so agents that start together play out of phase. */
export function useDelayed(ms: number) {
  const [done, setDone] = useState(ms <= 0);
  useEffect(() => {
    if (ms <= 0) return;
    const t = setTimeout(() => setDone(true), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return done;
}

/** Ids a component points at: children (a list or a template), child, and any prop naming another component. */
function refs(value: unknown, ids: Set<string>, out: string[]) {
  if (typeof value === "string") { if (ids.has(value)) out.push(value); return; }
  if (Array.isArray(value)) { for (const v of value) refs(v, ids, out); return; }
  if (!value || typeof value !== "object") return;
  const o = value as Record<string, unknown>;
  if ("@path" in o || "@call" in o || "event" in o) return;   // data bindings, function calls and actions name no components
  if (typeof o.componentId === "string") { refs(o.componentId, ids, out); return; }
  for (const v of Object.values(o)) refs(v, ids, out);
}

/** How many components are on screen once the root holds its first `k` children: the root and everything under them. */
function drawnAfter(components: A2uiComponent[], k: number): number {
  const byId = new Map(components.map((c) => [c.id, c]));
  const ids = new Set(byId.keys());
  const root = byId.get("root") as (A2uiComponent & { children?: string[] }) | undefined;
  if (!root) return 0;
  const seen = new Set<string>(["root"]);
  const queue = (root.children ?? []).slice(0, k);
  while (queue.length) {
    const id = queue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const c = byId.get(id);
    if (!c) continue;
    const found: string[] = [];
    for (const [key, v] of Object.entries(c)) if (key !== "id" && key !== "component" && key !== "action") refs(v, ids, found);
    queue.push(...found);
  }
  return seen.size;
}

export const surfaceIdOf = (agent: Pick<AgentState, "scenario" | "played">) => `${agent.scenario.id}-${agent.played}`;

/** The log of the scenario on screen; empty for the one render where the agent has moved on but not yet cleared it. */
export function currentLog(agent: AgentState): WireMessage[] {
  const first = agent.log[0];
  return first && first.json.includes(`"surfaceId":"${surfaceIdOf(agent)}"`) ? agent.log : [];
}

export interface AgentCounts { messages: number; components: number; surfaces: number }

/** Running totals since the page opened: messages sent, components drawn, surfaces generated. */
export function useAgentCounts(agent: AgentState): AgentCounts {
  const log = currentLog(agent);
  const kids = Math.max(0, log.filter((m) => m.kind === "updateComponents").length - 1);
  const drawn = useMemo(() => drawnAfter(agent.scenario.components, kids), [agent.scenario, kids]);
  const now = { messages: log.length, components: log.length > 2 ? drawn : 0, surfaces: log.length ? 1 : 0 };
  const latest = useRef(now);
  useEffect(() => { latest.current = now; });
  const [base, setBase] = useState<AgentCounts>({ messages: 0, components: 0, surfaces: 0 });
  // When the agent starts its next answer, the finished one joins the totals.
  useEffect(() => () => {
    const last = latest.current;
    setBase((b) => ({ messages: b.messages + last.messages, components: b.components + last.components, surfaces: b.surfaces + last.surfaces }));
  }, [agent.processor]);
  return { messages: base.messages + now.messages, components: base.components + now.components, surfaces: base.surfaces + now.surfaces };
}

/** One line of the wire as the page shows it: the user's prompt going out, or an A2UI message coming back. */
export interface WireRow { key: string; n: number; kind: WireMessage["kind"] | "prompt"; json: string }

/** The wire across answers: the prompt, then every message, newest last, the last `max` kept. */
export function useWire(agent: AgentState, max = 40): WireRow[] {
  const log = currentLog(agent);
  const surfaceId = surfaceIdOf(agent);
  const [rows, setRows] = useState<WireRow[]>([]);
  const seen = useRef({ surfaceId: "", n: 0, asked: false });
  useEffect(() => {
    if (seen.current.surfaceId !== surfaceId) seen.current = { surfaceId, n: 0, asked: false };
    const s = seen.current;
    const add: WireRow[] = [];
    if (!s.asked && agent.phase !== "typing") {
      s.asked = true;
      add.push({ key: `${surfaceId}-p`, n: 0, kind: "prompt", json: JSON.stringify({ role: "user", text: agent.scenario.prompt }) });
    }
    for (const m of log) if (m.n > s.n) { add.push({ key: `${surfaceId}-${m.n}`, n: m.n, kind: m.kind, json: m.json }); s.n = m.n; }
    if (add.length) setRows((r) => [...r, ...add].slice(-max));
  }, [surfaceId, log, agent.phase, agent.scenario, max]);
  return rows;
}

/** A scenario as one compact message list, the way an agent that isn't streaming would send it: create, data, components. */
export function surfaceMessages(s: Scenario, surfaceId = s.id): unknown[] {
  const catalogId = "https://horizonui.dev/a2ui/v1/catalog.json";
  return [
    { version: "1.0", createSurface: { surfaceId, catalogId } },
    ...(s.data ? [{ version: "1.0", updateDataModel: { surfaceId, path: "/", value: s.data } }] : []),
    { version: "1.0", updateComponents: { surfaceId, components: s.components } },
  ];
}

/** Messages as the playground's editor shows them: one message per block, one component per line. */
export function formatMessages(messages: unknown[]): string {
  const body = messages.map((m) => {
    const msg = m as { updateComponents?: { surfaceId: string; components: unknown[] } };
    if (!msg.updateComponents) return `  ${JSON.stringify(m, null, 2).replace(/\n/g, "\n  ")}`;
    const { surfaceId, components } = msg.updateComponents;
    return [
      "  {", '    "version": "1.0",', '    "updateComponents": {', `      "surfaceId": ${JSON.stringify(surfaceId)},`, '      "components": [',
      components.map((c) => `        ${JSON.stringify(c)}`).join(",\n"), "      ]", "    }", "  }",
    ].join("\n");
  });
  return `[\n${body.join(",\n")}\n]\n`;
}
