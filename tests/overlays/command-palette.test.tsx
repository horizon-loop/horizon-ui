import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CommandPalette } from "../../src";
import { DEFAULT_TABS } from "../../src/components/overlays/CommandPalette";

const items = [
  { id: "1", label: "InvoiceService.kt", group: "Files", kind: "kotlin" as const },
  { id: "2", label: "RateTable.kt", group: "Files", kind: "kotlin" as const },
  { id: "3", label: "Reformat Code", group: "Actions", shortcut: ["⌥", "⌘", "L"] },
];

test("filters by query and selects with Enter", async () => {
  const onSelect = vi.fn();
  render(<CommandPalette inline items={items.map((i) => (i.id === "2" ? { ...i, onSelect } : i))} />);
  const input = screen.getByRole("combobox");
  await userEvent.type(input, "rate");
  expect(screen.getAllByRole("option")).toHaveLength(1);
  await userEvent.keyboard("{Enter}");
  expect(onSelect).toHaveBeenCalled();
});

test("tabs filter by group", async () => {
  render(<CommandPalette inline items={items} tabs={DEFAULT_TABS} />);
  await userEvent.click(screen.getByRole("tab", { name: "Actions" }));
  expect(screen.getAllByRole("option")).toHaveLength(1);
});

test("⌘K opens the dialog", async () => {
  const onOpenChange = vi.fn();
  render(<CommandPalette items={items} onOpenChange={onOpenChange} />);
  await userEvent.keyboard("{Meta>}k{/Meta}");
  expect(onOpenChange).toHaveBeenCalledWith(true, expect.objectContaining({ source: "user" }));
});

test("Ctrl+K opens, the dialog is named, and focus lands in the input", async () => {
  render(<CommandPalette items={items} />);
  expect(screen.queryByRole("dialog")).toBeNull();
  await userEvent.keyboard("{Control>}k{/Control}");
  expect(await screen.findByRole("dialog", { name: "Command palette" })).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole("combobox"));
});

test("hotkey={false} ignores ⌘K", async () => {
  const onOpenChange = vi.fn();
  render(<CommandPalette items={items} hotkey={false} onOpenChange={onOpenChange} />);
  await userEvent.keyboard("{Meta>}k{/Meta}");
  expect(onOpenChange).not.toHaveBeenCalled();
});

test("⌘K while open closes (toggle)", async () => {
  const onOpenChange = vi.fn();
  render(<CommandPalette defaultOpen items={items} onOpenChange={onOpenChange} />);
  await userEvent.keyboard("{Meta>}k{/Meta}");
  expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ source: "user" }));
});

test("arrow keys move aria-activedescendant, skipping nothing, and Enter selects that row then closes", async () => {
  const onSelect = vi.fn();
  const onOpenChange = vi.fn();
  render(<CommandPalette defaultOpen onOpenChange={onOpenChange} items={items.map((i) => (i.id === "2" ? { ...i, onSelect } : i))} />);
  const input = screen.getByRole("combobox");
  const opts = screen.getAllByRole("option");
  expect(input.getAttribute("aria-activedescendant")).toBe(opts[0].id);
  expect(opts[0].getAttribute("aria-selected")).toBe("true");
  await userEvent.keyboard("{ArrowDown}");
  expect(input.getAttribute("aria-activedescendant")).toBe(opts[1].id);
  await userEvent.keyboard("{Enter}");
  expect(onSelect).toHaveBeenCalledTimes(1);
  expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.objectContaining({ source: "user" }));
});

test("combobox controls the listbox", () => {
  render(<CommandPalette inline items={items} tabs={DEFAULT_TABS} />);
  const input = screen.getByRole("combobox");
  expect(input.getAttribute("aria-controls")).toBe(screen.getByRole("listbox").id);
  expect(input.getAttribute("aria-expanded")).toBe("true");
});

test("dialog: Tab and Shift+Tab cycle the tabs and wrap", async () => {
  render(<CommandPalette defaultOpen items={items} tabs={DEFAULT_TABS} />);
  const sel = () => screen.getByRole("tab", { selected: true }).textContent;
  expect(sel()).toBe("All");
  await userEvent.keyboard("{Tab}");
  expect(sel()).toBe("Files");
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  expect(sel()).toBe("All");
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  expect(sel()).toBe("Actions");
});

test("inline: Tab cycles tabs, then leaves after the last; Shift+Tab leaves before the first (no keyboard trap)", async () => {
  render(<><CommandPalette inline items={items} tabs={DEFAULT_TABS} /><button>after</button></>);
  const input = screen.getByRole("combobox");
  await userEvent.click(input);
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  expect(document.activeElement).not.toBe(input);
  await userEvent.click(input);
  for (let i = 0; i < 3; i++) await userEvent.keyboard("{Tab}");
  expect(screen.getByRole("tab", { selected: true }).textContent).toBe("Actions");
  expect(document.activeElement).toBe(input);
  await userEvent.keyboard("{Tab}");
  expect(document.activeElement).not.toBe(input);
});

