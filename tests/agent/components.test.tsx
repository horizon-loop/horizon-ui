import { cleanup, render, screen } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import {
  Accordion, Button, Checkbox, ConfirmPopover, Dialog, DropdownMenu, FormField, HorizonProvider, IconButton, Icons, RadioGroup, SegmentedControl, Select,
  Switch, Tabs, TabPanel, TextArea, TextField, type ChangeDetails,
} from "../../src";
import { createAgent, type Agent } from "../../src/agent";

beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false; });

const OPTIONS = [{ value: "merge", label: "Merge" }, { value: "rebase", label: "Rebase" }];

function mount(node: ReactNode, agent: Agent = createAgent({ guards: false })) {
  render(<HorizonProvider agent={agent}>{node}</HorizonProvider>);
  return agent;
}

const one = async (agent: Agent, ref: string, action: string, args?: unknown[]) => agent.act({ steps: [{ ref, action, ...(args ? { args } : {}) }] });

test.each([
  ["Checkbox", <Checkbox key="c" onCheckedChange={() => {}}>Notify me</Checkbox>, "Notify me", "setChecked", [true], () => screen.getByRole("checkbox").getAttribute("aria-checked"), "true"],
  ["Switch", <Switch key="s">Notify me</Switch>, "Notify me", "toggle", undefined, () => screen.getByRole("switch").getAttribute("aria-checked"), "true"],
  ["RadioGroup", <RadioGroup key="r" aria-label="Strategy" options={OPTIONS} defaultValue="merge" />, "Strategy", "setValue", ["Rebase"], () => screen.getByRole("radio", { name: "Rebase" }).getAttribute("aria-checked"), "true"],
  ["SegmentedControl", <SegmentedControl key="g" aria-label="Strategy" options={OPTIONS} />, "Strategy", "setValue", ["rebase"], () => screen.getByRole("radio", { name: "Rebase" }).getAttribute("data-state"), "on"],
  ["Select", <FormField key="f" label="Strategy"><Select options={OPTIONS} /></FormField>, "Strategy", "setValue", ["Rebase"], () => screen.getByRole("combobox").textContent, "Rebase"],
  ["TextArea", <FormField key="t" label="Notes"><TextArea /></FormField>, "Notes", "setValue", ["Ship it"], () => (screen.getByRole("textbox") as HTMLTextAreaElement).value, "Ship it"],
])("%s: the bridge's action changes the DOM", async (_kind, node, ref, action, args, read, want) => {
  const agent = mount(node);
  const result = await one(agent, ref, action, args);
  expect(result.error).toBeUndefined();
  expect(read()).toBe(want);
});

