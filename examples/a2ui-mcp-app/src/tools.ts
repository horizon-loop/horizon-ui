/* What the MCP server's tools answer, without the server: a tool result that draws A2UI messages, and the agent's side of
 * a user action. No Node APIs, so horizonui.dev runs the same code as the server when it hosts the app in the page. */
import type { AgentToRendererMessage } from "@a2ui/agent";

export const A2UI_MIME_TYPE = "application/a2ui+json";

/** The part of MCP's CallToolResult these tools return, spelled out so the site can import this file without the MCP SDK. */
export interface CallToolResult {
  [key: string]: unknown;
  content: ({ type: "text"; text: string } | { type: "resource"; resource: { uri: string; mimeType: string; text: string } })[];
  isError?: boolean;
}

/** A user action on a surface, as the app sends it to `horizonui_action`. */
export interface SurfaceAction { name: string; surfaceId: string; context?: Record<string, unknown> }

/** A tool result that draws `messages`: a line for the model, and the messages as an A2UI embedded resource. */
export function surfaceResult(text: string, messages: AgentToRendererMessage[], uri = "a2ui://horizonui/surface"): CallToolResult {
  return {
    content: [
      { type: "text", text },
      { type: "resource", resource: { uri, mimeType: A2UI_MIME_TYPE, text: JSON.stringify(messages) } },
    ],
  };
}

/** The agent's side of a user action. The approval card's decision updates the card; other actions are acknowledged
 * for the model to act on. `check` validates the update against the catalog before it is sent (the server passes
 * `validatePayload`). */
export function answerAction(action: SurfaceAction, check: (messages: AgentToRendererMessage[]) => void = () => {}): CallToolResult {
  const context = action.context ?? {};
  // The approval example's card: its status line follows the decision.
  if (action.name === "approval.decided" && action.surfaceId === "approval") {
    const allowed = typeof context.decision === "string" && context.decision.startsWith("allow");
    const detail = allowed ? "Running the migration" : "Stopped: the migration was denied";
    const update: AgentToRendererMessage[] = [
      {
        version: "1.0",
        updateComponents: {
          surfaceId: action.surfaceId,
          components: [{
            id: "status", component: "AgentStatus", state: allowed ? "acting" : "idle", name: "Apollo", model: "apollo-deep",
            detail: { "@path": "/run/detail" }, elapsedMs: { "@path": "/run/elapsedMs" },
          }],
        },
      },
      { version: "1.0", updateDataModel: { surfaceId: action.surfaceId, path: "/run/detail", value: detail } },
    ];
    check(update);
    return surfaceResult(`The user decided: ${String(context.decision)}. ${detail}.`, update, `a2ui://horizonui/${action.surfaceId}/update`);
  }
  return { content: [{ type: "text", text: `The user sent ${action.name} on ${action.surfaceId} with ${JSON.stringify(context)}.` }] };
}
