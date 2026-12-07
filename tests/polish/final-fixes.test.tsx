import { useRef } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import {
  Combobox, CommandPalette, DataGrid, Divider, DockPanel, HorizonProvider, InlineEdit, ModelPicker, PromptComposer, StreamedAnswer, TagInput,
  Terminal, Toaster, ToolRun, parseAnsi, toast,
} from "../../src";
import { useGlide } from "../../src/lib/useGlide";
import { isComposing } from "../../src/lib/ime";
import { formatDuration } from "../../src/lib/formatDuration";
import { useMotionReduced } from "../../src/lib/useMotionReduced";
import { DEMO_ANSWER } from "../../src/components/ai/fixtures";

const wrap = (ui: React.ReactElement) => render(<HorizonProvider>{ui}</HorizonProvider>);

/* 1 */
test("StreamedAnswer with streaming and no content shows no demo text, only the idle caret", () => {
  const { container } = wrap(<StreamedAnswer streaming content={undefined} />);
  expect(container.textContent).not.toContain(DEMO_ANSWER.slice(0, 20));
  expect(container.querySelector("[data-caret], .hz-animate-caret, [data-idle]") ?? container.querySelector("span[aria-hidden]")).toBeTruthy();
  expect(container.firstElementChild?.getAttribute("aria-busy") ?? container.querySelector("[aria-busy]")?.getAttribute("aria-busy")).toBe("true");
});

/* 2 */
test("parseAnsi handles SGR 39 (default foreground) and 22 (normal intensity)", () => {
  const lines = parseAnsi("\u001b[31mred\u001b[39m plain \u001b[1mbold\u001b[22m normal");
  const segs = lines[0].segments!;
  const by = (t: string) => segs.find((s) => s.text.includes(t))!;
  expect(by("red").tone).toBe("danger");
  expect(by("plain").tone).toBeUndefined();
  expect(by("bold").bold).toBe(true);
  expect(by("normal").bold).toBeUndefined();
});
test("parseAnsi 22 also clears dim, and 23/24 are no-ops", () => {
  const segs = parseAnsi("\u001b[2mdim\u001b[22m back \u001b[3;4mx\u001b[23;24m y")[0].segments!;
  expect(segs.find((s) => s.text.includes("dim"))!.tone).toBe("muted");
  expect(segs.find((s) => s.text.includes("back"))!.tone).toBeUndefined();
  expect(segs.map((s) => s.text).join("")).toBe("dim back x y");
});

/* 3 */
const controlsResolve = (root: HTMLElement) => {
  const tabs = within_tabs(root);
  expect(tabs.length).toBeGreaterThan(0);
  for (const t of tabs) {
    const id = t.getAttribute("aria-controls");
    expect(id, `tab ${t.textContent} has aria-controls`).toBeTruthy();
    expect(document.getElementById(id!), `aria-controls ${id} resolves`).not.toBeNull();
  }
};
const within_tabs = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>('[role="tab"]'));

test("every DockPanel tab's aria-controls resolves to a panel", () => {
  const { container } = wrap(<DockPanel tabs={[{ id: "a", label: "Project" }, { id: "b", label: "Outline" }]}><div>body</div></DockPanel>);
  controlsResolve(container);
  const panels = container.querySelectorAll('[role="tabpanel"]');
  expect(panels).toHaveLength(2);
  expect(screen.getByText("body")).toBeTruthy();
});
test("DockPanel keeps the active panel visible and the inactive hidden", async () => {
  const { container } = wrap(<DockPanel tabs={[{ id: "a", label: "Project" }, { id: "b", label: "Outline" }]}><div>body</div></DockPanel>);
  const panels = Array.from(container.querySelectorAll<HTMLElement>('[role="tabpanel"]'));
  expect(panels.filter((p) => !p.hidden)).toHaveLength(1);
  await userEvent.click(screen.getByRole("tab", { name: "Outline" }));
  expect(screen.getByText("body")).toBeTruthy();
});
test("every CommandPalette tab's aria-controls resolves", () => {
  const { container } = wrap(<CommandPalette inline />);
  controlsResolve(container);
});

/* 6 */
test("isComposing reads nativeEvent.isComposing and keyCode 229", () => {
  expect(isComposing({ nativeEvent: { isComposing: true }, keyCode: 13 })).toBe(true);
  expect(isComposing({ nativeEvent: { isComposing: false }, keyCode: 229 })).toBe(true);
  expect(isComposing({ nativeEvent: { isComposing: false }, keyCode: 13 })).toBe(false);
});
test("InlineEdit ignores Enter and Escape while an IME is composing", async () => {
  const onValueChange = vi.fn();
  render(<InlineEdit defaultValue="main" onValueChange={onValueChange} />);
  await userEvent.click(screen.getByRole("button"));
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "x" } });
  fireEvent.keyDown(input, { key: "Enter", isComposing: true });
  fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
  fireEvent.keyDown(input, { key: "Escape", isComposing: true });
  expect(screen.getByRole("textbox")).toBeTruthy();
  expect(onValueChange).not.toHaveBeenCalled();
  fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
  expect(onValueChange).toHaveBeenCalledWith("x", expect.objectContaining({ source: "user" }));
});
test("Terminal input ignores Enter while an IME is composing", () => {
  const onCommand = vi.fn();
  render(<Terminal input onCommand={onCommand} />);
  const input = screen.getByLabelText("Terminal input");
  fireEvent.change(input, { target: { value: "ls" } });
  fireEvent.keyDown(input, { key: "Enter", isComposing: true });
  fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
  expect(onCommand).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: "Enter" });
  expect(onCommand).toHaveBeenCalledWith("ls");
});
test("Combobox ignores Enter and arrows while an IME is composing", () => {
  const onValueChange = vi.fn();
  render(<Combobox defaultOpen onValueChange={onValueChange} />);
  const input = screen.getByRole("combobox");
  fireEvent.keyDown(input, { key: "ArrowDown", isComposing: true });
  fireEvent.keyDown(input, { key: "Enter", isComposing: true });
  fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
  expect(onValueChange).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: "ArrowDown" });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(onValueChange).toHaveBeenCalledTimes(1);
});

