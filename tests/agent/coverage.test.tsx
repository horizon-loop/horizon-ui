import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import {
  Accordion, Button, Checkbox, Collapsible, ColorSwatchPicker, Combobox, CommandPalette, ConfirmPopover, ContextMenu, Dialog, DropdownMenu, FormField,
  HorizonProvider, IconButton, Icons, InlineEdit, NumberField, Pagination, Popover, RadioGroup, SearchField, SegmentedControl, Select, Sheet,
  ShortcutInput, Sidebar, Slider, Stepper, Switch, TabPanel, Tabs, TagInput, TextArea, TextField, ToggleButton,
} from "../../src";
import { createAgent, MANIFEST } from "../../src/agent";

beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false; });

const OPTIONS = [{ value: "one", label: "One" }, { value: "two", label: "Two" }];
const ITEMS = [{ id: "item", label: "Item", onSelect: () => {} }];

/** Per kind: a page with one of it, and arguments for each action the manifest lists. */
const FIXTURES: Record<string, { node: ReactNode; args?: Record<string, unknown[]> }> = {
  TextField: { node: <FormField label="Field"><TextField /></FormField>, args: { setValue: ["a"] } },
  TextArea: { node: <FormField label="Notes"><TextArea /></FormField>, args: { setValue: ["a"] } },
  SearchField: { node: <SearchField aria-label="Find" />, args: { setValue: ["a"] } },
  Select: { node: <FormField label="Pick"><Select options={OPTIONS} /></FormField>, args: { setValue: ["Two"] } },
  Combobox: { node: <FormField label="Pick"><Combobox options={OPTIONS} /></FormField>, args: { setValue: ["Two"] } },
  Checkbox: { node: <Checkbox>Agree</Checkbox>, args: { setChecked: [true] } },
  Switch: { node: <Switch>Alerts</Switch>, args: { setChecked: [true] } },
  RadioGroup: { node: <RadioGroup aria-label="Pick" options={OPTIONS} />, args: { setValue: ["Two"] } },
  SegmentedControl: { node: <SegmentedControl aria-label="Pick" options={OPTIONS} />, args: { setValue: ["Two"] } },
  ColorSwatchPicker: { node: <ColorSwatchPicker aria-label="Colour" />, args: { setValue: ["cat-2"] } },
  Button: { node: <Button>Go</Button> },
  IconButton: { node: <IconButton icon={<Icons.Settings />} label="Settings" /> },
  ToggleButton: { node: <ToggleButton>Wrap</ToggleButton>, args: { setPressed: [true] } },
  Tabs: { node: <Tabs aria-label="Views" items={[{ value: "a", label: "A" }, { value: "b", label: "B" }]}><TabPanel value="a">a</TabPanel><TabPanel value="b">b</TabPanel></Tabs>, args: { setValue: ["B"], open: ["A"] } },
  Accordion: { node: <Accordion items={[{ value: "x", title: "X", content: "x" }]} />, args: { setValue: [["x"]], open: ["X"], close: ["X"], toggle: ["X"] } },
  Collapsible: { node: <Collapsible title="More">more</Collapsible> },
  Popover: { node: <Popover trigger={<Button>Filters</Button>}>filters</Popover> },
  Dialog: { node: <Dialog defaultOpen trigger={null} title="Rename" footer={<Button>Done</Button>} />, args: { press: ["Done"] } },
  Sheet: { node: <Sheet defaultOpen trigger={null} title="Details" footer={<Button>Done</Button>} />, args: { press: ["Done"] } },
  DropdownMenu: { node: <DropdownMenu items={ITEMS} />, args: { press: ["Item"] } },
  ContextMenu: { node: <ContextMenu items={ITEMS}><div>Area</div></ContextMenu>, args: { press: ["Item"] } },
  ConfirmPopover: { node: <ConfirmPopover title="Delete?"><Button>Delete</Button></ConfirmPopover> },
  NumberField: { node: <FormField label="Seats"><NumberField /></FormField>, args: { setValue: [5] } },
  InlineEdit: { node: <InlineEdit defaultValue="draft" />, args: { setValue: ["final"] } },
  ShortcutInput: { node: <ShortcutInput aria-label="Shortcut" />, args: { setValue: [["⌘", "K"]] } },
  Slider: { node: <Slider aria-label="Level" />, args: { setValue: [0.5] } },
  TagInput: { node: <FormField label="Tags"><TagInput /></FormField>, args: { setValue: [["a"]], add: ["b"], remove: ["a"] } },
  Pagination: { node: <Pagination pageCount={5} defaultPage={2} />, args: { setValue: [3] } },
  Sidebar: { node: <Sidebar />, args: { setValue: ["search"], setCollapsed: [true] } },
  Stepper: { node: <Stepper />, args: { setCurrent: [0] } },
  CommandPalette: { node: <CommandPalette inline items={ITEMS} tabs={[]} />, args: { setQuery: ["it"], press: ["Item"] } },
};

const auto = Object.entries(MANIFEST).filter(([, m]) => m.auto).map(([kind]) => kind);

test("every auto-registered kind has a fixture here", () => {
  expect(auto.filter((k) => !FIXTURES[k])).toEqual([]);
});

test.each(auto)("%s registers and answers each action the manifest lists", async (kind) => {
  const fixture = FIXTURES[kind];
  const agent = createAgent({ guards: false });
  render(<HorizonProvider agent={agent}>{fixture.node}</HorizonProvider>);
  const entry = agent.snapshot().find((c) => c.component === kind);
  expect(entry, `${kind} is in the snapshot`).toBeTruthy();
  // close last: an overlay it closes has nothing left to answer the others.
  for (const action of Object.keys(MANIFEST[kind].actions).sort((a, b) => Number(a === "close") - Number(b === "close"))) {
    const ref = agent.snapshot().find((c) => c.component === kind)?.ref ?? entry!.ref;
    const result = await agent.act({ steps: [{ ref, action, args: fixture.args?.[action] ?? [] }] });
    expect(result.error?.message, `${kind}.${action}`).toBeUndefined();
  }
  cleanup();
});
