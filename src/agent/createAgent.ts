/* The agent bridge: a registry of the components mounted under `<HorizonProvider agent={agent}>`, and the four methods an
 * agent calls. Components find the registry under AGENT_KEY on the agent object (see src/lib/useAgentNode.ts). */
import { AGENT_KEY, type AgentNode, type AgentRegistry } from "../lib/agentKey";
import { act } from "./act";
import { MANIFEST } from "./manifest.gen";
import { query } from "./query";
import { redactValue } from "./redact";
import { describe, signature, snapshot, view } from "./snapshot";
import type { Agent, AgentComponent, AgentOptions, ObservedChange } from "./types";

const REMEMBER = 50;
const REMEMBER_REFS = 500;
export const DEFAULT_TIMEOUT = 5 * 60_000;

export interface Entry {
  node: AgentNode;
  ref: string;
  order: number;
  /** The last entry described, kept for when the component leaves the page. */
  last?: AgentComponent;
  secret?: boolean;
}

/** The bridge's state, shared by snapshot, act and query. */
export interface Bridge {
  entries: Map<AgentNode, Entry>;
  /** Components that left the page, with the state they had (secret fields are not kept). */
  remembered: AgentComponent[];
  /** Refs of components that left, by kind, label, row and section, so one that returns keeps its ref. */
  refs: Map<string, string>;
  /** Components an agent is acting on now: their changes report source "agent". */
  acting: Set<AgentNode>;
  listeners: Set<(change: ObservedChange) => void>;
  options: AgentOptions;
  guards: boolean;
  timeout: number;
  /** Bumped on every register and unregister, so a step can wait for what it revealed. */
  version: number;
  next: number;
}

/** Creates a bridge. Pass it to `<HorizonProvider agent={agent}>`; the components below register with it. */
export function createAgent(options: AgentOptions = {}): Agent {
  const bridge: Bridge = {
    entries: new Map(),
    remembered: [],
    refs: new Map(),
    acting: new Set(),
    listeners: new Set(),
    options,
    guards: options.guards ?? true,
    timeout: options.timeout ?? DEFAULT_TIMEOUT,
    version: 0,
    next: 0,
  };
  const include = new Set(options.include ?? []);

  const registry: AgentRegistry = {
    register(node) {
      const kind = node.read().kind;
      const manifest = MANIFEST[kind];
      if (manifest && !manifest.auto && !include.has(kind)) return () => {};
      const entry: Entry = { node, ref: "", order: ++bridge.next };
      bridge.entries.set(node, entry);
      const v = view(bridge, entry);
      const sig = signature(v);
      const taken = new Set([...bridge.entries.values()].map((e) => e.ref));
      const known = bridge.refs.get(sig);
      entry.ref = known && !taken.has(known) ? known : `c${entry.order}`;
      bridge.remembered = bridge.remembered.filter((r) => r.ref !== entry.ref);
      describe(v);
      bridge.version++;
      return () => {
        bridge.entries.delete(node);
        bridge.version++;
        const last = entry.last;
        if (!last) return;
        bridge.refs.delete(sig);
        bridge.refs.set(sig, entry.ref);
        if (bridge.refs.size > REMEMBER_REFS) bridge.refs.delete(bridge.refs.keys().next().value!);
        if (entry.secret || last.ref === "") return;
        bridge.remembered = [...bridge.remembered.filter((r) => r.ref !== entry.ref), { ...last, offPage: true as const, actions: [] }].slice(-REMEMBER);
      };
    },
    changed(node, key, value, previous) {
      const entry = bridge.entries.get(node);
      if (!entry) return;
      const v = view(bridge, entry);
      if (!v.shown || v.hidden) return;
      describe(v);
      const shown = (x: unknown) => (v.secret && key !== "open" ? redactValue(x) : x);
      const change: ObservedChange = {
        ref: entry.ref, component: v.spec.kind, key, value: shown(value), previous: shown(previous),
        source: bridge.acting.has(node) ? "agent" : "user",
        ...(v.label ? { label: v.label } : {}),
        ...(v.row ? { row: v.row } : {}),
      };
      for (const listener of bridge.listeners) listener(change);
    },
  };

  // act and query run one at a time, in the order they were called.
  let queue: Promise<unknown> = Promise.resolve();
  const enqueue = <T>(run: () => Promise<T>): Promise<T> => {
    const result = queue.then(run, run);
    queue = result.catch(() => undefined);
    return result;
  };

  return {
    [AGENT_KEY]: registry,
    snapshot: () => snapshot(bridge),
    act: (input, opts) => enqueue(() => act(bridge, input, opts?.signal)),
    query: (input) => enqueue(() => query(bridge, input)),
    subscribe(listener) {
      bridge.listeners.add(listener);
      return () => { bridge.listeners.delete(listener); };
    },
  };
}
