import { useEffect, useState } from "react";
// From the package, not the source: dist/agent.js is built apart from dist/client.js and takes the component from it.
import { PermissionPrompt } from "@horizonloop/ui";
import type { Answer } from "./act";
import { bridges } from "./createAgent";
import type { Agent, AgentAction } from "./types";

interface Pending { action: AgentAction; resolve: (answer: Answer) => void }

const key = (a: AgentAction) => `${a.component}|${a.label ?? a.ref}|${a.action}|${JSON.stringify(a.args)}`;

/** Shows each step an agent asks for that needs a person (a `confirm` step, when the bridge has no `allow`) as a
 * PermissionPrompt, and answers the step with the person's decision. "Always allow" lets the same step run again without
 * asking. The prompt is the person's: it sits inside data-agent-hidden, so an agent can't read or press it to approve its
 * own request.
 *
 * @example
 * ```tsx
 * const agent = createAgent();
 * <HorizonProvider agent={agent}>
 *   <App />
 *   <AgentConfirm agent={agent} assistantName="Apollo" />
 * </HorizonProvider>
 * ```
 */
export function AgentConfirm({ agent, assistantName, className }: { agent: Agent; assistantName?: string; className?: string }) {
  const [queue, setQueue] = useState<Pending[]>([]);
  useEffect(() => {
    const bridge = bridges.get(agent);
    if (!bridge) return;
    const always = new Set<string>();
    const confirmer = (action: AgentAction, signal: AbortSignal) =>
      new Promise<Answer>((resolve) => {
        if (always.has(key(action))) return resolve({ allowed: true });
        const pending: Pending = {
          action,
          resolve: (answer) => {
            if (answer.allowed && answer.always) always.add(key(action));
            setQueue((q) => q.filter((p) => p !== pending));
            resolve(answer);
          },
        };
        signal.addEventListener("abort", () => setQueue((q) => q.filter((p) => p !== pending)), { once: true });
        setQueue((q) => [...q, pending]);
      });
    bridge.confirmers.add(confirmer);
    return () => { bridge.confirmers.delete(confirmer); };
  }, [agent]);
  const current = queue[0];
  if (!current) return null;
  const { action } = current;
  const target = action.label ?? action.ref;
  return (
    <div data-agent-hidden="" className={className}>
      <PermissionPrompt
        key={key(action) + queue.length}
        assistantName={assistantName}
        description={action.confirm}
        action={{ tool: action.component, summary: `${action.action === "press" && action.args[0] ? `Press ${String(action.args[0])}` : `${action.action} ${target}`}`, command: JSON.stringify({ ref: target, action: action.action, args: action.args }), risk: "high" }}
        onDecision={(decision, note) => current.resolve({ allowed: decision !== "deny", note, always: decision === "allow-always" })}
      />
    </div>
  );
}
