/* A scripted A2UI scenario: what a user asks, what the agent says, and the surface it answers with. The engine
 * (./agent.ts) streams the surface as real A2UI 1.0 messages: createSurface, the data model, the components, then the
 * root's children one by one, then live data-model updates. Every component must exist in a2ui/catalog.json. */

/** One A2UI component in its flat form: `{ id, component, ...props }`; children are ids. */
export type A2uiComponent = { id: string; component: string } & Record<string, unknown>;

/** One data-model change: a JSON Pointer into the surface's data and the value to put there. */
export interface DataPatch { path: string; value: unknown }

export interface Scenario {
  id: string;
  /** The kind of UI, shown as a tag: "Approval", "Form", "Dashboard", "Table", "Chart", "Diff", "Plan", "Question"… */
  kind: string;
  /** A short name for galleries: "Billing migration approval". */
  title: string;
  /** What the user types to the agent. */
  prompt: string;
  /** The agent's one-sentence answer above the surface (markdown). */
  reply: string;
  /** The component list. The root is `{ id: "root", component: "Column", children: [...] }`; its children stream in one by one. */
  components: A2uiComponent[];
  /** The initial data model, sent to "/" before the components. */
  data?: Record<string, unknown>;
  /** Live updates once the surface is on screen: called every tick (1 s) with the tick number from 0; return patches.
   * Keep values plausible and bounded: progress that finishes, counters that settle, metrics that drift. */
  live?: (tick: number) => DataPatch[];
}