test("change callbacks hear source agent, and a cancel fails the step with what the component still holds", async () => {
  const seen: string[] = [];
  function Gate() {
    const [v, setV] = useState("merge");
    return <RadioGroup aria-label="Strategy" options={OPTIONS} value={v} onValueChange={(next, d: ChangeDetails) => { seen.push(d.source); if (d.source === "agent") d.cancel(); else setV(next); }} />;
  }
  const agent = mount(<Gate />);
  const result = await one(agent, "Strategy", "setValue", ["Rebase"]);
  expect(seen).toEqual(["agent"]);
  expect(result.error!.message).toMatch(/setValue on Strategy \(c\d+\) didn't take: it is still "merge"\./);
});

test("a text field's onValueChange hears the agent, and cancel() puts the old text back", async () => {
  const seen: [string, string][] = [];
  const agent = mount(<FormField label="Name"><TextField defaultValue="Apollo" onValueChange={(v, d) => { seen.push([v, d.source]); if (v === "nope") d.cancel(); }} /></FormField>);
  expect((await one(agent, "Name", "setValue", ["Atlas"])).ok).toBe(true);
  expect(seen).toEqual([["Atlas", "agent"]]);
  const refused = await one(agent, "Name", "setValue", ["nope"]);
  expect(refused.error!.message).toMatch(/didn't take: it is still "Atlas"/);
  expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("Atlas");
  expect((await one(agent, "Name", "clear")).ok).toBe(true);
  expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("");
});

test("Tabs and Accordion: an item's name opens it; close and toggle reach a section", async () => {
  const agent = mount(
    <Tabs aria-label="Views" items={[{ value: "a", label: "Alpha" }, { value: "b", label: "Beta" }]}>
      <TabPanel value="a">A</TabPanel>
      <TabPanel value="b"><Accordion items={[{ value: "x", title: "Extra", content: <Switch>Verbose</Switch> }]} /></TabPanel>
    </Tabs>,
  );
  expect((await agent.act({ steps: [{ ref: "Beta", action: "press" }, { ref: "Extra", action: "open" }, { ref: "Verbose", action: "setChecked", args: [true] }] })).ok).toBe(true);
  expect(screen.getByRole("switch", { name: "Verbose" }).getAttribute("aria-checked")).toBe("true");
  expect((await one(agent, "Extra", "close")).ok).toBe(true);
  expect(screen.queryByRole("switch", { name: "Verbose" })).toBeNull();
  expect((await one(agent, "Extra", "toggle")).ok).toBe(true);
  expect(screen.getByRole("switch", { name: "Verbose" })).toBeTruthy();
});

test("Button and IconButton press; the IconButton registers once, not with its inner Button", async () => {
  const pressed: string[] = [];
  const agent = mount(<><Button onClick={() => pressed.push("deploy")}>Deploy now</Button><IconButton icon={<Icons.Settings />} label="Settings" onClick={() => pressed.push("settings")} /></>);
  expect(agent.snapshot().map((c) => [c.component, c.label])).toEqual([["Button", "Deploy now"], ["IconButton", "Settings"]]);
  expect((await agent.act({ steps: [{ ref: "Deploy", action: "press" }, { ref: "Settings", action: "click" }] })).ok).toBe(true);
  expect(pressed).toEqual(["deploy", "settings"]);
});

test("DropdownMenu: a press runs the item from data without opening; open and close work", async () => {
  const ran: string[] = [];
  const agent = mount(
    <ul><li>Jane Doe Member<DropdownMenu trigger={<IconButton icon={<Icons.MoreHorizontal />} label="Actions for Jane Doe" />} items={[{ id: "admin", label: "Make admin", onSelect: () => ran.push("admin") }]} /></li></ul>,
  );
  const [menu] = agent.snapshot();
  expect(menu).toMatchObject({ component: "DropdownMenu", label: "Actions for Jane Doe", row: "Jane Doe Member", open: false, items: [{ value: "admin", label: "Make admin" }] });
  expect(agent.snapshot()).toHaveLength(1);
  expect((await one(agent, "Jane Doe", "press", ["Make admin"])).ok).toBe(true);
  // setValue with an item's words on a menu is a press of that item.
  expect((await one(agent, "Jane Doe", "setValue", ["Admin"])).ok).toBe(true);
  expect(ran).toEqual(["admin", "admin"]);
  expect(screen.queryByRole("menu")).toBeNull();
  expect((await one(agent, "Jane Doe", "open")).ok).toBe(true);
  expect(screen.getByRole("menu")).toBeTruthy();
  expect((await one(agent, "Jane Doe", "close")).ok).toBe(true);
});

test("an open Dialog reports its text and buttons, presses one by text, and closes", async () => {
  const agent = mount(<Dialog defaultOpen trigger={null} title="Rename file" description="Update references in 4 files." footer={<Button>Rename</Button>}>Body text</Dialog>);
  const dialog = agent.snapshot().find((c) => c.component === "Dialog")!;
  expect(dialog).toMatchObject({ label: "Rename file", open: true, buttons: ["Close", "Rename"] });
  expect(dialog.text).toMatch(/Rename file Update references in 4 files\. Body text/);
  expect((await one(agent, "dialog", "press", ["Nope"])).error!.message).toMatch(/there is no button "Nope"\. Buttons: close, rename\./);
  expect((await one(agent, "Rename file", "close")).ok).toBe(true);
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("guards: a danger Button and ConfirmPopover's confirm need a person; guards: false lets them run", async () => {
  const done: string[] = [];
  const page = (
    <>
      <Button variant="danger" onClick={() => done.push("delete")}>Delete project</Button>
      <ConfirmPopover title="Delete branch?" confirmLabel="Delete" onConfirm={() => done.push("branch")}><Button>Delete branch</Button></ConfirmPopover>
    </>
  );
  const guarded = mount(page, createAgent());
  expect(guarded.snapshot().map((c) => c.confirm)).toEqual(["A danger button: a person presses it.", "Confirming needs a person."]);
  expect((await one(guarded, "Delete project", "press")).error!.message).toMatch(/^Needs a person: A danger button: a person presses it\./);
  expect((await one(guarded, "Delete branch", "press")).error!.message).toMatch(/^Needs a person: Confirming needs a person\./);
  expect(done).toEqual([]);
  cleanup();
  const open = mount(page, createAgent({ guards: false }));
  expect((await open.act({ steps: [{ ref: "Delete project", action: "press" }, { ref: "Delete branch", action: "press" }] })).ok).toBe(true);
  expect(done).toEqual(["delete", "branch"]);
});

test("pressing a guarded or marked button through its dialog needs a person too", async () => {
  let removed = 0;
  const agent = mount(
    <Dialog defaultOpen trigger={null} title="Remove Tom?" footer={<><Button>Cancel</Button><Button variant="danger" onClick={() => removed++}>Remove</Button></>} />,
    createAgent(),
  );
  const result = await one(agent, "dialog", "press", ["Remove"]);
  expect(result.error!.message).toMatch(/^Needs a person: A danger button: a person presses it\./);
  expect(removed).toBe(0);
  expect((await one(agent, "dialog", "press", ["Cancel"])).ok).toBe(true);
});
