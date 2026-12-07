import type { RefObject } from "react";

/* Components meet the agent bridge (`@horizonloop/ui/agent`) through these keys, not a shared module, so dist/client.js,
 * dist/agent.js and the browser globals each work with the others even when bundled apart. */
export const AGENT_KEY: unique symbol = Symbol.for("horizonui.agent") as never;
/** Set on a text field's element while the bridge writes it, so the field's change reports source "agent". */
export const AGENT_WRITE: unique symbol = Symbol.for("horizonui.agent.write") as never;

/** One choice a component offers: what `setValue` takes (its label or value) and what the snapshot lists. */
export interface AgentItem { value: string; label: string; disabled?: boolean }

/** What a mounted component tells the bridge: raw facts, read when the bridge needs them. The bridge (src/agent/adapters.ts)
 * turns them into actions per kind, so the code for those stays out of apps that never import it. */
export interface AgentNodeSpec {
  /** Component kind as exported, like "Switch" or "Select". */
  kind: string;
  /** The element the component is: its accessible name, visibility, row and marks come from it. */
  element: RefObject<Element | null> | (() => Element | null);
  /** Exposed state, like `{ checked: true }` or `{ value: "private" }`. */
  state?: Record<string, unknown>;
  /** The component's setter for its state (an overlay's: for `open`). The bridge calls it with source "agent". */
  set?: (value: never, source: "agent") => unknown;
  /** Its choices as the component holds them: options, tab or accordion items, menu items. */
  items?: readonly unknown[];
  /** Its closed items hide other components (tabs, accordion sections): the bridge looks behind them. */
  reveals?: boolean;
  /** The value is private (a password, a one-time code, a card number): the bridge shows "[redacted]" once filled. */
  secret?: boolean;
  disabled?: boolean;
  /** An accessible name when the element has none of its own. */
  label?: string;
  /** Looks like a destructive action (a danger Button): counts as confirm-marked while the bridge's guards are on. */
  danger?: boolean;
  /** An overlay (dialog, popover): while open, the snapshot adds its text and its buttons' labels. */
  overlay?: boolean;
  /** Kind-specific facts the bridge's adapter reads (ConfirmPopover's labels and onConfirm). */
  extra?: Record<string, unknown>;
  /** A custom component's actions by name, called as given (built-in kinds leave this out). */
  actions?: Record<string, (...args: never[]) => unknown>;
}

/** A registered component: `read()` returns its current spec. */
export interface AgentNode { read(): AgentNodeSpec }

/** The registry a bridge carries under AGENT_KEY. */
export interface AgentRegistry {
  register(node: AgentNode): () => void;
  /** The component committed a render: the registry compares its state with the last it saw. */
  changed(node: AgentNode): void;
}

/** An object components can register with: `createAgent()` from `@horizonloop/ui/agent` returns one. */
export interface AgentHost { readonly [AGENT_KEY]?: AgentRegistry }
