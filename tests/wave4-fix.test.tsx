import { useState } from "react";
import { act, render as rtlRender, screen, fireEvent, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DEFAULT_STEPS } from "../src/components/overlays/Stepper";
import {
  Dialog, Sheet, Popover, HoverCard, DropdownMenu, CommandPalette, Sidebar, Stepper, Pagination, Tabs, SegmentedControl, Accordion,
  SplitButton, ContextMenu, InlineEdit, ShortcutInput, Toaster, toast, Checkbox, Select, TextField, FormField, HorizonProvider,
} from "../src";

const render = (ui: React.ReactElement) => rtlRender(ui, { wrapper: HorizonProvider });
const cls = (e: Element | null | undefined) => (e?.getAttribute("class") ?? "").split(/\s+/);

afterEach(() => { act(() => toast.dismiss()); });

/* 1. Initial focus */
test("Dialog with a Checkbox first focuses the visible checkbox, not Radix's hidden input", async () => {
  render(
    <Dialog defaultOpen>
      <form><Checkbox>Remember me</Checkbox><TextField aria-label="Name" /></form>
    </Dialog>,
  );
  const box = await screen.findByRole("checkbox", { name: "Remember me" });
  await waitFor(() => expect(document.activeElement).toBe(box));
});

test("Dialog with a Select first focuses the Select trigger, never the panel", async () => {
  render(
    <Sheet defaultOpen>
      <form><Select aria-label="Region" options={[{ value: "a", label: "A" }]} defaultValue="a" /></form>
    </Sheet>,
  );
  const trigger = await screen.findByRole("combobox", { name: "Region" });
  await waitFor(() => expect(document.activeElement).toBe(trigger));
  expect(document.activeElement).not.toBe(screen.getByRole("dialog"));
});

/* 2. Escape ownership */
test("Escape in an editing InlineEdit inside a Dialog cancels the edit and keeps the dialog open", async () => {
  const onOpenChange = vi.fn();
  render(<Dialog defaultOpen onOpenChange={onOpenChange}><InlineEdit defaultValue="alpha" /></Dialog>);
  await userEvent.click(await screen.findByRole("button", { name: "alpha" }));
  const input = screen.getByRole("textbox");
  await userEvent.type(input, "zzz");
  await userEvent.keyboard("{Escape}");
  expect(screen.getByRole("button", { name: "alpha" })).toBeTruthy();
  expect(onOpenChange).not.toHaveBeenCalled();
  expect(screen.getByRole("dialog")).toBeTruthy();
  await userEvent.keyboard("{Escape}");
  expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ source: "user" }));
});

test("Escape while ShortcutInput records inside a Dialog does not close the dialog", async () => {
  const onOpenChange = vi.fn();
  render(<Dialog defaultOpen onOpenChange={onOpenChange}><ShortcutInput /></Dialog>);
  const field = await screen.findByRole("textbox", { name: "Keyboard shortcut" });
  act(() => field.focus());
  expect(field.hasAttribute("data-hz-owns-escape")).toBe(true);
  await userEvent.keyboard("{Escape}");
  expect(onOpenChange).not.toHaveBeenCalled();
  expect(screen.getByRole("dialog")).toBeTruthy();
  // The first Escape ends recording (blur) even though the overlay preventDefault()s it in capture phase…
  expect(document.activeElement).not.toBe(field);
  expect(field.hasAttribute("data-hz-owns-escape")).toBe(false);
  // …so a second Escape closes the dialog.
  await userEvent.keyboard("{Escape}");
  expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.objectContaining({ source: "user" }));
});

test("Escape in an editing InlineEdit inside a Popover keeps the popover open", async () => {
  const onOpenChange = vi.fn();
  render(<Popover defaultOpen onOpenChange={onOpenChange} trigger={<button>t</button>}><InlineEdit defaultValue="alpha" /></Popover>);
  await userEvent.click(await screen.findByRole("button", { name: "alpha" }));
  await userEvent.keyboard("{Escape}");
  expect(onOpenChange).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "alpha" })).toBeTruthy();
});

