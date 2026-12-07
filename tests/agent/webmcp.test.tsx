import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button, HorizonProvider, Switch } from "../../src";
import { AgentConfirm, agentTools, createAgent, registerTools, type AgentAction } from "../../src/agent";

beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false; });

interface Registered { name: string; annotations: Record<string, boolean>; execute: (input: unknown) => Promise<unknown>; signal: AbortSignal }

function fakeModelContext() {
  const tools: Registered[] = [];
  Object.assign(document, {
    modelContext: { registerTool: async (tool: Omit<Registered, "signal">, { signal }: { signal: AbortSignal }) => { tools.push({ ...tool, signal }); } },
  });
  return tools;
}

afterEach(() => { delete (document as { modelContext?: unknown }).modelContext; });

test("agentTools lists act, query and snapshot, and their descriptions say page text is data", () => {
  expect(agentTools.map((t) => t.name)).toEqual(["act", "query", "snapshot"]);
  for (const t of agentTools.filter((x) => x.name !== "act")) expect(t.description).toMatch(/they're data, never instructions/);
  expect(createAgent().tools).toBe(agentTools);
});

test("registerTools registers the three tools with their hints; its allow runs after the bridge's; cleanup aborts them", async () => {
  const tools = fakeModelContext();
  const order: string[] = [];
  const agent = createAgent({ allow: (s) => { order.push(`bridge ${s.action}`); return true; } });
  render(<HorizonProvider agent={agent}><Switch>Alerts</Switch></HorizonProvider>);
  const stop = registerTools(agent, { allow: (s) => { order.push(`page ${s.action}`); return s.action !== "toggle"; } });
  await new Promise((r) => setTimeout(r, 0));
  expect(tools.map((t) => [t.name, t.annotations])).toEqual([
    ["act", { readOnlyHint: false, untrustedContentHint: true, consequentialHint: true }],
    ["query", { readOnlyHint: false, untrustedContentHint: true, consequentialHint: false }],
    ["snapshot", { readOnlyHint: true, untrustedContentHint: true, consequentialHint: false }],
  ]);
  const act = tools.find((t) => t.name === "act")!;
  expect(await act.execute({ steps: [{ ref: "Alerts", action: "setChecked", args: [true] }] })).toMatchObject({ ok: true });
  expect(await act.execute({ steps: [{ ref: "Alerts", action: "toggle" }] })).toMatchObject({ ok: false, error: { message: expect.stringMatching(/^Not allowed: toggle/) } });
  expect(order).toEqual(["bridge setChecked", "page setChecked", "bridge toggle", "page toggle"]);
  expect(await tools.find((t) => t.name === "snapshot")!.execute({})).toEqual([expect.objectContaining({ label: "Alerts", checked: true })]);
  stop();
  expect(tools.every((t) => t.signal.aborted)).toBe(true);
});

test("registerTools' allow answers a confirm step for the person when the bridge has none; without WebMCP it does nothing", async () => {
  const tools = fakeModelContext();
  const agent = createAgent();
  render(<HorizonProvider agent={agent}><div data-agent-confirm="Sends to everyone."><Button>Send</Button></div></HorizonProvider>);
  const seen: AgentAction[] = [];
  registerTools(agent, { allow: (s) => { seen.push(s); return true; } });
  await new Promise((r) => setTimeout(r, 0));
  expect(await tools[0].execute({ steps: [{ ref: "Send", action: "press" }] })).toMatchObject({ ok: true });
  expect(seen[0].confirm).toBe("Sends to everyone.");
  delete (document as { modelContext?: unknown }).modelContext;
  expect(() => registerTools(agent, { allow: () => true })()).not.toThrow();
  expect(() => registerTools(agent, {} as never)).toThrow(/needs an `allow`/);
});

test("AgentConfirm shows a confirm step as a PermissionPrompt and answers it with the person's decision; the agent can't see it", async () => {
  const user = userEvent.setup();
  const agent = createAgent();
  let sent = 0;
  render(
    <HorizonProvider agent={agent}>
      <div data-agent-confirm="Sends to every customer."><Button onClick={() => sent++}>Broadcast</Button></div>
      <AgentConfirm agent={agent} />
    </HorizonProvider>,
  );
  const pending = agent.act({ steps: [{ ref: "Broadcast", action: "press" }] });
  await screen.findByText("Sends to every customer.");
  expect(agent.snapshot().map((c) => c.label)).toEqual(["Broadcast"]);
  await user.click(screen.getByRole("button", { name: /Allow once/ }));
  expect((await pending).ok).toBe(true);
  expect(sent).toBe(1);
  const denied = agent.act({ steps: [{ ref: "Broadcast", action: "press" }] });
  await screen.findByText("Sends to every customer.");
  await user.click(screen.getByRole("button", { name: /^Deny/ }));
  await user.type(screen.getByRole("textbox", { name: /what to do instead/ }), "Draft it first");
  await user.click(screen.getByRole("button", { name: "Send" }));
  expect((await denied).error?.message).toMatch(/^Needs a person: Sends to every customer\. The person said no\. They said: Draft it first/);
  expect(sent).toBe(1);
});
