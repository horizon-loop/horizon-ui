/** Spoken status for a step in Timeline and ProgressSteps. */
export const STEP_STATUS_TEXT = { done: "Completed", active: "In progress", pending: "Pending", error: "Failed" } as const;

/** Spoken and visible label of an agent's state (AgentStatus, SessionList). One vocabulary: acting reads "Working". */
export const AGENT_STATE_TEXT = { idle: "Idle", thinking: "Thinking", acting: "Working", waiting: "Waiting for you", error: "Error", done: "Done" } as const;

/** Label of a workflow node's status (WorkflowGraph). A node that has not run is "Not started", not "Waiting" (which is an agent state). */
export const FLOW_STATUS_TEXT = { idle: "Not started", running: "Running", done: "Done", error: "Failed" } as const;
