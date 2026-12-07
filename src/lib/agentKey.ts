import type { RefObject } from "react";

/* Components meet the agent bridge (`@horizonloop/ui/agent`) through this key on the agent object, not a shared module, so
 * dist/client.js, dist/agent.js and the browser globals each work with the others even when bundled apart. */
export const AGENT_KEY: unique symbol = Symbol.for("horizonui.agent") as never;

/** One choice a component offers: what `setValue` takes (its label or value) and what the snapshot lists. */
export interface AgentItem { value: string; label: string; disabled?: boolean }

/** What a mounted component tells the bridge, read when the bridge needs it. */
export interface AgentNodeSpec {
  /** Component kind as exported, like "Switch" or "Select". */
  kind: string;
  /** The element the component is: its accessible name, visibility, row and marks come from it. */
  element: RefObject<Element | null> | (() => Element | null);
  /** Exposed state, like `{ checked: true }` or `{ value: "private" }`. */
  state?: Record<string, unknown>;
  /** What an agent can call, by action name (`setValue`, `setChecked`, `press`, `open` …). Setters pass source "agent". */
  actions: Record<string, (...args: never[]) => unknown>;
  items?: AgentItem[];
  /** Item values whose content mounts only while that item is open (closed tabs and sections). */
  reveals?: string[];
  /** The value is private (a password, a one-time code, a card number): the bridge shows "[redacted]" once filled. */
  secret?: boolean;
  disabled?: boolean;
  /** An accessible name when the element has none of its own (a menu named by its trigger). */
  label?: string;
  /** Confirm text the component carries without a `data-agent-confirm` mark while the bridge's guards are on (a danger
   * Button, ConfirmPopover's confirm). */
  guard?: string;
  /** An overlay (dialog, popover): while open, the snapshot adds its text and its buttons' labels. */
  overlay?: boolean;
}

/** A registered component: `read()` returns its current spec. */
export interface AgentNode { read(): AgentNodeSpec }

/** The registry a bridge carries under AGENT_KEY. */
export interface AgentRegistry {
  register(node: AgentNode): () => void;
  changed(node: AgentNode, key: string, value: unknown, previous: unknown): void;
}

/** An object components can register with: `createAgent()` from `@horizonloop/ui/agent` returns one. */
export interface AgentHost { readonly [AGENT_KEY]?: AgentRegistry }

