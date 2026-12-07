/* The agent bridge: a registry of the components mounted under `<HorizonProvider agent={agent}>`, and the four methods an
 * agent calls. Components find the registry under AGENT_KEY on the agent object (see src/lib/useAgentNode.ts). */
import { AGENT_KEY, type AgentNode, type AgentRegistry } from "../lib/agentKey";
import { act, type Confirmer } from "./act";
import { MANIFEST } from "./manifest.gen";
import { query } from "./query";
import { agentTools } from "./tools";
import { allowing } from "./webmcp";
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
  /** Registered while the bridge looked behind a closed place: not remembered when it leaves. */
  forLook?: boolean;
  /** The state as the registry last saw it, to report what a render changed. */
  seen?: Record<string, unknown>;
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
  /** Mounted AgentConfirm prompts: a confirm step without `allow` asks the newest. */
  confirmers: Set<Confirmer>;
  options: AgentOptions;
  guards: boolean;
  timeout: number;
  /** True while the bridge looks behind closed places: what mounts only for a look isn't remembered when it leaves. */
  looking: boolean;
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
    confirmers: new Set(),
    options,
    guards: options.guards ?? true,
    timeout: options.timeout ?? DEFAULT_TIMEOUT,
    version: 0,
    looking: false,
    next: 0,
  };
  const include = new Set(options.include ?? []);

  const registry: AgentRegistry = {
    register(node) {
      const kind = node.read().kind;
      const manifest = MANIFEST[kind];
      if (manifest && !manifest.auto && !include.has(kind)) return () => {};
      const entry: Entry = { node, ref: "", order: ++bridge.next, seen: { ...node.read().state }, forLook: bridge.looking };
      bridge.entries.set(node, entry);
      const v = view(bridge, entry);
      const sig = signature(v);
      const taken = new Set([...bridge.entries.values()].map((e) => e.ref));
      const known = bridge.refs.get(sig);
      entry.ref = known && !taken.has(known) ? known : `c${entry.order}`;
      // A component back for a look only keeps its remembered entry: the look puts it away again.
      if (!bridge.looking) bridge.remembered = bridge.remembered.filter((r) => r.ref !== entry.ref);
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
        if (entry.secret || entry.forLook) return;
        bridge.remembered = [...bridge.remembered.filter((r) => r.ref !== entry.ref), { ...last, offPage: true as const, actions: [] }].slice(-REMEMBER);
      };
    },
    changed(node) {
      const entry = bridge.entries.get(node);
      if (!entry) return;
      const state = node.read().state ?? {};
      const seen = entry.seen ?? {};
      entry.seen = { ...state };
      const keys = Object.keys(state).filter((k) => JSON.stringify(state[k]) !== JSON.stringify(seen[k]));
      if (!keys.length) return;
      const v = view(bridge, entry);
      if (!v.shown || v.hidden) return;
      describe(v);
      for (const key of keys) {
        const shown = (x: unknown) => (v.secret && key !== "open" ? redactValue(x) : x);
        const change: ObservedChange = {
          ref: entry.ref, component: v.spec.kind, key, value: shown(state[key]), previous: shown(seen[key]),
          source: bridge.acting.has(node) ? "agent" : "user",
          ...(v.label ? { label: v.label } : {}),
          ...(v.row ? { row: v.row } : {}),
        };
        for (const listener of bridge.listeners) listener(change);
      }
    },
  };

  // act and query run one at a time, in the order they were called.
  let queue: Promise<unknown> = Promise.resolve();
  const enqueue = <T>(run: () => Promise<T>): Promise<T> => {
    const result = queue.then(run, run);
    queue = result.catch(() => undefined);
    return result;
  };

  const agent: Agent = {
    [AGENT_KEY]: registry,
    snapshot: () => snapshot(bridge),
    act: (input, opts) => enqueue(() => act(bridge, input, opts?.signal)),
    query: (input) => enqueue(() => query(bridge, input)),
    subscribe(listener) {
      bridge.listeners.add(listener);
      return () => { bridge.listeners.delete(listener); };
    },
    tools: agentTools,
  };
  allowing.set(agent, {
    act: (input, allow, signal) => enqueue(() => act(bridge, input, signal, allow)),
    query: (input, allow) => enqueue(() => query(bridge, input, allow)),
  });
  bridges.set(agent, bridge);
  return agent;
}

/** Each agent's state, for AgentConfirm to add its prompt. */
export const bridges = new WeakMap<Agent, Bridge>();
