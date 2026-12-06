import type React from "react";
import { createRef } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Button, ButtonGroup, Checkbox, Combobox, ColorSwatchPicker, FileDrop, FormField, HorizonProvider, IconButton, InlineEdit, Key, Radio,
  NumberField, RadioGroup, SegmentedControl, Select, ShortcutInput, Slider, SplitButton, Switch, TagInput, TextField, ToggleButton, Toolbar, ToolbarSearch,
  ToolbarSeparator,
} from "../src";
import { DISABLED } from "../src/lib/disabled";
import { OPTION, TRAY, GROUP_LABEL } from "../src/components/inputs/list";
import { useFieldWiring } from "../src/components/inputs/field";

const wrap = (n: React.ReactNode) => <HorizonProvider>{n}</HorizonProvider>;
const tokens = (el: Element) => el.className.split(/\s+/);

/* R37 focus models */
test("fields use hz-field; choice controls never carry the field focus lift", () => {
  const { container } = render(wrap(<><TextField aria-label="t" /><Checkbox /><Switch /><SegmentedControl /></>));
  expect(container.querySelector("input")!.parentElement!.className).toContain("hz-field");
  expect(container.querySelector("input")!.parentElement!.className).not.toMatch(/\bhz-well\b/);
  for (const el of [screen.getByRole("checkbox"), screen.getByRole("switch")]) {
    expect(tokens(el)).not.toContain("hz-field");
    expect(tokens(el)).toContain("hz-focus-ring");
    expect(el.className).not.toMatch(/focus-visible:ring/);
  }
});

test("slider thumb, swatch, file drop focus with hz-focus-ring only", () => {
  render(<><Slider aria-label="s" /><ColorSwatchPicker aria-label="c" /><FileDrop /></>);
  for (const el of [screen.getByRole("slider"), screen.getAllByRole("radio")[0], screen.getByRole("button", { name: /Drop files/ })]) {
    expect(tokens(el)).toContain("hz-focus-ring");
    expect(el.className).not.toMatch(/focus-visible:ring-2/);
  }
});

test("ShortcutInput focus is the field glow, not an accent ring", async () => {
  render(<ShortcutInput />);
  const box = screen.getByRole("textbox");
  expect(tokens(box)).toContain("hz-field");
  box.focus();
  expect(box.className).not.toContain("ring-hz-accent");
});

/* R38 */
test("ToggleButton on uses the shared sunken look, no accent text", () => {
  render(<ToggleButton defaultPressed />);
  const b = screen.getByRole("button");
  expect(b.className).not.toContain("text-hz-accent-fg");
  expect(b.className).toContain("bg-hz-key-down");
  expect(b.className).toContain("shadow-hz-key-down");
});

/* R39 */
test("useFieldWiring merges ids, describedby, validation and required", () => {
  let seen: ReturnType<typeof useFieldWiring> | undefined;
  function Probe() {
    seen = useFieldWiring({ "aria-describedby": "mine" });
    return null;
  }
  render(<FormField label="L" hint="h" message="m" validation="error" required id="fid"><Probe /></FormField>);
  expect(seen!.id).toBe("fid");
  expect(seen!.describedBy).toBe("mine fid-message fid-hint");
  expect(seen!.validation).toBe("error");
  expect(seen!.required).toBe(true);
  expect(seen!["aria-invalid"]).toBe(true);
});

test.each([
  ["Select", <Select />],
  ["Combobox", <Combobox />],
  ["TagInput", <TagInput />],
])("%s is labelled by FormField and shows its validation ring", (_n, el) => {
  const { container } = render(wrap(<FormField label="SDK" validation="error" message="Pick one">{el}</FormField>));
  const control = screen.getByLabelText("SDK");
  expect(control.getAttribute("aria-invalid")).toBe("true");
  expect(control.getAttribute("aria-describedby")).toContain("-message");
  expect(container.querySelector(".ring-hz-danger")).not.toBeNull();
});

test("Checkbox and Switch take their id from FormField; ShortcutInput and InlineEdit wire up", () => {
  render(wrap(<><FormField label="A" id="ca"><Checkbox>x</Checkbox></FormField><FormField label="B" id="sb"><Switch>y</Switch></FormField><FormField label="C" id="sc" validation="error"><ShortcutInput /></FormField><FormField label="D" id="ie"><InlineEdit /></FormField></>));
  expect(screen.getByRole("checkbox").id).toBe("ca");
  expect(screen.getByRole("switch").id).toBe("sb");
  const sc = screen.getByRole("textbox", { name: "C" });
  expect(sc.id).toBe("sc");
  expect(sc.getAttribute("aria-invalid")).toBe("true");
  expect(document.getElementById("ie")).not.toBeNull();
});

