import { render, screen } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { Button, FormField, HorizonProvider, Switch, TabPanel, Tabs, TextField } from "../../src";
import { createAgent, type Agent } from "../../src/agent";

beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false; });

function mount(node: ReactNode, agent: Agent = createAgent()) {
  render(<HorizonProvider agent={agent}>{node}</HorizonProvider>);
  return agent;
}

test("data-agent-hidden leaves a region out of snapshot, query and subscribe; a step naming it says to ask the person", async () => {
  const agent = mount(<><Switch>Public</Switch><div data-agent-hidden><Switch>Billing alerts</Switch></div></>);
  const seen: string[] = [];
  agent.subscribe((c) => seen.push(c.label ?? ""));
  expect(agent.snapshot().map((c) => c.label)).toEqual(["Public"]);
  expect(await agent.query({ text: "Billing" })).toEqual([]);
  const step = await agent.act({ steps: [{ ref: "Billing alerts", action: "toggle" }] });
  expect(step.error!.message).toBe('"Billing alerts" is hidden from agents (data-agent-hidden): ask the person to do it.');
  screen.getByRole("switch", { name: "Billing alerts" }).click();
  await new Promise((r) => setTimeout(r, 0));
  expect(seen).toEqual([]);
});

test("data-agent-confirm marks join outermost first, and without allow the step needs a person", async () => {
  let pressed = 0;
  const agent = mount(<section data-agent-confirm="Changes billing."><div data-agent-confirm="Charges the card now."><Button onClick={() => pressed++}>Upgrade</Button></div></section>);
  expect(agent.snapshot()[0].confirm).toBe("Changes billing.; Charges the card now.");
  const result = await agent.act({ steps: [{ ref: "Upgrade", action: "press" }] });
  expect(result.error!.message).toMatch(/^Needs a person: Changes billing\.; Charges the card now\./);
  expect(pressed).toBe(0);
});

test("a misspelled mark warns once in development", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const agent = mount(<div data-agent-confim="typo"><Button>Go</Button></div>);
  agent.snapshot();
  agent.snapshot();
  expect(warn.mock.calls.filter(([m]) => String(m).includes("data-agent-confim"))).toHaveLength(1);
  warn.mockRestore();
});

test("no bridge output carries a password, a one-time code, a card number or a data-agent-secret value", async () => {
  const planted = ["hunter2-pass", "424242", "4111111111111111", "ssn-123-45-6789"];
  function Page() {
    const [tab, setTab] = useState("account");
    return (
      <Tabs aria-label="Areas" items={[{ value: "account", label: "Account" }, { value: "other", label: "Other" }]} value={tab} onValueChange={setTab}>
        <TabPanel value="account">
          <FormField label="Password"><TextField type="password" /></FormField>
          <FormField label="Code"><TextField autoComplete="one-time-code" /></FormField>
          <FormField label="Card"><TextField autoComplete="cc-number" /></FormField>
          <div data-agent-secret><FormField label="SSN"><TextField /></FormField></div>
          <FormField label="Name"><TextField /></FormField>
        </TabPanel>
        <TabPanel value="other">Nothing here</TabPanel>
      </Tabs>
    );
  }
  const agent = mount(<Page />, createAgent({ allow: () => true }));
  const outputs: unknown[] = [];
  agent.subscribe((c) => outputs.push(c));
  const fill = await agent.act({
    steps: [
      { ref: "Password", action: "setValue", args: [planted[0]] },
      { ref: "Code", action: "setValue", args: [planted[1]] },
      { ref: "Card", action: "setValue", args: [planted[2]] },
      { ref: "SSN", action: "setValue", args: [planted[3]] },
      { ref: "Name", action: "setValue", args: ["Ada"] },
    ],
  });
  outputs.push(fill, agent.snapshot(), await agent.query({ text: "SSN" }), await agent.query({ kind: "TextField" }));
  // A wrong expectation on a secret, and an error that would quote it.
  outputs.push(await agent.act({ steps: [{ ref: "SSN", action: "expect", args: [planted[3]] }] }));
  outputs.push(await agent.act({ steps: [{ ref: "Password", action: "setChecked", args: [planted[0]] }] }));
  // Leaving the page: secret fields are not remembered.
  outputs.push(await agent.act({ steps: [{ ref: "Other", action: "press" }] }), agent.snapshot());
  const text = JSON.stringify(outputs);
  for (const value of planted) expect(text, value).not.toContain(value);
  expect(text).toContain("[redacted]");
  expect(text).toContain("Ada");
  expect(agent.snapshot().filter((c) => c.offPage).map((c) => c.label)).toEqual(["Name"]);
});
