import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HorizonProvider } from "../../src";
import { createAgent, type Agent, type AgentComponent } from "../../src/agent";
import { ProjectSettingsBench } from "../../playground/src/screens/ProjectSettingsBench";
import { isCorrect } from "../../scripts/agent-bench/settings";

vi.mock("@horizonloop/ui", async () => await import("../../src"));

// The bridge acts the way a browser does, outside React's test act(): updates commit on React's own schedule.
beforeEach(() => {
  delete window.__benchSave;
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false;
});

function bench(agent: Agent = createAgent({ guards: false })) {
  render(<HorizonProvider agent={agent}><ProjectSettingsBench /></HorizonProvider>);
  return agent;
}

const byLabel = (snap: AgentComponent[], label: string) => snap.find((c) => c.label === label);

test("snapshot lists the registered components with state, items and actions", () => {
  const agent = bench();
  const snap = agent.snapshot();
  expect(byLabel(snap, "Project name")).toMatchObject({ component: "TextField", value: "Apollo", actions: ["setValue", "clear"] });
  expect(byLabel(snap, "Visibility")).toMatchObject({ component: "Select", value: "private", items: [{ value: "private", label: "Private" }, { value: "internal", label: "Internal" }, { value: "public", label: "Public" }] });
  expect(byLabel(snap, "Settings")).toMatchObject({ component: "Tabs", value: "general" });
  expect(byLabel(snap, "Save settings")).toMatchObject({ component: "Button", actions: ["press"] });
  // Inactive tab panels are unmounted: their components aren't listed.
  expect(snap.some((c) => c.component === "Switch")).toBe(false);
  expect(new Set(snap.map((c) => c.ref)).size).toBe(snap.length);
});

test("one act does the whole bench task and the page saves the right settings once", async () => {
  const agent = bench();
  const result = await agent.act({
    steps: [
      { ref: "Project name", action: "setValue", args: ["Atlas"] },
      { ref: "Visibility", action: "setValue", args: ["Internal"] },
      { ref: "Members", action: "press" },
      { ref: "Priya Shah", action: "press", args: ["Make admin"] },
      { ref: "Priya Shah", action: "expect", args: ["Admin"] },
      { ref: "Tom Becker", action: "press", args: ["Remove"] },
      { ref: "dialog", action: "press", args: ["Remove"] },
      { ref: "Notifications", action: "press" },
      { ref: "Email", action: "open" },
      { ref: "Deploy failures", action: "setChecked", args: [true] },
      { ref: "Weekly digest", action: "setChecked", args: [false] },
      { ref: "Save", action: "press" },
    ],
  });
  expect(result.error).toBeUndefined();
  expect(result.ok).toBe(true);
  expect(result.steps).toHaveLength(12);
  expect(isCorrect(window.__benchSave ?? [])).toBe(true);
  // Fields that left the page with their tab are remembered with the value they had.
  expect(result.values).toMatchObject({ "c1 Project name": "Atlas" });
  expect(Object.entries(result.values).find(([k]) => k.endsWith("Weekly digest"))?.[1]).toBe(false);
});

test("a name that fits two components fails with their refs; a place first picks one", async () => {
  const agent = bench();
  await agent.act({ steps: [{ ref: "Notifications", action: "press" }, { ref: "Email", action: "open" }, { ref: "Slack", action: "open" }] });
  const both = await agent.act({ steps: [{ ref: "Deploy failures", action: "setChecked", args: [false] }] });
  expect(both.ok).toBe(false);
  expect(both.error!.message).toMatch(/"Deploy failures" names 2 components: c\d+ Deploy failures, c\d+ Deploy failures/);
  const placed = await agent.act({ steps: [{ ref: "Slack > Deploy failures", action: "setChecked", args: [false] }] });
  expect(placed.ok).toBe(true);
  expect(placed.steps[0].changes).toEqual([expect.objectContaining({ component: "Switch", key: "checked", value: false })]);
  // The look-alikes carry their section in the snapshot.
  const sections = agent.snapshot().filter((c) => c.label === "Deploy failures").map((c) => c.section);
  expect(sections).toEqual(["Notifications > Email", "Notifications > Slack"]);
});

