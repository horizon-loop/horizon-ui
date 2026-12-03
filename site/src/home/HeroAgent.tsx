import { useEffect, useState } from "react";
import { AgentStatus, ChatThread, Icons } from "@horizonloop/ui";
import type { ChatMessageData } from "@horizonloop/ui";
import type { AdeLiveAgent } from "../../../playground/src/screens/AdeScreen";
import { HorizonA2UISurface, useA2uiSurfaces } from "../../../packages/a2ui/src/index";
import { useScriptedAgent } from "../a2ui/live/agent";
import type { AgentState } from "../a2ui/live/agent";
import type { Scenario } from "../a2ui/live/scenario";
import { SCENARIOS } from "../a2ui/live/scenarios";

/* The hero IDE's Apollo panel, live: Apollo answers one prompt after another by generating UI over A2UI, every kind of
 * surface in turn. Real messages through @horizonloop/a2ui; the prompts and answers are scripted (../a2ui/live). */

const DETAIL = {
  typing: "Waiting for your prompt",
  thinking: "Planning the interface",
  streaming: "Streaming A2UI",
  live: "Live · updating the data model",
} as const;

/** Whether `el` is on screen; the agent pauses while it isn't. */
function useOnScreen(el: HTMLElement | null) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [el]);
  return on;
}

export function useHeroAgent(host: HTMLElement | null): AdeLiveAgent {
  const onScreen = useOnScreen(host);
  const agent = useScriptedAgent(SCENARIOS, { paused: !onScreen });
  // While the next prompt is being typed, the last answer stays on screen (its own processor still holds its surface),
  // so the panel never goes blank between turns.
  const [last, setLast] = useState<{ scenario: Scenario; processor: AgentState["processor"]; messages: number } | null>(null);
  useEffect(() => {
    if (agent.phase === "live") setLast({ scenario: agent.scenario, processor: agent.processor, messages: agent.log.length });
  }, [agent.phase, agent.scenario, agent.processor, agent.log.length]);
  const replay = agent.phase === "typing" && last !== null && last.processor !== agent.processor;
  const shown = replay ? last : { scenario: agent.scenario, processor: agent.processor, messages: agent.log.length };
  const surfaces = useA2uiSurfaces(shown.processor);
  const { scenario } = shown;
  const phase = agent.phase;
  const sent = replay || phase !== "typing";
  const answering = replay || phase === "streaming" || phase === "live";
  const streaming = !replay && phase === "streaming";

  const messages: ChatMessageData[] = [
    ...(sent ? [{ id: `u-${scenario.id}`, role: "user" as const, content: scenario.prompt }] : []),
    ...(answering ? [{
      id: `a-${scenario.id}`, role: "assistant" as const, content: scenario.reply, streaming,
      toolCalls: [{
        id: `t-${scenario.id}`, tool: "a2ui.render", title: `Render a ${scenario.kind.toLowerCase()} surface`,
        status: streaming ? "running" as const : "success" as const,
        result: `${shown.messages} A2UI messages`,
      }],
    }] : []),
  ];

  return {
    status: (
      <AgentStatus name="Apollo" model="apollo-balanced" state={phase === "typing" ? "idle" : phase === "thinking" ? "thinking" : "acting"}
        detail={DETAIL[phase]} className="shrink-0 px-3.5 pb-2" />
    ),
    thread: (
      <ChatThread
        assistantName="Apollo" messages={messages} typing={phase === "thinking"} emptyState={<span />} className="min-h-0 flex-1"
        footer={answering && surfaces.length > 0 && (
          <div className="hero-a2ui">
            <span className="hero-a2ui-tag"><Icons.Sparkles aria-hidden="true" />A2UI · {scenario.kind}</span>
            {surfaces.map((s) => <HorizonA2UISurface key={s.id} surface={s} />)}
          </div>
        )}
      />
    ),
    composerText: phase === "typing" ? agent.typed : "",
  };
}
