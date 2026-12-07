import { render } from "@testing-library/react";
import { useState } from "react";
import { HorizonProvider, Switch } from "../../src";
import { createAgent } from "../../src/agent";
import { useAgentNode } from "../../src/lib/useAgentNode";

beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false; });

test("a component registers on mount, leaves on unmount, and a returning one keeps its ref", async () => {
  const agent = createAgent();
  let show: (v: boolean) => void = () => {};
  function Page() {
    const [on, setOn] = useState(true);
    show = setOn;
    return on ? <Switch>Alerts</Switch> : null;
  }
  render(<HorizonProvider agent={agent}><Page /></HorizonProvider>);
  const [first] = agent.snapshot();
  expect(first).toMatchObject({ component: "Switch", label: "Alerts" });
  show(false);
  await new Promise((r) => setTimeout(r, 0));
  expect(agent.snapshot()).toEqual([expect.objectContaining({ ref: first.ref, offPage: true, actions: [] })]);
  show(true);
  await new Promise((r) => setTimeout(r, 0));
  expect(agent.snapshot()).toEqual([expect.objectContaining({ ref: first.ref, label: "Alerts", actions: ["setChecked", "toggle"] })]);
});

test("switching the provider's bridge moves the registration", async () => {
  const a = createAgent();
  const b = createAgent();
  let pick: (x: typeof a) => void = () => {};
  function Root() {
    const [agent, setAgent] = useState(a);
    pick = setAgent;
    return <HorizonProvider agent={agent}><Switch>Alerts</Switch></HorizonProvider>;
  }
  render(<Root />);
  expect(a.snapshot()).toHaveLength(1);
  pick(b);
  await new Promise((r) => setTimeout(r, 0));
  expect(b.snapshot()).toHaveLength(1);
  expect(a.snapshot().every((c) => c.offPage)).toBe(true);
});

test("without a bridge on the provider, nothing registers and nothing is read", () => {
  const read = vi.fn(() => ({ kind: "X", element: () => null, actions: {} }));
  function Probe() {
    useAgentNode(read);
    return null;
  }
  render(<HorizonProvider><Probe /></HorizonProvider>);
  expect(read).not.toHaveBeenCalled();
});
