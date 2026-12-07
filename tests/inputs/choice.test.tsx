import { createRef } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Checkbox, RadioGroup, Radio, Switch, Select, Combobox, TagInput } from "../../src";

test("Checkbox toggles and supports indeterminate", async () => {
  const onCheckedChange = vi.fn();
  const { rerender } = render(<Checkbox onCheckedChange={onCheckedChange}>Lint</Checkbox>);
  await userEvent.click(screen.getByRole("checkbox", { name: "Lint" }));
  expect(onCheckedChange).toHaveBeenCalledWith(true, expect.objectContaining({ source: "user" }));
  rerender(<Checkbox checked="indeterminate">Lint</Checkbox>);
  expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe("mixed");
});

test("RadioGroup selects", async () => {
  const onValueChange = vi.fn();
  render(<RadioGroup onValueChange={onValueChange} aria-label="Strategy" />);
  await userEvent.click(screen.getByRole("radio", { name: "Rebase" }));
  expect(onValueChange).toHaveBeenCalledWith("rebase", expect.objectContaining({ source: "user" }));
});

test("Switch toggles", async () => {
  render(<Switch>Auto-save</Switch>);
  const s = screen.getByRole("switch", { name: "Auto-save" });
  await userEvent.click(s);
  expect(s.getAttribute("aria-checked")).toBe("true");
});

test("Switch is the E2 grip key: pill knob with grip ridges, raised accent fill when on", () => {
  render(<><Switch aria-label="md" defaultChecked /><Switch aria-label="sm" size="sm" /></>);
  const md = screen.getByRole("switch", { name: "md" });
  expect(md.className).toContain("bg-hz-accent-fill");
  expect(md.className).toContain("shadow-hz-fill");
  const mdKnob = md.firstElementChild!.className;
  expect(mdKnob).toContain("w-5");
  expect(mdKnob).toContain("h-4");
  expect(mdKnob).toContain("data-[state=checked]:translate-x-3");
  expect(mdKnob).toContain("before:left-[calc(50%-2px)]");
  expect(mdKnob).toContain("after:left-[calc(50%+1px)]");
  const smKnob = screen.getByRole("switch", { name: "sm" }).firstElementChild!.className;
  expect(smKnob).toContain("w-4");
  expect(smKnob).toContain("h-3");
  expect(smKnob).toContain("data-[state=checked]:translate-x-2");
});

test("Select shows the default value", () => {
  render(<Select aria-label="SDK" />);
  expect(screen.getByRole("combobox", { name: "SDK" }).textContent).toContain("Runtime 21");
});

test("Combobox filters and selects with keyboard", async () => {
  const onValueChange = vi.fn();
  render(<Combobox options={[{ value: "main", label: "main" }, { value: "dev", label: "dev" }, { value: "feature/x", label: "feature/x" }]} onValueChange={onValueChange} aria-label="Branch" />);
  const input = screen.getByRole("combobox", { name: "Branch" });
  await userEvent.type(input, "fea");
  expect(screen.getAllByRole("option")).toHaveLength(1);
  await userEvent.keyboard("{ArrowDown}{Enter}");
  expect(onValueChange).toHaveBeenCalledWith("feature/x", expect.objectContaining({ source: "user" }));
});

test("TagInput adds and removes", async () => {
  const onValueChange = vi.fn();
  render(<TagInput defaultValue={["a"]} onValueChange={onValueChange} aria-label="tags" />);
  const input = screen.getByLabelText("tags");
  await userEvent.type(input, "b{Enter}");
  expect(onValueChange).toHaveBeenLastCalledWith(["a", "b"], expect.objectContaining({ source: "user" }));
  await userEvent.type(input, "{Backspace}");
  expect(onValueChange).toHaveBeenLastCalledWith(["a"], expect.objectContaining({ source: "user" }));
});

test("Combobox Escape closes, empty state, aria wiring", async () => {
  render(<Combobox aria-label="Branch" />);
  const input = screen.getByRole("combobox", { name: "Branch" });
  expect(input.getAttribute("aria-expanded")).toBe("false");
  await userEvent.type(input, "zzz");
  expect(screen.getByText("No matches")).toBeTruthy();
  await userEvent.clear(input);
  await userEvent.type(input, "ma");
  expect(input.getAttribute("aria-expanded")).toBe("true");
  await userEvent.keyboard("{ArrowDown}");
  const active = input.getAttribute("aria-activedescendant")!;
  expect(document.getElementById(active)!.getAttribute("role")).toBe("option");
  await userEvent.keyboard("{Escape}");
  expect(input.getAttribute("aria-expanded")).toBe("false");
});

test("TagInput comma adds, max limits, chip remove button works", async () => {
  const onValueChange = vi.fn();
  render(<TagInput defaultValue={["a"]} max={2} onValueChange={onValueChange} aria-label="tags" />);
  const input = screen.getByLabelText("tags");
  await userEvent.type(input, "b,c,");
  expect(onValueChange).toHaveBeenLastCalledWith(["a", "b"], expect.objectContaining({ source: "user" }));
  await userEvent.click(screen.getByRole("button", { name: "Remove a" }));
  expect(onValueChange).toHaveBeenLastCalledWith(["b"], expect.objectContaining({ source: "user" }));
});

