import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { AgentStatus, Icons, Markdown, Spinner } from "@horizonloop/ui";
import type { Theme } from "@horizonloop/ui";
import { HorizonA2UISurface, useA2uiSurfaces } from "../../../../packages/a2ui/src/index";
import { useScriptedAgent } from "./agent";
import type { AgentPhase, AgentState, AgentTiming } from "./agent";
import type { Scenario } from "./scenario";
import { agentTiming, currentLog, useAgentCounts, useDelayed, useOnScreen, usePageVisible, useReducedMotion, useWire } from "./hooks";
import { SurfaceBoundary } from "../Playground";
import { Horizon } from "../../shared/Atmosphere";

/* The /a2ui/ page's live agents: the hero's stage (one agent, its wire and its counters) and the agents-at-work windows.
 * Each one pauses while it is off screen or the tab is hidden. */

const PHASES: { phase: AgentPhase; label: string }[] = [
  { phase: "typing", label: "Typing" },
  { phase: "thinking", label: "Thinking" },
  { phase: "streaming", label: "Streaming" },
  { phase: "live", label: "Live" },
];
const STATE = { typing: "idle", thinking: "thinking", streaming: "acting", live: "done" } as const;
const DETAIL = { typing: "Reading the prompt", thinking: "Planning the surface", streaming: "Streaming A2UI", live: "Live data" } as const;

/** One agent on the page: plays while its host is on screen and the tab is visible, after `delay`. */
function usePagedAgent(scenarios: Scenario[], host: RefObject<HTMLElement | null>, { startAt = 0, delay = 0, timing = {} }:
  { startAt?: number; delay?: number; timing?: Partial<AgentTiming> } = {}) {
  const reduced = useReducedMotion();
  const onScreen = useOnScreen(host);
  const visible = usePageVisible();
  const started = useDelayed(delay);
  const paused = !onScreen || !visible || !started;
  const agent = useScriptedAgent(scenarios, { startAt, paused, timing: agentTiming(reduced, timing) });
  return { agent, paused, reduced };
}

/** Keeps a scroller pinned to its end while the agent writes into it. */
function useFollow(ref: RefObject<HTMLElement | null>, key: unknown, reduced: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [ref, key, reduced]);
}

/** The user's prompt, typed out (whole under reduced motion). */
function Prompt({ agent, reduced }: { agent: AgentState; reduced: boolean }) {
  const typing = agent.phase === "typing";
  return (
    <div className="a2l-ask">
      <span className="a2l-bubble">
        {typing && !reduced ? agent.typed : agent.scenario.prompt}{typing && <span className="a2l-caret" aria-hidden="true" />}
      </span>
    </div>
  );
}

/** The agent's answer: the prompt (unless `compact`: a window pins it above), the agent thinking, its reply and the surface it streams. */
function Exchange({ agent, reduced, theme, name, compact }: { agent: AgentState; reduced: boolean; theme: Theme; name: string; compact?: boolean }) {
  const surfaces = useA2uiSurfaces(agent.processor);
  const { scenario, phase } = agent;
  return (
    <>
      {!compact && <Prompt agent={agent} reduced={reduced} />}
      {phase === "thinking" && (
        <div className="a2l-think"><Spinner size={12} tone="ai" />{name} is planning the surface</div>
      )}
      {(phase === "streaming" || phase === "live") && (
        <div className="a2l-answer">
          {!compact && <Markdown source={scenario.reply} className="a2l-reply" />}
          <span className="a2l-tag"><Icons.Sparkles aria-hidden="true" />A2UI · {scenario.kind}</span>
          <SurfaceBoundary key={`${scenario.id}-${agent.played}`}>
            {surfaces.map((s) => <HorizonA2UISurface key={s.id} surface={s} theme={theme} className="a2l-surface" />)}
          </SurfaceBoundary>
        </div>
      )}
    </>
  );
}

function Phases({ phase }: { phase: AgentPhase }) {
  const at = PHASES.findIndex((p) => p.phase === phase);
  return (
    <ol className="a2l-phases" aria-label="Agent phase">
      {PHASES.map((p, i) => (
        <li key={p.phase} data-state={i === at ? "on" : i < at ? "done" : undefined} aria-current={i === at ? "step" : undefined}>
          <i aria-hidden="true" />{p.label}
        </li>
      ))}
    </ol>
  );
}

