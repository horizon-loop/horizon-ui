import { render, screen } from "@testing-library/react";
import { Button, Dialog, HorizonProvider } from "../../src";
import { createAgent, type Agent, type AgentAction, type AgentComponent } from "../../src/agent";
import { ProjectSettingsBench } from "../../playground/src/screens/ProjectSettingsBench";
import { isCorrect } from "../../scripts/agent-bench/settings";

vi.mock("@horizonloop/ui", async () => await import("../../src"));

beforeEach(() => {
  delete window.__benchSave;
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false;
});

function bench(agent: Agent = createAgent({ guards: false })) {
  render(<HorizonProvider agent={agent}><ProjectSettingsBench /></HorizonProvider>);
  return agent;
}

test("one act does the bench task from its words alone: steps reach closed tabs and sections", async () => {
  const agent = bench();
  const result = await agent.act({
    steps: [
      { ref: "Project name", action: "setValue", args: ["Atlas"] },
      { ref: "Visibility", action: "setValue", args: ["Internal"] },
      { ref: "Priya Shah", action: "press", args: ["Make admin"] },
      { ref: "Tom Becker", action: "press", args: ["Remove"] },
      { ref: "dialog", action: "press", args: ["Remove"] },
      { ref: "Email > Deploy failures", action: "setChecked", args: [true] },
      { ref: "Weekly digest", action: "setChecked", args: [false] },
      { ref: "Save", action: "press" },
    ],
  });
  expect(result.error).toBeUndefined();
  expect(isCorrect(window.__benchSave ?? [])).toBe(true);
  // The steps that went behind a tab or a section report what they opened.
  const opened = result.steps.flatMap((s) => s.changes ?? []).filter((c) => c.component === "Tabs" || c.component === "Accordion");
  expect(opened).toContainEqual(expect.objectContaining({ component: "Tabs", value: "members" }));
  expect(opened).toContainEqual(expect.objectContaining({ component: "Accordion", value: ["email"] }));
});

test("a name in two closed places fails and names both; the error for a wrong name lists what the closed places hold", async () => {
  const agent = bench();
  const twice = await agent.act({ steps: [{ ref: "Deploy failures", action: "setChecked", args: [true] }] });
  expect(twice.error!.message).toBe('"Deploy failures" is in 2 closed places: Settings > Notifications > Email, Settings > Notifications > Slack. Put the one you mean first, like "Email > Deploy failures".'.replace("Settings > ", "").replace("Settings > ", ""));
  const wrong = await agent.act({ steps: [{ ref: "Monthly digest", action: "setChecked", args: [true] }] });
  expect(wrong.error!.message).toMatch(/Behind what is closed: .*Notifications > Email: Deploy failures, Weekly digest, Mentions/);
  // Looking put everything back.
  expect(screen.getByRole("tab", { name: "General" }).getAttribute("aria-selected")).toBe("true");
});

test("each opening asks allow, and a refusal stops the step", async () => {
  const asked: AgentAction[] = [];
  const agent = bench(createAgent({ guards: false, allow: (a) => { asked.push(a); return a.action !== "open"; } }));
  const result = await agent.act({ steps: [{ ref: "Weekly digest", action: "setChecked", args: [false] }] });
  expect(asked[0]).toMatchObject({ component: "Tabs", action: "open" });
  expect(result.error!.message).toMatch(/^Not allowed: open on Settings was refused\./);
});

test("snapshot ends with the closed places; query closed reads them without leaving them open", async () => {
  const agent = bench();
  const last = agent.snapshot().at(-1)!;
  expect(last).toMatchObject({ ref: "closed", component: "closed", closed: ["Members", "Notifications"] });
  const found = (await agent.query({ text: "Weekly", closed: true })) as AgentComponent[];
  expect(found).toEqual([expect.objectContaining({ label: "Weekly digest", checked: true, offPage: true, section: "Notifications > Email" })]);
  const page = (await agent.query({ closed: true })) as AgentComponent[];
  expect(page.filter((c) => c.offPage && c.component === "DropdownMenu")).toHaveLength(3);
  expect(page.at(-1)).toMatchObject({ ref: "more", more: 21 });
  expect(screen.getByRole("tab", { name: "General" }).getAttribute("aria-selected")).toBe("true");
});

test("an open modal stops the search and names its buttons", async () => {
  const agent = createAgent({ guards: false });
  render(
    <HorizonProvider agent={agent}>
      <Dialog defaultOpen trigger={null} title="Edit order" footer={<><Button>Cancel</Button><Button>Apply</Button></>} />
    </HorizonProvider>,
  );
  const result = await agent.act({ steps: [{ ref: "Status", action: "setValue", args: ["Paid"] }] });
  expect(result.error!.message).toMatch(/Edit order \(c\d+\) is open over the rest of the page, with the buttons Close, Cancel, Apply: finish it first\./);
});
