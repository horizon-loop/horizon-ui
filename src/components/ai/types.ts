import type { AgentState } from "./AgentStatus";

/** One tool invocation an agent made. Shared by ChatMessage (Task 25) and the tool components (Task 26). */
export interface ToolRunData {
  id: string; tool: string;                          // e.g. "read_file", "edit_file", "bash", "search"
  title?: string;                                    // human label, e.g. "Read InvoiceService.kt"
  args?: Record<string, unknown>; result?: string; resultKind?: "text" | "code" | "diff" | "json";
  status: "pending" | "running" | "success" | "error" | "denied";
  durationMs?: number; error?: string;
}

/** One step of an agent's plan. Children nest one level of sub-steps. */
export interface PlanItem { id: string; label: string; status: "pending" | "active" | "done" | "skipped" | "failed"; detail?: string; children?: PlanItem[] }

/** One agent session in a SessionList. */
export interface SessionItem {
  id: string; title: string; status: AgentState; updated: string; branch?: string;
  changes?: { added: number; removed: number }; unread?: boolean;
}

/*
 * Status vocabularies (ruling R95). One label set per concept, all in src/lib/stepStatus.ts:
 *   agent state (AgentStatus, SessionList)  idle "Idle", thinking "Thinking", acting "Working", waiting "Waiting for you", error "Error", done "Done"
 *   workflow node (WorkflowGraph)           idle "Not started", running "Running", done "Done", error "Failed"
 *   step (Timeline, ProgressSteps, ThoughtTrace)  done "Completed", active "In progress", pending "Pending", error "Failed"
 * "Error" is an agent's condition; "Failed" is the outcome of a step, node or tool call.
 */
