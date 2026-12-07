import { createContext, useContext, useEffect, useRef } from "react";
import type { Context } from "react";
import { AGENT_KEY, type AgentHost, type AgentNode, type AgentNodeSpec } from "./agentKey";

export { AGENT_KEY };
export type { AgentHost, AgentItem, AgentNode, AgentNodeSpec, AgentRegistry } from "./agentKey";

/* Both contexts live on globalThis under registered symbols, so every copy of this module shares them: the package's
 * client entry, @horizonloop/ui/behaviors (bundled apart) and a second copy of the package an app's bundler pulled in. */
const shared = globalThis as { [key: symbol]: unknown };
const CONTEXT = Symbol.for("horizonui.agent.context");
const PART = Symbol.for("horizonui.agent.part");

export const AgentContext = (shared[CONTEXT] ??= createContext<AgentHost | null>(null)) as Context<AgentHost | null>;

/** True inside a part another component already registers (a menu's trigger button), so that part stays out. */
export const AgentPart = (shared[PART] ??= createContext(false)) as Context<boolean>;

/** Registers a mounted component with the bridge of the nearest `HorizonProvider agent`. `read` runs only when a bridge is
 * there; without one this is a context read. Inside an AgentPart (a part another component registers) it stays out.
 * Returns `sync`: call it after a change the component doesn't re-render for (an uncontrolled field's text). */
export function useAgentNode(read: () => AgentNodeSpec): () => void {
  const part = useContext(AgentPart);
  const host = useContext(AgentContext);
  const registry = part ? undefined : host?.[AGENT_KEY];
  const latest = useRef(read);
  latest.current = read;
  const node = useRef<AgentNode>(null);
  node.current ??= { read: () => latest.current() };
  useEffect(() => registry?.register(node.current!), [registry]);
  // After each commit the bridge compares the state with what it last saw and reports what changed.
  const sync = () => registry?.changed(node.current!);
  useEffect(sync);
  return sync;
}
