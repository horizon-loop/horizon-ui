import { createContext, isValidElement, useContext, useEffect, useRef, type ReactNode } from "react";
import { AGENT_KEY, type AgentHost, type AgentItem, type AgentNode, type AgentNodeSpec } from "./agentKey";

export { AGENT_KEY };
export type { AgentHost, AgentItem, AgentNode, AgentNodeSpec, AgentRegistry } from "./agentKey";

export const AgentContext = createContext<AgentHost | null>(null);

/** True inside a part another component already registers (a menu's trigger button), so that part stays out. */
export const AgentPart = createContext(false);

/** Registers a mounted component with the bridge of the nearest `HorizonProvider agent`. `read` runs only when a bridge is
 * there; without one this is a context read. Pass `enabled: false` for a part another component registers. Returns `sync`:
 * call it after a change the component doesn't re-render for (an uncontrolled field's text), so subscribers hear it. */
export function useAgentNode(read: () => AgentNodeSpec, enabled = true): () => void {
  const registry = useContext(AgentContext)?.[AGENT_KEY];
  const owned = useContext(AgentPart);
  const active = registry && enabled && !owned ? registry : undefined;
  const latest = useRef(read);
  latest.current = read;
  const node = useRef<AgentNode | null>(null);
  node.current ??= { read: () => latest.current() };
  const state = useRef<Record<string, unknown> | undefined>(undefined);
  useEffect(() => {
    if (!active) return;
    state.current = latest.current().state;
    return active.register(node.current!);
  }, [active]);
  const sync = useRef(() => {});
  sync.current = () => {
    if (!active) return;
    const next = latest.current().state;
    const prev = state.current;
    state.current = next;
    if (!next || !prev) return;
    for (const key of Object.keys(next)) {
      if (!Object.is(next[key], prev[key]) && JSON.stringify(next[key]) !== JSON.stringify(prev[key])) active.changed(node.current!, key, next[key], prev[key]);
    }
  };
  useEffect(() => sync.current());
  const stable = useRef(() => sync.current());
  return stable.current;
}

/** Plain text of a React node (an option's label), for item labels the bridge matches against. */
export function nodeText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (isValidElement(node)) return nodeText((node.props as { children?: ReactNode }).children);
  return "";
}

/** Items from options whose labels are React nodes. */
export const itemsOf = (options: readonly { value: string; label: ReactNode; disabled?: boolean }[]): AgentItem[] =>
  options.map((o) => ({ value: o.value, label: nodeText(o.label) || o.value, ...(o.disabled ? { disabled: true } : {}) }));

/** Clicks the button inside `root` whose text or aria-label is `text` (case and spacing aside). */
export function pressButton(root: Element | null | undefined, text: string): void {
  const want = text.trim().toLowerCase().replace(/\s+/g, " ");
  const buttons = [...(root?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
  const name = (b: HTMLButtonElement) => (b.textContent?.trim() || b.getAttribute("aria-label") || "").toLowerCase().replace(/\s+/g, " ");
  const button = buttons.find((b) => name(b) === want);
  if (!button) throw new Error(`there is no button "${text}". Buttons: ${buttons.map(name).filter(Boolean).join(", ") || "none"}.`);
  if (button.disabled) throw new Error(`"${text}" is disabled.`);
  button.click();
}
