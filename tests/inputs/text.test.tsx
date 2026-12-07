import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FormField, TextField, TextArea, SearchField, NumberField, InlineEdit, ShortcutInput, useFormField } from "../../src";

test("FormField wires label, message and aria-describedby", () => {
  render(<FormField label="Name" message="Required" validation="error"><TextField /></FormField>);
  const input = screen.getByLabelText("Name");
  const describedBy = input.getAttribute("aria-describedby")!;
  expect(document.getElementById(describedBy.split(" ")[0])!.textContent).toContain("Required");
  expect(input.getAttribute("aria-invalid")).toBe("true");
});

test("FormField renders hint and required marker; useFormField exposes context", () => {
  function Probe() {
    const f = useFormField();
    return <span data-testid="p">{`${f.validation}|${f.required}|${Boolean(f.id)}`}</span>;
  }
  render(<FormField label="Branch" hint="Lowercase only" required validation="warning" message="Looks odd"><Probe /></FormField>);
  expect(screen.getByText("Lowercase only")).toBeTruthy();
  expect(screen.getByText("*")).toBeTruthy();
  expect(screen.getByTestId("p").textContent).toBe("warning|true|true");
});

test("useFormField outside a FormField returns neutral defaults", () => {
  function Probe() {
    const f = useFormField();
    return <span data-testid="p">{`${f.validation}|${f.required}|${String(f.id)}`}</span>;
  }
  render(<Probe />);
  expect(screen.getByTestId("p").textContent).toBe("none|false|undefined");
});

test("TextField well carries the contract classes and validation rings", () => {
  const { container, rerender } = render(<TextField aria-label="a" />);
  const well = container.firstElementChild as HTMLElement;
  for (const c of ["hz-field", "rounded-hz-field", "h-hz-field", "px-3", "text-hz-md"]) expect(well.className).toContain(c);
  expect(screen.getByPlaceholderText("Project name")).toBeTruthy();
  rerender(<TextField aria-label="a" validation="error" />);
  expect((container.firstElementChild as HTMLElement).className).toContain("ring-hz-danger");
  rerender(<TextField aria-label="a" validation="warning" />);
  expect((container.firstElementChild as HTMLElement).className).toContain("ring-hz-warning");
  rerender(<TextField aria-label="a" validation="success" />);
  expect((container.firstElementChild as HTMLElement).className).toContain("ring-hz-success");
});

test("TextField static states and disabled", () => {
  const { container, rerender } = render(<TextField aria-label="a" state="focused" />);
  expect((container.firstElementChild as HTMLElement).hasAttribute("data-hz-focused")).toBe(true);
  rerender(<TextField aria-label="a" state="hover" />);
  expect((container.firstElementChild as HTMLElement).hasAttribute("data-hz-hover")).toBe(true);
  rerender(<TextField aria-label="a" disabled />);
  expect((container.firstElementChild as HTMLElement).className).toContain("opacity-45");
  expect((screen.getByLabelText("a") as HTMLInputElement).disabled).toBe(true);
});

test("TextField clearable clears", async () => {
  const onClear = vi.fn();
  render(<TextField defaultValue="abc" clearable onClear={onClear} aria-label="q" />);
  await userEvent.click(screen.getByRole("button", { name: /clear/i }));
  expect((screen.getByLabelText("q") as HTMLInputElement).value).toBe("");
  expect(onClear).toHaveBeenCalled();
});

test("TextField clear button only appears when non-empty", async () => {
  render(<TextField clearable aria-label="q" />);
  expect(screen.queryByRole("button", { name: /clear/i })).toBeNull();
  await userEvent.type(screen.getByLabelText("q"), "x");
  expect(screen.getByRole("button", { name: /clear/i })).toBeTruthy();
});

test("SearchField is a searchbox and shows shortcut when empty", async () => {
  render(<SearchField shortcut={["⌘", "F"]} aria-label="s" />);
  expect(screen.getByText("F")).toBeTruthy();
  expect(screen.getByRole("searchbox")).toBeTruthy();
  await userEvent.type(screen.getByRole("searchbox"), "a");
  expect(screen.queryByText("F")).toBeNull();
  expect(screen.getByRole("button", { name: /clear/i })).toBeTruthy();
});

test("SearchField loading shows busy state", () => {
  render(<SearchField loading aria-label="s" />);
  expect(screen.getByRole("searchbox").getAttribute("aria-busy")).toBe("true");
});

test("NumberField steps with arrows and clamps", async () => {
  const onValueChange = vi.fn();
  render(<NumberField defaultValue={9} max={10} onValueChange={onValueChange} aria-label="n" />);
  const input = screen.getByLabelText("n");
  await userEvent.type(input, "{ArrowUp}{ArrowUp}");
  expect(onValueChange).toHaveBeenLastCalledWith(10, expect.objectContaining({ source: "user" }));
});

