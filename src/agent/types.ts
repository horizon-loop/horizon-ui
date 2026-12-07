import type { ChangeSource } from "../lib/changeDetails";
import type { AgentHost, AgentItem } from "../lib/agentKey";
import type { AgentTool } from "./tools";

export type { AgentItem, AgentNodeSpec } from "../lib/agentKey";

/** An action argument: a JSON type, `item` (a choice's value or label) or `text` (a button's or item's text). */
export type ArgKind = "string" | "number" | "boolean" | "stringList" | "item" | "text";

/** One kind in the generated manifest: state keys with their kinds, actions with their arguments (`?` optional). */
export interface KindManifest {
  state: Record<string, ArgKind>;
  actions: Record<string, string[]>;
  auto: boolean;
  secret?: true;
  reveals?: true;
  guarded?: true;
  /** A person's decision: an agent reads it, and every action fails with "Needs a person". */
  person?: true;
}

/** One registered component as an agent sees it. State keys (`value`, `checked`, `open` …) sit beside the fields below. */
export interface AgentComponent {
  ref: string;
  component: string;
  label?: string;
  /** Text of the row it sits on (a menu beside a person's name): up to 200 characters. */
  row?: string;
  /** The labelled regions around it, outermost first, when another component shares its label or it left the page. */
  section?: string;
  items?: AgentItem[];
  /** How many items it has when there are more than 10 and `items` is left out. */
  more?: number;
  /** An open overlay's text (title, description, body), up to 1,500 characters. */
  text?: string;
  buttons?: string[];
  disabled?: true;
  /** A person must make this change: the text of its `data-agent-confirm` marks, or of a guard. */
  confirm?: string;
  /** A remembered component that left the page, with the state it had. */
  offPage?: true;
  actions: string[];
  [state: string]: unknown;
}

/** One action an agent asks `act` to run. `ref` is a snapshot ref, a label, row text, an item or a kind. */
export interface AgentStep {
  ref: string;
  action: string;
  args?: unknown[];
}

/** A resolved step, as `allow` sees it. */
export interface AgentAction {
  ref: string;
  component: string;
  label?: string;
  action: string;
  args: unknown[];
  confirm?: string;
}

export interface AgentChange {
  ref: string;
  component: string;
  label?: string;
  key: string;
  value: unknown;
}

export interface StepResult {
  step: number;
  ref: string;
  result?: unknown;
  changes?: AgentChange[];
  /** Components that left the page during the step. */
  gone?: string[];
}

export interface ActResult {
  ok: boolean;
  error?: { step: number; message: string };
  steps: StepResult[];
  /** Components acted on that are still open. */
  open?: string[];
  /** Components that appeared during the call and are still on the page. */
  appeared?: string[];
  /** Every field's value or checked state after the call, keyed by ref and label ("c1 Project name"). */
  values: Record<string, unknown>;
}

/** A change a component reported, from a person or an agent. */
export interface ObservedChange {
  ref: string;
  component: string;
  label?: string;
  row?: string;
  key: string;
  value: unknown;
  previous: unknown;
  source: ChangeSource;
}

export interface QueryInput {
  /** Matches labels and row text by whole words, and items by substring. */
  text?: string;
  /** One component by ref or label: returns it with up to 50 of its items. */
  within?: string;
  /** Keeps one kind, like "Select". */
  kind?: string;
  /** With `within`: skips that many items. */
  from?: number;
  closed?: boolean;
}

export type QueryResult = AgentComponent[] | { error: string };

export interface AgentOptions {
  /** Decides whether a resolved action may run. Required for a step with `confirm`; without it those fail with "Needs a person". */
  allow?: (step: AgentAction, context: { signal: AbortSignal }) => boolean | Promise<boolean>;
  /** How long a step waits for `allow`, in ms. Default 5 minutes; then the step fails and the signal aborts. */
  timeout?: number;
  /** Opt-in kinds that register too, like "Question" or "DataGrid". */
  include?: string[];
  /** `danger` Buttons and ConfirmPopover count as confirm-marked without a mark. Default true. */
  guards?: boolean;
}

/** The bridge `createAgent()` returns. Pass it to `<HorizonProvider agent={agent}>`. */
export interface Agent extends AgentHost {
  /** The components on the page now, with their state and actions. */
  snapshot(): AgentComponent[];
  /** Runs steps in order and stops at the first that fails. Calls queue in order. */
  act(input: { steps: AgentStep[] }, options?: { signal?: AbortSignal }): Promise<ActResult>;
  /** Finds components and their choices without listing the page. */
  query(input: QueryInput): Promise<QueryResult>;
  /** Reports each settled change, from a person or an agent. Returns the unsubscribe. */
  subscribe(listener: (change: ObservedChange) => void): () => void;
  /** The three tools' definitions (`agentTools`), so an agent that finds the bridge can read how to call it. */
  readonly tools: readonly AgentTool[];
}
