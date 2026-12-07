/* registerTools: the bridge's three tools for the agent built into the browser, through WebMCP's
 * `document.modelContext.registerTool` (the draft moved it off `navigator` in May 2026). Where the browser has no
 * modelContext it does nothing. */
import type { Allow } from "./act";
import { agentTools } from "./tools";
import type { Agent } from "./types";

/** act and query that also ask registerTools' own `allow`, after the bridge's. */
export const allowing = new WeakMap<Agent, {
  act: (input: Parameters<Agent["act"]>[0], allow: Allow, signal?: AbortSignal) => ReturnType<Agent["act"]>;
  query: (input: Parameters<Agent["query"]>[0], allow: Allow) => ReturnType<Agent["query"]>;
}>();

interface ModelContext { registerTool(tool: object, options: { signal: AbortSignal }): Promise<void> | void }

/** Registers snapshot, act and query with the browser's agent. `allow` is required: the browser's agent isn't one you wrote,
 * so it decides each step that agent asks for, after the bridge's own `allow`; a step with `confirm` is one the page marked
 * for a person, and `true` answers for them. Returns the cleanup that unregisters the tools. */
export function registerTools(agent: Agent, { allow }: { allow: Allow }): () => void {
  if (typeof allow !== "function") throw new Error("registerTools needs an `allow` that decides each step.");
  const context = (globalThis.document as (Document & { modelContext?: ModelContext }) | undefined)?.modelContext;
  const controller = new AbortController();
  const internal = allowing.get(agent);
  for (const tool of agentTools) {
    const execute = async (input: never, ctx?: { signal?: AbortSignal }) => {
      try {
        if (tool.name === "snapshot") return agent.snapshot();
        if (tool.name === "act") return await internal!.act(input, allow, ctx?.signal);
        return await internal!.query(input, allow);
      } catch (thrown) {
        // A thrown error reaches the browser's agent with no message: answer in the shape a failed call has.
        const message = (thrown as Error)?.message ?? String(thrown);
        return tool.name === "act" ? { ok: false, error: { step: 0, message } } : { error: message };
      }
    };
    if (!context) continue;
    // Chromium's registerTool returns nothing; the draft returns a promise. Either way a failure is reported, not thrown.
    Promise.resolve()
      .then(() =>
        context.registerTool(
          {
            ...tool,
            // Results hold page text people wrote, and act can press any button, like one that deletes.
            annotations: { readOnlyHint: tool.name === "snapshot", untrustedContentHint: true, consequentialHint: tool.name === "act" },
            execute,
          },
          { signal: controller.signal },
        ),
      )
      .catch((error: { name?: string }) => {
        // A permissions policy that turns WebMCP off, or an unregister before the browser finished, isn't a mistake.
        if (error?.name !== "NotAllowedError" && error?.name !== "AbortError") console.warn(`HorizonUI registerTools couldn't register ${tool.name}.`, error);
      });
  }
  return () => controller.abort();
}