/* R40 */
test("list constants follow the menu spec", () => {
  expect(TRAY).toBe("hz-tray rounded-hz-tray p-hz-tray-pad");
  expect(OPTION).toContain("h-hz-list-row");
  expect(OPTION).toContain("rounded-hz-key");
  expect(OPTION).toContain("data-[highlighted]:bg-hz-key");
  expect(OPTION).toContain("data-[active]:shadow-hz-key");
  expect(OPTION).not.toContain("key-down");
  expect(GROUP_LABEL).toContain("hz-caps");
});

test("Select options are 36px key-radius rows", async () => {
  render(wrap(<Select aria-label="SDK" defaultOpen />));
  const opt = screen.getAllByRole("option")[0];
  expect(opt.className).toContain("h-hz-list-row");
  expect(opt.closest("[role=listbox]")!.className).toContain("hz-tray");
});

test("Combobox: aria-selected follows the active option, empty text is a status", async () => {
  render(<Combobox aria-label="B" options={[{ value: "a", label: "alpha" }, { value: "b", label: "beta" }]} defaultValue="a" />);
  const input = screen.getByRole("combobox", { name: "B" });
  await userEvent.click(input);
  await userEvent.keyboard("{ArrowDown}");
  const [first, second] = screen.getAllByRole("option");
  expect(first.getAttribute("aria-selected")).toBe("true");
  expect(second.getAttribute("aria-selected")).toBe("false");
  await userEvent.keyboard("{ArrowDown}");
  expect(second.getAttribute("aria-selected")).toBe("true");
  expect(first.getAttribute("aria-selected")).toBe("false");
  await userEvent.type(input, "zzz");
  expect(screen.getByRole("status").textContent).toBe("No matches");
});

test("TagInput suggestions wrap and expose aria-selected on the active option", async () => {
  render(<TagInput defaultValue={[]} suggestions={["backend", "infra", "docs", "bug", "feature"]} aria-label="tags" />);
  const input = screen.getByRole("combobox", { name: "tags" });
  await userEvent.click(input);
  await userEvent.keyboard("{ArrowUp}");
  const opts = screen.getAllByRole("option");
  expect(opts[opts.length - 1].getAttribute("aria-selected")).toBe("true");
  expect(opts[0].getAttribute("aria-selected")).toBe("false");
});

/* R41 */
test("disabled is one constant and dims exactly once", () => {
  expect(DISABLED).toBe("opacity-45 cursor-not-allowed");
  render(<SegmentedControl disabled options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />);
  const item = screen.getByRole("radio", { name: "A" });
  let dims = 0;
  for (let el: Element | null = item; el && el !== document.body; el = el.parentElement) {
    dims += tokens(el).filter((c) => /(^|:)opacity-\d+$/.test(c)).length;
  }
  expect(dims).toBe(1);
});

test("well disabled drops the disabled text colour", () => {
  const { container } = render(<TextField aria-label="t" disabled />);
  expect(container.firstElementChild!.className).toContain("opacity-45");
  expect(container.firstElementChild!.className).not.toContain("text-hz-fg-disabled");
});

/* R43 refs */
test("refs land on the focusable control", () => {
  const cb = createRef<HTMLButtonElement>(), sw = createRef<HTMLButtonElement>(), co = createRef<HTMLInputElement>(), ra = createRef<HTMLButtonElement>();
  render(<><Checkbox ref={cb} /><Switch ref={sw} /><Combobox ref={co} aria-label="c" /><RadioGroup aria-label="g"><Radio ref={ra} value="a" /></RadioGroup></>);
  expect(cb.current).toBe(screen.getByRole("checkbox"));
  expect(sw.current).toBe(screen.getByRole("switch"));
  expect(co.current).toBe(screen.getByRole("combobox", { name: "c" }));
  expect(ra.current).toBe(screen.getByRole("radio"));
});