/* 3. Toasts above overlays */
test("Toaster is on the toast layer and marked", () => {
  const { container } = render(<Toaster />);
  const region = container.querySelector("[data-hz-toaster]")!;
  expect(region).toBeTruthy();
  expect(cls(region)).toContain("z-[60]");
});

test("with a Dialog open, a toast action is clickable and the dialog stays open", async () => {
  const onOpenChange = vi.fn();
  const onClick = vi.fn();
  render(<><Dialog defaultOpen onOpenChange={onOpenChange} /><Toaster /></>);
  await screen.findByRole("dialog");
  act(() => { toast({ title: "Build failed", action: { label: "Open log", onClick } }); });
  const btn = await screen.findByRole("button", { name: "Open log", hidden: true });
  // jsdom has no stylesheet, so userEvent would see the modal body's pointer-events:none; drive the events directly.
  fireEvent.pointerDown(btn);
  fireEvent.mouseDown(btn);
  fireEvent.pointerUp(btn);
  fireEvent.click(btn);
  expect(onClick).toHaveBeenCalled();
  expect(onOpenChange).not.toHaveBeenCalled();
  expect(screen.getByRole("dialog")).toBeTruthy();
});

/* 4. Shortcut glyphs */
test("Menu item name has no glyphs and exposes aria-keyshortcuts", async () => {
  render(<DropdownMenu defaultOpen />);
  const item = await screen.findByRole("menuitem", { name: "Copy path" });
  expect(item.getAttribute("aria-keyshortcuts")).toBe("Meta+Shift+C");
});

test("palette option names do not change with activity and carry aria-keyshortcuts", () => {
  render(<CommandPalette inline items={[
    { id: "1", label: "New file", group: "Actions", shortcut: ["⌘", "N"] },
    { id: "2", label: "Duplicate", group: "Actions", shortcut: ["⌘", "D"] },
  ]} />);
  const [a, b] = screen.getAllByRole("option");
  expect(a.getAttribute("aria-keyshortcuts")).toBe("Meta+N");
  expect(a.hasAttribute("data-active")).toBe(true);
  expect(screen.getByRole("option", { name: "New file" })).toBe(a);
  expect(screen.getByRole("option", { name: "Duplicate" })).toBe(b);
  fireEvent.mouseMove(b);
  expect(b.hasAttribute("data-active")).toBe(true);
  expect(screen.getByRole("option", { name: "New file" })).toBe(a);
  expect(screen.getByRole("option", { name: "Duplicate" })).toBe(b);
});

test("Sidebar search badge is aria-hidden", () => {
  render(<Sidebar />);
  const search = screen.getByRole("button", { name: "Search" });
  expect(search.getAttribute("aria-keyshortcuts")).toBe("Meta+K");
});

/* Minors */
test("Stepper done steps announce completion", () => {
  render(<Stepper steps={DEFAULT_STEPS} defaultCurrent={2} />);
  const first = screen.getAllByRole("button")[0];
  expect(first.getAttribute("aria-labelledby")).toBeTruthy();
  expect(document.getElementById(first.getAttribute("aria-labelledby")!)!.textContent).toMatch(/Completed/);
});

test("Pagination controlled mode: an ignored Previous does not steal focus when the page later changes", async () => {
  const noop = () => {};
  const { rerender } = rtlRender(<HorizonProvider><Pagination page={2} pageCount={5} onPageChange={noop} /></HorizonProvider>);
  await userEvent.click(screen.getByRole("button", { name: "Previous page" })); // heads to page 1; parent ignores it
  const page4 = screen.getByRole("button", { name: "Page 4" });
  await userEvent.click(page4); // also ignored
  expect(document.activeElement).toBe(page4);
  rerender(<HorizonProvider><Pagination page={1} pageCount={5} onPageChange={noop} /></HorizonProvider>);
  expect(document.activeElement).toBe(page4);
});