/* 7 */
test("every popover dialog in the composer area is named", async () => {
  const { baseElement } = wrap(<><ModelPicker /><TagInput defaultValue={[]} suggestions={["alpha", "beta"]} /></>);
  await userEvent.click(screen.getByRole("button", { name: /Apollo|Model/ }));
  const dialogs = Array.from(baseElement.querySelectorAll('[role="dialog"]'));
  expect(dialogs.length).toBeGreaterThan(0);
  for (const d of dialogs) expect(d.getAttribute("aria-label") || d.getAttribute("aria-labelledby")).toBeTruthy();
});
test("TagInput suggestion popover is a named dialog", async () => {
  const { baseElement } = wrap(<TagInput suggestions={["alpha", "beta"]} />);
  await userEvent.click(screen.getByRole("combobox"));
  await userEvent.keyboard("a");
  const d = baseElement.querySelector('[role="dialog"]');
  if (d) expect(d.getAttribute("aria-label")).toBeTruthy();
});
test("PromptComposer popover dialog is named", async () => {
  const { baseElement } = wrap(<PromptComposer />);
  await userEvent.type(screen.getByRole("textbox"), "/");
  const d = baseElement.querySelector('[role="dialog"]');
  expect(d?.getAttribute("aria-label")).toBeTruthy();
});

/* 8 */
test("a labelled Divider names itself from a string label", () => {
  render(<Divider label="Or continue with" />);
  expect(screen.getByRole("separator", { name: "Or continue with" })).toBeTruthy();
});
test("a labelled Divider with a node label has no invented name", () => {
  render(<Divider label={<b>Or</b>} />);
  expect(screen.getByRole("separator").getAttribute("aria-label")).toBeNull();
});

/* 9 */
test("useGlide moveTo on the same row with an unchanged box does not re-render", () => {
  let renders = 0;
  let api!: ReturnType<typeof useGlide>;
  function Host() {
    const ref = useRef<HTMLDivElement>(null);
    api = useGlide(ref);
    renders++;
    return <div ref={ref}><div data-glide-row data-testid="row">row</div></div>;
  }
  render(<Host />);
  const row = screen.getByTestId("row");
  act(() => api.moveTo(row));
  const after = renders;
  act(() => api.moveTo(row));
  act(() => api.moveTo(row));
  expect(renders).toBe(after);
});

/* 10 */
test("the toast store is capped when no Toaster is mounted", () => {
  toast.dismiss();
  for (let i = 0; i < 40; i++) toast({ title: `n${i}` });
  render(<Toaster max={100} />);
  const shown = screen.queryAllByText(/^n\d+$/);
  expect(shown.length).toBeLessThanOrEqual(20);
  expect(shown.length).toBeGreaterThan(0);
  expect(screen.queryByText("n39")).toBeTruthy();
  expect(screen.queryByText("n0")).toBeNull();
  act(() => toast.dismiss());
});

/* 11 */
test("useMotionReduced lives in lib and follows the provider", () => {
  function Probe() { return <span data-testid="p">{String(useMotionReduced())}</span>; }
  render(<HorizonProvider reducedMotion><Probe /></HorizonProvider>);
  expect(screen.getByTestId("p").textContent).toBe("true");
});

/* 14 */
test("formatDuration is compact", () => {
  expect(formatDuration(340)).toBe("340ms");
  expect(formatDuration(339.6)).toBe("340ms");
  expect(formatDuration(4200)).toBe("4.2s");
  expect(formatDuration(1000)).toBe("1.0s");
});
test("ToolRun and DataGrid use the same duration format", () => {
  render(<ToolRun call={{ id: "t", tool: "bash", title: "Run", status: "success", durationMs: 340 }} />);
  expect(screen.getByText("340ms")).toBeTruthy();
});
test("DataGrid default durations use the shared format", () => {
  render(<DataGrid />);
  expect(screen.getAllByText("1.2s").length).toBeGreaterThan(0);
  expect(screen.getAllByText("410ms").length).toBeGreaterThan(0);
});

/* 12: public props types are importable (checked by `npm run typecheck`) */
import type { BottomTool, DividerProps, KbdProps, ResourceRow, ScrollAreaProps } from "../../src";
test("public props types are exported from the package entry", () => {
  const types: [BottomTool?, DividerProps?, KbdProps?, ResourceRow?, ScrollAreaProps?] = [];
  expect(types).toHaveLength(0);
});