test("ref and className reach ButtonGroup, SplitButton, SegmentedControl, Toolbar, separator and search", () => {
  const refs = Array.from({ length: 6 }, () => createRef<HTMLElement>());
  render(wrap(<>
    <ButtonGroup ref={refs[0] as React.Ref<HTMLDivElement>} className="x0" />
    <SplitButton ref={refs[1] as React.Ref<HTMLDivElement>} className="x1" />
    <SegmentedControl ref={refs[2] as React.Ref<HTMLDivElement>} className="x2" />
    <Toolbar ref={refs[3] as React.Ref<HTMLDivElement>} className="x3"><ToolbarSeparator ref={refs[4] as React.Ref<HTMLSpanElement>} className="x4" /><ToolbarSearch ref={refs[5] as React.Ref<HTMLButtonElement>} className="x5" /></Toolbar>
  </>));
  refs.forEach((r, i) => {
    expect(r.current, `ref ${i}`).toBeInstanceOf(HTMLElement);
    expect(r.current!.className).toContain(`x${i}`);
  });
});

test("ToolbarSearch honours disabled and the toolbar size", () => {
  render(wrap(<Toolbar size="sm"><ToolbarSearch disabled /></Toolbar>));
  const b = screen.getByRole("button", { name: /Search/ });
  expect((b as HTMLButtonElement).disabled).toBe(true);
  expect(b.className).toContain("h-hz-key-sm");
});

test("InlineEdit and ShortcutInput gain ref, disabled and state", async () => {
  const ie = createRef<HTMLButtonElement | HTMLInputElement>(), si = createRef<HTMLDivElement>();
  render(<><InlineEdit ref={ie} disabled state="hover" /><ShortcutInput ref={si} disabled state="focused" /></>);
  expect(ie.current).toBe(screen.getByRole("button"));
  expect((ie.current as HTMLButtonElement).disabled).toBe(true);
  expect(si.current).toBe(screen.getByRole("textbox"));
  expect(si.current!.getAttribute("aria-disabled")).toBe("true");
  expect(si.current!.hasAttribute("data-hz-focused")).toBe(true);
  expect(si.current!.hasAttribute("tabindex")).toBe(false);
});

test("InlineEdit editing input keeps the FormField label", async () => {
  render(<FormField label="Branch"><InlineEdit /></FormField>);
  await userEvent.click(screen.getByRole("button"));
  expect(screen.getByRole("textbox", { name: "Branch" })).toBeTruthy();
});

test("NumberField disabled does not dim the steppers again", () => {
  const { container } = render(<NumberField disabled />);
  for (const b of container.querySelectorAll("button")) expect(b.className).not.toContain("opacity-45");
});

test("SegmentedControl focused state lands on the selected item; disabled dims the indicator", () => {
  const { container, rerender } = render(<SegmentedControl state="focused" options={[{ value: "code", label: "Code" }, { value: "split", label: "Split" }, { value: "preview", label: "Preview" }]} defaultValue="split" />);
  expect(screen.getByRole("radio", { name: "Split" }).hasAttribute("data-hz-focused")).toBe(true);
  expect(screen.getByRole("radio", { name: "Code" }).hasAttribute("data-hz-focused")).toBe(false);
  rerender(<SegmentedControl disabled />);
  expect(container.querySelector("span[aria-hidden]")!.className).toContain("opacity-45");
});

test("ShortcutInput name: Keyboard shortcut by default, FormField label inside one, explicit wins", () => {
  const { rerender } = render(<ShortcutInput defaultValue={["⌘", "K"]} />);
  expect(screen.getByRole("textbox", { name: "Keyboard shortcut" })).toBeTruthy();
  rerender(<FormField label="Palette"><ShortcutInput /></FormField>);
  expect(screen.getByRole("textbox", { name: "Palette" })).toBeTruthy();
  rerender(<FormField label="Palette"><ShortcutInput aria-label="Mine" /></FormField>);
  expect(screen.getByRole("textbox", { name: "Mine" })).toBeTruthy();
  rerender(<ShortcutInput defaultValue={["⌘", "K"]} aria-label="Open palette" data-testid="s" />);
  expect(screen.getByRole("textbox", { name: "Open palette" }).getAttribute("data-testid")).toBe("s");
});