test("Pagination uncontrolled: stepping onto the last page keeps focus on the current page", async () => {
  render(<Pagination defaultPage={2} pageCount={5} />);
  await userEvent.click(screen.getByRole("button", { name: "Previous page" }));
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Page 1" }));
});

test("CommandPalette ⌘K keycap only with hotkey and not inline; tabs aria-controls the list", () => {
  const a = render(<CommandPalette inline />);
  expect(a.container.textContent).not.toContain("⌘K");
  expect(a.container.querySelector('[role="tab"]')!.getAttribute("aria-controls")).toBe(a.container.querySelector('[role="listbox"]')!.id);
  a.unmount();
  render(<CommandPalette defaultOpen hotkey />);
  expect(document.body.textContent).toContain("⌘K");
});

test("CommandPalette hotkey off hides the keycap", () => {
  render(<CommandPalette defaultOpen hotkey={false} />);
  expect(document.body.textContent).not.toContain("⌘K");
});

test("Popover and HoverCard render into a container", async () => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  render(<Popover defaultOpen container={host} trigger={<button>t</button>}>in popover</Popover>);
  await waitFor(() => expect(within(host).getByText("in popover")).toBeTruthy());
  render(<HoverCard defaultOpen container={host} trigger={<button>h</button>}>in card</HoverCard>);
  await waitFor(() => expect(within(host).getByText("in card")).toBeTruthy());
});

test("SplitButton item ids are index-based (duplicate labels allowed)", async () => {
  const spy = vi.spyOn(console, "error").mockImplementation(() => {});
  render(<SplitButton menu={[{ label: "Same" }, { label: "Same" }]} />);
  await userEvent.click(screen.getByRole("button", { name: "More options" }));
  expect(await screen.findAllByRole("menuitem", { name: "Same" })).toHaveLength(2);
  expect(spy.mock.calls.flat().join(" ")).not.toMatch(/same key/i);
  spy.mockRestore();
});

test("Sidebar groups are role=group labelled by their heading", () => {
  const { container } = render(<Sidebar />);
  const g = screen.getByRole("group", { name: "Workspace" });
  expect(container.querySelector("section")).toBeNull();
  expect(g).toBeTruthy();
});

test("ContextMenu default target is focusable with a focus ring", () => {
  render(<ContextMenu />);
  const t = screen.getByText("Right-click here");
  expect(t.getAttribute("tabindex")).toBe("0");
  expect(cls(t)).toContain("hz-focus-ring");
});

test("inactive Tabs and SegmentedControl labels use fg-muted", () => {
  render(<Tabs items={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} defaultValue="a" />);
  expect(cls(screen.getByRole("tab", { name: "B" }))).toContain("text-hz-fg-muted");
  expect(cls(screen.getByRole("tab", { name: "B" }))).not.toContain("text-hz-fg-subtle");
  rtlRender(<SegmentedControl />);
  const inactive = screen.getAllByRole("radio").find((r) => r.getAttribute("aria-checked") === "false")!;
  expect(cls(inactive)).toContain("text-hz-fg-muted");
});

test("Stepper body uses hover-2", () => {
  const { container } = render(<Stepper />);
  expect(container.innerHTML).toContain("bg-hz-hover-2");
  expect(container.innerHTML).not.toContain("bg-hz-inset");
});

test("Accordion and palette defaults are neutral (R72)", () => {
  const { container } = render(<Accordion />);
  expect(container.textContent).toContain("Shortcuts");
  expect(container.textContent).not.toMatch(/keymap/i);
  const p = render(<CommandPalette inline />);
  const row = within(p.container).getByRole("option", { name: "Toggle sidebar" });
  expect(row.textContent).not.toContain("⌘B");
});