test("Tab is never intercepted with fewer than two tabs", async () => {
  render(<CommandPalette inline items={items} tabs={[]} />);
  const input = screen.getByRole("combobox");
  // fireEvent returns false when the event was cancelled.
  expect(fireEvent.keyDown(input, { key: "Tab" })).toBe(true);
});

test("focus returns to the previously focused element after Escape, ⌘K toggle and Enter", async () => {
  render(<><button>opener</button><CommandPalette items={items} /></>);
  const opener = screen.getByRole("button", { name: "opener" });
  for (const close of ["{Escape}", "{Meta>}k{/Meta}", "{Enter}"]) {
    opener.focus();
    await userEvent.keyboard("{Meta>}k{/Meta}");
    expect(await screen.findByRole("dialog")).toBeTruthy();
    await userEvent.keyboard(close);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(opener);
  }
});

test("Escape reports onOpenChange(false) exactly once in the dialog", async () => {
  const onOpenChange = vi.fn();
  render(<CommandPalette defaultOpen items={items} onOpenChange={onOpenChange} />);
  await userEvent.keyboard("{Escape}");
  expect(onOpenChange.mock.calls.filter((c) => c[0] === false)).toHaveLength(1);
});

test("group names with spaces label the group by name only", () => {
  render(<CommandPalette inline items={[{ id: "a", label: "x.ts", group: "Recent files" }]} tabs={[]} />);
  expect(screen.getByRole("group", { name: "Recent files" })).toBeTruthy();
});

test("Enter during IME composition does not select", () => {
  const onSelect = vi.fn();
  render(<CommandPalette inline items={items.map((i) => (i.id === "1" ? { ...i, onSelect } : i))} />);
  fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter", isComposing: true });
  expect(onSelect).not.toHaveBeenCalled();
});

test("hotkey ignores key repeat and already-handled events", () => {
  const onOpenChange = vi.fn();
  render(<CommandPalette items={items} onOpenChange={onOpenChange} />);
  fireEvent.keyDown(window, { key: "k", metaKey: true, repeat: true });
  const pre = (e: Event) => e.preventDefault();
  window.addEventListener("keydown", pre, true);
  fireEvent.keyDown(window, { key: "k", metaKey: true });
  window.removeEventListener("keydown", pre, true);
  expect(onOpenChange).not.toHaveBeenCalled();
});

test("the ⌘K hint is one keycap and the footer has no split hint", () => {
  render(<CommandPalette defaultOpen />);
  expect(screen.getByText("⌘K").tagName).toBe("KBD");
  expect(screen.getByText("↵ open · esc close")).toBeTruthy();
});

test("groups show a header with a count", () => {
  render(<CommandPalette inline items={items} tabs={DEFAULT_TABS} />);
  const files = screen.getByRole("group", { name: /Files/ });
  expect(within(files).getAllByRole("option")).toHaveLength(2);
  expect(files.textContent).toContain("2");
});

test("matched characters are underlined", async () => {
  render(<CommandPalette inline items={items} tabs={DEFAULT_TABS} />);
  await userEvent.type(screen.getByRole("combobox"), "rate");
  const opt = screen.getByRole("option");
  const marked = Array.from(opt.querySelectorAll(".underline")).map((n) => n.textContent).join("");
  expect(marked).toBe("Rate");
});

test("empty result shows the query", async () => {
  render(<CommandPalette inline items={items} tabs={DEFAULT_TABS} />);
  await userEvent.type(screen.getByRole("combobox"), "zzq");
  expect(screen.queryAllByRole("option")).toHaveLength(0);
  expect(screen.getByText("No results for “zzq”")).toBeTruthy();
});

test("query is controllable and reports changes", async () => {
  const onQueryChange = vi.fn();
  render(<CommandPalette inline items={items} query="rate" onQueryChange={onQueryChange} />);
  expect(screen.getAllByRole("option")).toHaveLength(1);
  await userEvent.type(screen.getByRole("combobox"), "x");
  expect(onQueryChange).toHaveBeenCalledWith("ratex", expect.objectContaining({ source: "user" }));
});

test("default items are neutral and the default footer renders", () => {
  render(<CommandPalette inline />);
  expect(screen.getAllByRole("option")).toHaveLength(20);
  expect(screen.getByText("↵ open · esc close")).toBeTruthy();
  expect(screen.queryByText("Reformat Code")).toBeNull();
});

test("className and ref: className on the panel, ref on the input", () => {
  const ref = { current: null as HTMLInputElement | null };
  const { container } = render(<CommandPalette inline className="w-96" ref={ref} />);
  expect(container.querySelector(".w-96")).toBeTruthy();
  expect(ref.current).toBe(screen.getByRole("combobox"));
});

test("click on a row selects it", async () => {
  const onSelect = vi.fn();
  render(<CommandPalette inline items={items.map((i) => (i.id === "3" ? { ...i, onSelect } : i))} />);
  await userEvent.click(screen.getByRole("option", { name: /Reformat Code/ }));
  expect(onSelect).toHaveBeenCalled();
});