/* Promoted minors */
test("Slider: mono tabular value, well track, bubble clears on pointer up", () => {
  const { container } = render(<Slider aria-label="s" />);
  expect(screen.getByText("0.7").className).toContain("font-hz-mono");
  expect(screen.getByText("0.7").className).toContain("hz-tabular");
  expect(container.querySelector("[data-orientation] > span")!.className).toContain("bg-hz-well");
  const root = container.querySelector("[data-orientation]")!;
  const bubbles = () => container.querySelectorAll('[role="slider"] > span[aria-hidden]').length;
  expect(bubbles()).toBe(0);
  fireEvent.pointerDown(root);
  expect(bubbles()).toBe(1);
  fireEvent.pointerUp(root);
  expect(bubbles()).toBe(0);
});

test("FileDrop status prop, disabled, and a progressbar outside the button", () => {
  const onFiles = vi.fn();
  const { container, rerender } = render(<FileDrop status="uploading" progress={30} />);
  const zone = screen.getByRole("button", { name: /Drop files/ });
  expect(zone.getAttribute("aria-disabled")).toBe("true");
  expect(zone.className).toContain("cursor-default");
  expect(zone.contains(screen.getByRole("progressbar"))).toBe(false);
  rerender(<FileDrop disabled onFiles={onFiles} />);
  const input = container.querySelector("input[type=file]") as HTMLInputElement;
  const click = vi.spyOn(input, "click");
  const z2 = screen.getByRole("button", { name: /Drop files/ });
  expect(z2.getAttribute("aria-disabled")).toBe("true");
  expect(z2.className).toContain("opacity-45");
  fireEvent.click(z2);
  fireEvent.keyDown(z2, { key: "Enter" });
  fireEvent.drop(z2, { dataTransfer: { files: [new File(["x"], "a.txt")], types: ["Files"] } });
  expect(click).not.toHaveBeenCalled();
  expect(onFiles).not.toHaveBeenCalled();
});

test("ColorSwatchPicker uses human names with an override", () => {
  const { rerender } = render(<ColorSwatchPicker aria-label="c" />);
  expect(screen.getAllByRole("radio").map((r) => r.getAttribute("aria-label"))).toEqual(["Blue", "Violet", "Pink", "Orange", "Amber", "Green", "Teal", "Slate"]);
  rerender(<ColorSwatchPicker aria-label="c" labels={{ "cat-1": "Sky" }} />);
  expect(screen.getAllByRole("radio")[0].getAttribute("aria-label")).toBe("Sky");
});

test("Key: default tone fg, ai live dot uses hz-live-dot-ai, disabled reaches the toolbar button", () => {
  const { container } = render(wrap(<Toolbar><Key label="One" /><Key label="Two" live="ai" disabled /></Toolbar>));
  expect(screen.getByRole("button", { name: "One" }).className).toContain("text-hz-fg");
  expect(container.querySelector(".hz-live-dot-ai")).not.toBeNull();
  expect(container.querySelector(".hz-live-dot")).toBeNull();
  expect((screen.getByRole("button", { name: "Two" }) as HTMLButtonElement).disabled).toBe(true);
});

test("demo copy is neutral", () => {
  render(wrap(<><ButtonGroup /><ToggleButton /></>));
  expect(screen.getByRole("button", { name: "Day" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Wrap lines" })).toBeTruthy();
});

test("SplitButton default menu uses neutral copy", async () => {
  render(wrap(<SplitButton />));
  await userEvent.click(screen.getByRole("button", { name: "More options" }));
  expect(screen.getAllByRole("menuitem").map((i) => i.textContent)).toEqual(expect.arrayContaining([expect.stringContaining("Run in watch mode"), expect.stringContaining("Profile build")]));
});

test("SegmentedControl sm total height is control-sm; IconButton selected ghost shares the constant", () => {
  render(wrap(<><SegmentedControl size="sm" /><IconButton selected /></>));
  expect(screen.getAllByRole("radio")[0].className).toContain("h-5");
  expect(screen.getByRole("button", { name: "Settings" }).className).toContain("bg-hz-key-down");
});

test("Radio hairline only while unchecked", () => {
  render(<RadioGroup aria-label="g" />);
  const r = screen.getAllByRole("radio")[0];
  expect(tokens(r)).not.toContain("ring-1");
  expect(tokens(r)).toContain("data-[state=unchecked]:ring-1");
});

test("Button disabled uses the shared disabled look", () => {
  render(<Button disabled>x</Button>);
  expect(screen.getByRole("button").className).toContain("disabled:opacity-45");
});