test("RadioGroup children mode renders Radio items", async () => {
  const onValueChange = vi.fn();
  render(<RadioGroup aria-label="x" defaultValue="a" onValueChange={onValueChange}><Radio value="a">Alpha</Radio><Radio value="b">Beta</Radio></RadioGroup>);
  expect(screen.getAllByRole("radio")).toHaveLength(2);
  expect(screen.getByRole("radio", { name: "Alpha" }).getAttribute("aria-checked")).toBe("true");
  await userEvent.click(screen.getByRole("radio", { name: "Beta" }));
  expect(onValueChange).toHaveBeenCalledWith("b", expect.objectContaining({ source: "user" }));
});

const OPTS = [{ value: "a", label: "alpha" }, { value: "b", label: "beta", disabled: true }, { value: "c", label: "gamma" }];

test("disabled RadioGroup dims its rows", () => {
  render(<RadioGroup aria-label="x" disabled />);
  expect(screen.getAllByRole("radio")[0].parentElement!.className).toContain("opacity-45");
});

test("Combobox typing leaves no active option; ArrowDown wraps; skips disabled; Enter closes", async () => {
  const onValueChange = vi.fn();
  render(<Combobox options={OPTS} aria-label="B" onValueChange={onValueChange} />);
  const input = screen.getByRole("combobox", { name: "B" });
  await userEvent.type(input, "a");
  expect(input.getAttribute("aria-activedescendant")).toBeNull();
  await userEvent.clear(input);
  await userEvent.click(input);
  await userEvent.keyboard("{ArrowDown}");
  const id0 = input.getAttribute("aria-activedescendant");
  await userEvent.keyboard("{ArrowDown}");
  expect(document.getElementById(input.getAttribute("aria-activedescendant")!)!.textContent).toBe("gamma");
  await userEvent.keyboard("{ArrowDown}");
  expect(input.getAttribute("aria-activedescendant")).toBe(id0);
  await userEvent.keyboard("{Enter}");
  expect(onValueChange).toHaveBeenCalledWith("a", expect.objectContaining({ source: "user" }));
  expect(input.getAttribute("aria-expanded")).toBe("false");
});

test("Combobox disabled is not expanded", () => {
  render(<Combobox aria-label="B" disabled defaultOpen />);
  expect(screen.getByRole("combobox").getAttribute("aria-expanded")).toBe("false");
});

test("TagInput suggestions: combobox role, keyboard pick, Escape, IME guard", async () => {
  const onValueChange = vi.fn();
  render(<TagInput defaultValue={[]} suggestions={["backend", "infra", "docs", "bug", "feature"]} onValueChange={onValueChange} aria-label="tags" />);
  const input = screen.getByRole("combobox", { name: "tags" });
  await userEvent.click(input);
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  expect(document.getElementById(input.getAttribute("aria-activedescendant")!)!.textContent).toBe("infra");
  await userEvent.keyboard("{Enter}");
  expect(onValueChange).toHaveBeenLastCalledWith(["infra"], expect.objectContaining({ source: "user" }));
  await userEvent.keyboard("{Escape}");
  expect(input.getAttribute("aria-expanded")).toBe("false");
  fireEvent.change(input, { target: { value: "zz" } });
  fireEvent.keyDown(input, { key: "Enter", isComposing: true });
  expect(onValueChange).toHaveBeenCalledTimes(1);
});

test("TagInput disabled hides remove and ignores typing", () => {
  render(<TagInput disabled aria-label="tags" />);
  expect((screen.getByLabelText("tags") as HTMLInputElement).disabled).toBe(true);
  expect(screen.queryAllByRole("button")).toHaveLength(0);
});

test("refs and aria-label forwarding", () => {
  const c = createRef<HTMLButtonElement>(), s = createRef<HTMLButtonElement>(), r = createRef<HTMLDivElement>(), t = createRef<HTMLDivElement>(), cb = createRef<HTMLInputElement>(), sel = createRef<HTMLButtonElement>();
  render(<><Checkbox ref={c} /><Switch ref={s} aria-label="Sw">x</Switch><RadioGroup ref={r} aria-label="r" /><TagInput ref={t} /><Combobox ref={cb} aria-label="cb" /><Select ref={sel} aria-label="sel" /></>);
  for (const ref of [c, s, r, t, cb, sel]) expect(ref.current).toBeInstanceOf(HTMLElement);
  expect(screen.getByRole("switch").getAttribute("aria-label")).toBe("Sw");
});

test("static state props render", () => {
  render(<><Switch state="focused" /><Select state="hover" aria-label="s" /><Combobox state="focused" aria-label="c" /><TagInput state="hover" /></>);
  expect(document.querySelectorAll("[data-hz-focused]").length).toBeGreaterThanOrEqual(2);
});