test("NumberField clamps at min, steps via buttons, commits typed value on blur", async () => {
  const onValueChange = vi.fn();
  render(<NumberField defaultValue={1} min={0} max={50} unit="px" onValueChange={onValueChange} aria-label="n" />);
  const input = screen.getByLabelText("n") as HTMLInputElement;
  await userEvent.type(input, "{ArrowDown}{ArrowDown}{ArrowDown}");
  expect(onValueChange).toHaveBeenLastCalledWith(0, expect.objectContaining({ source: "user" }));
  await userEvent.click(screen.getByRole("button", { name: /increase/i }));
  expect(onValueChange).toHaveBeenLastCalledWith(1, expect.objectContaining({ source: "user" }));
  await userEvent.clear(input);
  await userEvent.type(input, "99");
  await userEvent.tab();
  expect(onValueChange).toHaveBeenLastCalledWith(50, expect.objectContaining({ source: "user" }));
  expect(input.value).toBe("50");
  expect(screen.getByText("px")).toBeTruthy();
});

test("InlineEdit commits on Enter and cancels on Escape", async () => {
  const onValueChange = vi.fn();
  render(<InlineEdit defaultValue="main" onValueChange={onValueChange} />);
  await userEvent.click(screen.getByText("main"));
  const input = screen.getByRole("textbox");
  await userEvent.clear(input);
  await userEvent.type(input, "dev{Enter}");
  expect(onValueChange).toHaveBeenCalledWith("dev", expect.objectContaining({ source: "user" }));
  expect(screen.getByText("dev")).toBeTruthy();

  onValueChange.mockClear();
  await userEvent.click(screen.getByText("dev"));
  await userEvent.type(screen.getByRole("textbox"), "xyz{Escape}");
  expect(onValueChange).not.toHaveBeenCalled();
  expect(screen.getByText("dev")).toBeTruthy();
});

test("ShortcutInput records a combo", async () => {
  const onValueChange = vi.fn();
  render(<ShortcutInput defaultValue={[]} onValueChange={onValueChange} />);
  await userEvent.click(screen.getByRole("textbox"));
  expect(screen.getByText("Press keys…")).toBeTruthy();
  await userEvent.keyboard("{Meta>}{Shift>}k{/Shift}{/Meta}");
  expect(onValueChange).toHaveBeenLastCalledWith(["⌘", "⇧", "K"], expect.objectContaining({ source: "user" }));
});

test("ShortcutInput Backspace clears", async () => {
  const onValueChange = vi.fn();
  render(<ShortcutInput onValueChange={onValueChange} />);
  expect(screen.getByText("P")).toBeTruthy();
  await userEvent.click(screen.getByRole("textbox"));
  await userEvent.keyboard("{Backspace}");
  expect(onValueChange).toHaveBeenLastCalledWith([], expect.objectContaining({ source: "user" }));
});

test("TextArea renders with placeholder default", () => {
  render(<TextArea />);
  expect(screen.getByPlaceholderText("Describe the change…")).toBeTruthy();
});

test("TextArea validation ring and mono", () => {
  const { container } = render(<TextArea validation="error" mono aria-label="t" />);
  expect((container.firstElementChild as HTMLElement).className).toContain("ring-hz-danger");
  expect(screen.getByLabelText("t").className).toContain("font-hz-mono");
});

test("ShortcutInput records the physical key, not the modified character", async () => {
  const onValueChange = vi.fn();
  render(<ShortcutInput defaultValue={[]} onValueChange={onValueChange} />);
  await userEvent.click(screen.getByRole("textbox"));
  await userEvent.keyboard("{Alt>}p{/Alt}");
  expect(onValueChange).toHaveBeenLastCalledWith(["⌥", "P"], expect.objectContaining({ source: "user" }));
  await userEvent.keyboard("{Shift>}1{/Shift}");
  expect(onValueChange).toHaveBeenLastCalledWith(["⇧", "1"], expect.objectContaining({ source: "user" }));
});

test("InlineEdit returns focus to the display button after Enter and Escape", async () => {
  render(<InlineEdit defaultValue="main" />);
  await userEvent.click(screen.getByText("main"));
  await userEvent.type(screen.getByRole("textbox"), "x{Enter}");
  expect(document.activeElement).toBe(screen.getByRole("button"));
  await userEvent.click(screen.getByRole("button"));
  await userEvent.keyboard("{Escape}");
  expect(document.activeElement).toBe(screen.getByRole("button"));
});

test("InlineEdit blur-commit does not steal focus back", async () => {
  render(<><InlineEdit defaultValue="main" /><button>other</button></>);
  await userEvent.click(screen.getByText("main"));
  await userEvent.click(screen.getByText("other"));
  expect(document.activeElement).toBe(screen.getByText("other"));
});

test("ShortcutInput uses e.code when the modified character differs (Option+P, Cmd+Shift+1)", () => {
  const onValueChange = vi.fn();
  render(<ShortcutInput defaultValue={[]} onValueChange={onValueChange} />);
  const el = screen.getByRole("textbox");
  fireEvent.keyDown(el, { key: "π", code: "KeyP", altKey: true });
  expect(onValueChange).toHaveBeenLastCalledWith(["⌥", "P"], expect.objectContaining({ source: "user" }));
  fireEvent.keyDown(el, { key: "!", code: "Digit1", shiftKey: true, metaKey: true });
  expect(onValueChange).toHaveBeenLastCalledWith(["⌘", "⇧", "1"], expect.objectContaining({ source: "user" }));
});
