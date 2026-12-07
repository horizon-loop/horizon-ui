/* @horizonloop/ui/agent: the agent bridge. An agent reads the components under `<HorizonProvider agent={agent}>` and calls
 * their actions directly, instead of reading pixels or the accessibility tree and clicking. */
export { createAgent } from "./createAgent";
export { agentTools, type AgentTool } from "./tools";
export { registerTools } from "./webmcp";
export { AgentConfirm } from "./AgentConfirm";
export { MANIFEST } from "./manifest.gen";
export type {
  ActResult, Agent, AgentAction, AgentChange, AgentComponent, AgentItem, AgentOptions, AgentStep, KindManifest, ObservedChange,
  QueryInput, QueryResult, StepResult,
} from "./types";
export type { ChangeDetails, ChangeSource } from "../lib/changeDetails";