test("a call with the wrong shape fails before any step runs", async () => {
  const agent = bench();
  const bad = await agent.act({ steps: [{ ref: "Project name", action: "setValue", value: "Atlas" } as never] });
  expect(bad.ok).toBe(false);
  expect(bad.error!.message).toMatch(/has "value", which a step doesn't take.*"args": \["Atlas"\].*No step ran/);
  expect(screen.getByLabelText("Project name")).toHaveProperty("value", "Apollo");
});

test("a failing step stops the call, names what is there, and earlier steps stay done", async () => {
  const agent = bench();
  const result = await agent.act({ steps: [{ ref: "Project name", action: "setValue", args: ["Atlas"] }, { ref: "Billing", action: "press" }, { ref: "Save", action: "press" }] });
  expect(result.ok).toBe(false);
  expect(result.error).toMatchObject({ step: 1 });
  expect(result.error!.message).toMatch(/"Billing" names nothing on the page\. On the page: .*Project name.*Steps before it stay done\. 1 step after it didn't run\./);
  expect(screen.getByLabelText("Project name")).toHaveProperty("value", "Atlas");
  expect(window.__benchSave).toBeUndefined();
});

test("arguments are checked against the manifest: an unknown item or a wrong type changes nothing", async () => {
  const agent = bench();
  const item = await agent.act({ steps: [{ ref: "Visibility", action: "setValue", args: ["Secret"] }] });
  expect(item.error!.message).toMatch(/has no item "Secret"\. Items: Private, Internal, Public\./);
  await agent.act({ steps: [{ ref: "Notifications", action: "press" }, { ref: "Email", action: "open" }] });
  const type = await agent.act({ steps: [{ ref: "Mentions", action: "setChecked", args: ["yes"] }] });
  expect(type.error!.message).toMatch(/takes true or false, not "yes"/);
  const verb = await agent.act({ steps: [{ ref: "Mentions", action: "setValue", args: ["on"] }] });
  expect(verb.error!.message).toMatch(/Mentions \(c\d+\) takes setChecked, toggle, not setValue\./);
});

test("expect checks and changes nothing", async () => {
  const agent = bench();
  const ok = await agent.act({ steps: [{ ref: "Visibility", action: "expect", args: ["Private"] }] });
  expect(ok.ok).toBe(true);
  const wrong = await agent.act({ steps: [{ ref: "Visibility", action: "expect", args: ["Internal"] }] });
  expect(wrong.error!.message).toMatch(/Visibility \(c\d+\) is "Private", not "Internal"\./);
});

test("query finds by text, lists a list's items from data, pages them and keeps one kind", async () => {
  const agent = bench();
  const within = await agent.query({ within: "Visibility" });
  expect(within).toEqual([expect.objectContaining({ label: "Visibility", items: [{ value: "private", label: "Private" }, { value: "internal", label: "Internal" }, { value: "public", label: "Public" }] })]);
  const paged = await agent.query({ within: "Visibility", from: 2 });
  expect((paged as AgentComponent[])[0].items).toEqual([{ value: "public", label: "Public" }]);
  await agent.act({ steps: [{ ref: "Members", action: "press" }] });
  const rows = (await agent.query({ text: "Priya" })) as AgentComponent[];
  expect(rows.filter((c) => !c.offPage)).toEqual([expect.objectContaining({ component: "DropdownMenu", label: "Actions for Priya Shah", row: expect.stringContaining("Priya Shah") })]);
  const menus = (await agent.query({ kind: "DropdownMenu" })) as AgentComponent[];
  expect(menus).toHaveLength(24);
  expect(await agent.query({ from: 3 })).toEqual({ error: expect.stringContaining("from") });
});

test("subscribe reports a person's and an agent's changes with their source", async () => {
  const user = userEvent.setup();
  const agent = bench();
  const seen: { label?: string; key: string; value: unknown; source: string }[] = [];
  const stop = agent.subscribe((c) => seen.push({ label: c.label, key: c.key, value: c.value, source: c.source }));
  await agent.act({ steps: [{ ref: "Visibility", action: "setValue", args: ["Public"] }] });
  await user.click(screen.getByRole("tab", { name: "Notifications" }));
  expect(seen).toContainEqual({ label: "Visibility", key: "value", value: "public", source: "agent" });
  expect(seen).toContainEqual({ label: "Settings", key: "value", value: "notifications", source: "user" });
  stop();
  await agent.act({ steps: [{ ref: "Members", action: "press" }] });
  expect(seen.some((c) => c.value === "members")).toBe(false);
});

test("components register only under a provider with a bridge, and nested providers inherit it", () => {
  const agent = createAgent();
  render(
    <>
      <HorizonProvider><ProjectSettingsBench /></HorizonProvider>
      <HorizonProvider agent={agent}><HorizonProvider theme="dark"><ProjectSettingsBench /></HorizonProvider></HorizonProvider>
    </>,
  );
  expect(agent.snapshot().filter((c) => c.component === "TextField")).toHaveLength(1);
});