/** The hero: one agent answering prompt after prompt, the A2UI messages it sends ticking by beside it, and running totals. */
export function HeroStage({ scenarios, theme }: { scenarios: Scenario[]; theme: Theme }) {
  const host = useRef<HTMLDivElement>(null);
  const chat = useRef<HTMLDivElement>(null);
  const { agent, paused, reduced } = usePagedAgent(scenarios, host);
  const counts = useAgentCounts(agent);
  const wire = useWire(agent);
  const log = currentLog(agent);
  useFollow(chat, `${agent.phase}-${log.length}-${agent.typed.length > 0}`, reduced);
  const newest = wire[wire.length - 1]?.key;

  return (
    <div ref={host} className="a2l-stagewrap" data-phase={agent.phase} data-paused={paused || undefined}>
      <Horizon />
      <div className="a2l-glow" aria-hidden="true" />
      <div className="a2l-stage">
        <div className="a2l-stagebar">
          <span className="a2l-lights" aria-hidden="true"><i /><i /><i /></span>
          <AgentStatus compact name="Apollo" model="apollo-balanced" state={STATE[agent.phase]} detail={DETAIL[agent.phase]} className="a2l-status" />
          <Phases phase={agent.phase} />
        </div>
        <div className="a2l-stagebody">
          <div ref={chat} className="a2l-chat">
            <Exchange agent={agent} reduced={reduced} theme={theme} name="Apollo" />
          </div>
          <div className="a2l-wire">
            <div className="a2l-wirehead">
              <span><Icons.Zap aria-hidden="true" />A2UI 1.0 · the wire</span>
              <span className="mono">{log.length} msgs</span>
            </div>
            <ol className="a2l-wirelist" aria-label="Messages the agent sent">
              {[...wire].reverse().map((row) => (
                <li key={row.key} className="a2l-msg" data-kind={row.kind} data-new={row.key === newest || undefined}>
                  <span className="a2l-msghead">
                    <span className="a2l-n">{row.n ? `#${row.n}` : "→"}</span>
                    <span className="a2l-kind">{row.kind}</span>
                    <span className="a2l-bytes">{row.json.length} B</span>
                  </span>
                  <code>{row.json}</code>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <dl className="a2l-counts">
          <div><dt>Messages sent</dt><dd>{counts.messages.toLocaleString("en")}</dd></div>
          <div><dt>Components drawn</dt><dd>{counts.components.toLocaleString("en")}</dd></div>
          <div><dt>Surfaces generated</dt><dd>{counts.surfaces.toLocaleString("en")}</dd></div>
        </dl>
      </div>
    </div>
  );
}

export interface WindowAgent { name: string; model: string; startAt: number; delay: number; timing?: Partial<AgentTiming> }

/** A small window: one agent with its own prompt and surface, and the last message it sent. */
export function AgentWindow({ scenarios, theme, agent: spec }: { scenarios: Scenario[]; theme: Theme; agent: WindowAgent }) {
  const host = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const { agent, paused, reduced } = usePagedAgent(scenarios, host, spec);
  const log = currentLog(agent);
  const last = log[log.length - 1];
  useFollow(body, `${agent.phase}-${log.length}`, reduced);
  return (
    <article ref={host} className="a2l-win" data-phase={agent.phase} data-paused={paused || undefined} aria-label={`${spec.name}, a scripted agent`}>
      <header className="a2l-winhead">
        <AgentStatus compact name={spec.name} model={spec.model} state={STATE[agent.phase]} detail={DETAIL[agent.phase]} className="a2l-status" />
        <span className="a2l-wintag">{agent.scenario.kind}</span>
      </header>
      <div className="a2l-winask"><Prompt agent={agent} reduced={reduced} /></div>
      <div ref={body} className="a2l-winbody">
        <Exchange agent={agent} reduced={reduced} theme={theme} name={spec.name} compact />
      </div>
      <footer className="a2l-winfoot mono">
        {last ? <><b data-kind={last.kind}>{last.kind}</b><span>#{last.n} · {last.json.length} B</span></> : <span>{paused ? "Paused" : "Waiting for the prompt"}</span>}
      </footer>
    </article>
  );
}
