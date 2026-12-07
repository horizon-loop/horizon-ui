import { render, screen } from "@testing-library/react";
import { Button, HorizonProvider, Switch } from "../../src";
import { createAgent, type AgentAction, type AgentOptions } from "../../src/agent";

beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false; });

function mount(options: AgentOptions) {
  const agent = createAgent(options);
  render(<HorizonProvider agent={agent}><Switch>Alerts</Switch><div data-agent-confirm="Sends to every customer."><Button>Send</Button></div></HorizonProvider>);
  return agent;
}

test("allow sees every resolved action, confirm text included, and may answer with a promise", async () => {
  const asked: AgentAction[] = [];
  const agent = mount({ allow: async (step) => { asked.push(step); return true; } });
  const result = await agent.act({ steps: [{ ref: "Alerts", action: "setChecked", args: [true] }, { ref: "Send", action: "press" }] });
  expect(result.ok).toBe(true);
  expect(asked).toEqual([
    { ref: expect.stringMatching(/^c\d+$/), component: "Switch", label: "Alerts", action: "setChecked", args: [true] },
    { ref: expect.stringMatching(/^c\d+$/), component: "Button", label: "Send", action: "press", args: [], confirm: "Sends to every customer." },
  ]);
});

test("a refusal fails the step and changes nothing; a no on a confirm step says the person said no", async () => {
  const agent = mount({ allow: (step) => step.action !== "setChecked" && !step.confirm });
  const plain = await agent.act({ steps: [{ ref: "Alerts", action: "setChecked", args: [true] }] });
  expect(plain.error!.message).toMatch(/^Not allowed: setChecked on Alerts was refused\./);
  expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false");
  const marked = await agent.act({ steps: [{ ref: "Send", action: "press" }] });
  expect(marked.error!.message).toMatch(/^Needs a person: Sends to every customer\. The person said no\./);
});

test("allow that never answers fails the step at the timeout and aborts its signal", async () => {
  let signal: AbortSignal | undefined;
  const agent = mount({ timeout: 30, allow: (_step, ctx) => { signal = ctx.signal; return new Promise<boolean>(() => {}); } });
  const result = await agent.act({ steps: [{ ref: "Alerts", action: "toggle" }] });
  expect(result.error!.message).toMatch(/^Nobody answered in time: toggle on Alerts didn't run\./);
  expect(signal!.aborted).toBe(true);
  expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false");
});

test("the call's own signal cancels a step waiting on allow, and the steps after it don't run", async () => {
  const controller = new AbortController();
  const agent = mount({ allow: () => new Promise<boolean>(() => {}) });
  const pending = agent.act({ steps: [{ ref: "Alerts", action: "toggle" }, { ref: "Send", action: "press" }] }, { signal: controller.signal });
  setTimeout(() => controller.abort(), 10);
  const result = await pending;
  expect(result.error).toMatchObject({ step: 0 });
  expect(result.error!.message).toMatch(/^Cancelled\. 1 step after it didn't run\./);
});

test("calls queue in order", async () => {
  const order: string[] = [];
  const agent = mount({ allow: async (step) => { await new Promise((r) => setTimeout(r, step.action === "toggle" ? 20 : 0)); order.push(step.action); return !step.confirm; } });
  await Promise.all([agent.act({ steps: [{ ref: "Alerts", action: "toggle" }] }), agent.act({ steps: [{ ref: "Alerts", action: "setChecked", args: [false] }] })]);
  expect(order).toEqual(["toggle", "setChecked"]);
});
