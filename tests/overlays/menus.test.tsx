import { act, render as rtlRender, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DropdownMenu, ContextMenu, SplitButton, FilteredTable, HorizonProvider } from "../../src";
import type { MenuItem } from "../../src";

/** The default trigger carries a Tooltip, which needs HorizonProvider (R28). */
const render = (ui: React.ReactElement) => rtlRender(ui, { wrapper: HorizonProvider });
const cls = (e: Element | null | undefined) => (e?.getAttribute("class") ?? "").split(/\s+/);

test("DropdownMenu selects an item", async () => {
  const onSelect = vi.fn();
  render(<DropdownMenu items={[{ id: "a", label: "Copy Path", shortcut: "⌥⌘C", onSelect }]} />);
  await userEvent.click(screen.getByRole("button", { name: "More actions" }));
  await userEvent.click(await screen.findByRole("menuitem", { name: /Copy Path/ }));
  expect(onSelect).toHaveBeenCalled();
});

test("checkbox item toggles", async () => {
  const onCheckedChange = vi.fn();
  render(<DropdownMenu defaultOpen items={[{ type: "checkbox", id: "w", label: "Soft-wrap", checked: false, onCheckedChange }]} />);
  await userEvent.click(await screen.findByRole("menuitemcheckbox", { name: "Soft-wrap" }));
  expect(onCheckedChange).toHaveBeenCalledWith(true);
});

test("ContextMenu opens on contextmenu", async () => {
  render(<ContextMenu items={[{ id: "r", label: "Rename" }]}><div>target</div></ContextMenu>);
  fireEvent.contextMenu(screen.getByText("target"));
  expect(await screen.findByRole("menuitem", { name: "Rename" })).toBeTruthy();
});

test("default dropdown uses neutral copy with a submenu, checkbox and danger item", async () => {
  render(<DropdownMenu defaultOpen />);
  expect(await screen.findByRole("menuitem", { name: /Copy path/ })).toBeTruthy();
  expect(screen.getByRole("menuitem", { name: "Copy link" })).toBeTruthy();
  expect(screen.getByRole("menuitem", { name: "Open in new window" })).toBeTruthy();
  expect(screen.getByRole("menuitem", { name: "Edit" }).getAttribute("aria-haspopup")).toBe("menu");
  expect(screen.getByRole("menuitemcheckbox", { name: "Wrap lines" })).toBeTruthy();
  expect(screen.getByRole("menuitem", { name: "Delete" })).toBeTruthy();
});

test("menu is a tray with grooves, a caps label and a mono shortcut", async () => {
  const items: MenuItem[] = [
    { type: "label", id: "l", label: "Actions" },
    { id: "a", label: "Copy path", shortcut: "⌘⇧C" },
    { type: "separator", id: "s" },
    { id: "b", label: "Copy link" },
  ];
  render(<DropdownMenu defaultOpen items={items} />);
  const menu = await screen.findByRole("menu");
  for (const c of ["hz-tray", "rounded-hz-tray", "p-hz-tray-pad", "min-w-[240px]", "hz-overlay-motion"]) expect(cls(menu)).toContain(c);
  expect(cls(screen.getByText("Actions"))).toEqual(expect.arrayContaining(["hz-caps", "text-hz-fg-subtle"]));
  const sep = screen.getByRole("separator");
  expect(cls(sep)).toEqual(expect.arrayContaining(["h-px", "my-[8.5px]", "bg-hz-groove"]));
  expect(cls(screen.getByText("⌘⇧C"))).toEqual(expect.arrayContaining(["font-hz-mono", "ml-auto", "text-hz-fg-subtle"]));
  expect(cls(screen.getByRole("menuitem", { name: /Copy link/ }))).toContain("rounded-hz-key");
});

test("danger item uses the danger text token, not a fill; disabled item is dimmed and not selectable", async () => {
  const onSelect = vi.fn();
  render(<DropdownMenu defaultOpen items={[{ id: "d", label: "Delete", danger: true }, { id: "x", label: "Archive", disabled: true, onSelect }]} />);
  const del = await screen.findByRole("menuitem", { name: "Delete" });
  expect(cls(del)).toContain("text-hz-danger-fg");
  expect(cls(del)).not.toContain("text-hz-fg");
  expect(cls(del).some((c) => /^bg-hz-danger/.test(c))).toBe(false);
  const dis = screen.getByRole("menuitem", { name: "Archive" });
  expect(dis.getAttribute("data-disabled")).not.toBeNull();
  expect(cls(dis)).toContain("data-[disabled]:opacity-45");
  await userEvent.click(dis);
  expect(onSelect).not.toHaveBeenCalled();
});

test("submenu opens with ArrowRight, closes with ArrowLeft, and its items select", async () => {
  const onSelect = vi.fn();
  render(<DropdownMenu defaultOpen items={[{ type: "submenu", id: "e", label: "Edit", items: [{ id: "r", label: "Rename", onSelect }] }]} />);
  const trigger = await screen.findByRole("menuitem", { name: "Edit" });
  act(() => trigger.focus());
  await userEvent.keyboard("{ArrowRight}");
  const rename = await screen.findByRole("menuitem", { name: "Rename" });
  expect(trigger.getAttribute("data-state")).toBe("open");
  await userEvent.keyboard("{ArrowLeft}");
  await waitFor(() => expect(screen.queryByRole("menuitem", { name: "Rename" })).toBeNull());
  await userEvent.keyboard("{ArrowRight}");
  await userEvent.click(await screen.findByRole("menuitem", { name: "Rename" }));
  expect(onSelect).toHaveBeenCalled();
  void rename;
});

test("radio group renders radio items and reports the new value", async () => {
  const onValueChange = vi.fn();
  render(<DropdownMenu defaultOpen items={[{ type: "radio", id: "m", value: "fast", onValueChange, options: [{ value: "fast", label: "Apollo Fast" }, { value: "deep", label: "Apollo Deep" }] }]} />);
  const fast = await screen.findByRole("menuitemradio", { name: "Apollo Fast" });
  expect(fast.getAttribute("aria-checked")).toBe("true");
  await userEvent.click(screen.getByRole("menuitemradio", { name: "Apollo Deep" }));
  expect(onValueChange).toHaveBeenCalledWith("deep");
});

test("arrow keys and typeahead move focus", async () => {
  render(<DropdownMenu defaultOpen items={[{ id: "a", label: "Alpha" }, { id: "b", label: "Beta" }, { id: "c", label: "Gamma" }]} />);
  await screen.findByRole("menu");
  await userEvent.keyboard("{ArrowDown}");
  const first = document.activeElement as HTMLElement;
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).not.toBe(first);
  await userEvent.keyboard("g");
  expect((document.activeElement as HTMLElement).textContent).toContain("Gamma");
});

test("raised highlight glides to the focused row and stays on an open sub-trigger", async () => {
  render(<DropdownMenu defaultOpen items={[{ id: "a", label: "Alpha" }, { type: "submenu", id: "e", label: "Edit", items: [{ id: "r", label: "Rename" }] }]} />);
  const menu = await screen.findByRole("menu");
  const hl = () => menu.querySelector<HTMLElement>("[data-glide-highlight]")!;
  expect(cls(hl())).toEqual(expect.arrayContaining(["bg-hz-key", "shadow-hz-key", "rounded-hz-key"]));
  expect(cls(hl())).not.toContain("bg-hz-key-down");
  expect(cls(screen.getByRole("menuitem", { name: "Alpha" }))).not.toContain("data-[highlighted]:bg-hz-key");
  const trigger = screen.getByRole("menuitem", { name: "Edit" });
  act(() => trigger.focus());
  expect(hl().style.opacity).toBe("1");
  await userEvent.keyboard("{ArrowRight}");
  await screen.findByRole("menuitem", { name: "Rename" });
  expect(hl().style.opacity).toBe("1");
  fireEvent.pointerLeave(menu);
  expect(hl().style.opacity).toBe("1");
});

test("controlled open, onOpenChange, className and ref reach the content", async () => {
  const onOpenChange = vi.fn();
  const ref = { current: null as HTMLDivElement | null };
  render(<DropdownMenu open onOpenChange={onOpenChange} className="extra" ref={ref} />);
  const menu = await screen.findByRole("menu");
  expect(ref.current).toBe(menu);
  expect(cls(menu)).toContain("extra");
  await userEvent.keyboard("{Escape}");
  expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ source: "user" }));
});

test("ContextMenu renders submenu, checkbox, radio and danger items and forwards className and ref", async () => {
  const ref = { current: null as HTMLDivElement | null };
  render(
    <ContextMenu ref={ref} className="ctx" items={[
      { id: "a", label: "Copy link" },
      { type: "checkbox", id: "w", label: "Wrap lines", checked: true },
      { type: "radio", id: "r", value: "a", options: [{ value: "a", label: "One" }, { value: "b", label: "Two" }] },
      { type: "submenu", id: "s", label: "Edit", items: [{ id: "x", label: "Rename" }] },
      { id: "d", label: "Delete", danger: true },
    ]}><div>target</div></ContextMenu>,
  );
  fireEvent.contextMenu(screen.getByText("target"));
  const menu = await screen.findByRole("menu");
  expect(ref.current).toBe(menu);
  expect(cls(menu)).toEqual(expect.arrayContaining(["ctx", "hz-tray"]));
  expect(screen.getByRole("menuitemcheckbox", { name: "Wrap lines" }).getAttribute("aria-checked")).toBe("true");
  expect(screen.getByRole("menuitemradio", { name: "One" })).toBeTruthy();
  expect(screen.getByRole("menuitem", { name: "Edit" }).getAttribute("aria-haspopup")).toBe("menu");
  expect(cls(screen.getByRole("menuitem", { name: "Delete" }))).toContain("text-hz-danger-fg");
});

test("ContextMenu default children is a labelled target area", () => {
  render(<ContextMenu />);
  expect(screen.getByText("Right-click here")).toBeTruthy();
});

test("SplitButton and FilteredTable menus are DropdownMenu trays that glide", async () => {
  const a = render(<SplitButton />);
  await userEvent.click(screen.getByRole("button", { name: "More options" }));
  const m1 = await screen.findByRole("menu");
  expect(cls(m1)).toContain("hz-tray");
  expect(m1.querySelector("[data-glide-highlight]")).toBeTruthy();
  expect(cls(screen.getByRole("menuitem", { name: /Debug/ }))).toContain("rounded-hz-key");
  a.unmount();
  render(<FilteredTable />);
  await userEvent.click(screen.getByRole("button", { name: /Filter$/ }));
  const m2 = await screen.findByRole("menu");
  expect(m2.querySelector("[data-glide-highlight]")).toBeTruthy();
});

test("a submenu with defaultOpen opens after the menu mounts and keeps the highlight on its trigger", async () => {
  render(<DropdownMenu defaultOpen items={[{ type: "submenu", id: "e", label: "Edit", defaultOpen: true, items: [{ id: "r", label: "Rename" }] }]} />);
  expect(await screen.findByRole("menuitem", { name: "Rename" })).toBeTruthy();
  expect(screen.getByRole("menuitem", { name: "Edit" }).getAttribute("data-state")).toBe("open");
  expect(screen.getAllByRole("menu")[0].querySelector<HTMLElement>("[data-glide-highlight]")!.style.opacity).toBe("1");
});

test("pointer over a non-row area keeps the highlight on the open sub-trigger", async () => {
  render(<DropdownMenu defaultOpen items={[{ type: "label", id: "l", label: "Actions" }, { type: "submenu", id: "e", label: "Edit", items: [{ id: "r", label: "Rename" }] }]} />);
  const menu = await screen.findByRole("menu");
  const hl = () => menu.querySelector<HTMLElement>("[data-glide-highlight]")!;
  const trigger = screen.getByRole("menuitem", { name: "Edit" });
  act(() => trigger.focus());
  await userEvent.keyboard("{ArrowRight}");
  await screen.findByRole("menuitem", { name: "Rename" });
  fireEvent.pointerMove(menu);
  expect(hl().style.opacity).toBe("1");
  fireEvent.pointerMove(screen.getByText("Actions"));
  expect(hl().style.opacity).toBe("1");
});

test("default trigger shows a More actions tooltip that is absent while the menu is open", async () => {
  render(<DropdownMenu />);
  const btn = screen.getByRole("button", { name: "More actions" });
  await userEvent.hover(btn);
  expect(await screen.findByRole("tooltip")).toBeTruthy();
  await userEvent.click(btn);
  await screen.findByRole("menu");
  await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
  expect(screen.queryByText("More actions", { selector: "[data-state]" })).toBeNull();
});

test("danger row colours its icon with the danger token", async () => {
  render(<DropdownMenu defaultOpen items={[{ id: "d", label: "Delete", danger: true, icon: <svg data-testid="ic" /> }, { id: "n", label: "Other", icon: <svg data-testid="ic2" /> }]} />);
  await screen.findByRole("menu");
  expect(cls(screen.getByTestId("ic").parentElement)).not.toContain("text-hz-fg-muted");
  expect(cls(screen.getByTestId("ic2").parentElement)).toContain("text-hz-fg-muted");
});

test("with a submenu open, a pointer move over a sibling row keeps the highlight on the sub-trigger; the highlight then follows focus", async () => {
  render(<DropdownMenu defaultOpen items={[{ type: "submenu", id: "e", label: "Edit", items: [{ id: "r", label: "Rename" }] }, { id: "w", label: "Wrap lines" }]} />);
  const menu = await screen.findByRole("menu");
  const trigger = screen.getByRole("menuitem", { name: "Edit" });
  const sibling = screen.getByRole("menuitem", { name: "Wrap lines" });
  const rect = (top: number) => () => ({ top, left: 0, width: 200, height: 36, right: 200, bottom: top + 36, x: 0, y: top, toJSON: () => ({}) }) as DOMRect;
  trigger.getBoundingClientRect = rect(100);
  sibling.getBoundingClientRect = rect(40);
  const hl = () => menu.querySelector<HTMLElement>("[data-glide-highlight]")!;
  act(() => trigger.focus());
  await userEvent.keyboard("{ArrowRight}");
  await screen.findByRole("menuitem", { name: "Rename" });
  expect(hl().style.transform).toBe("translateY(100px)");
  fireEvent.pointerMove(sibling);
  expect(hl().style.transform).toBe("translateY(100px)");
  act(() => sibling.focus());
  await waitFor(() => expect(hl().style.transform).toBe("translateY(40px)"));
});

test("the tooltip does not pop up when focus returns to the trigger after a mouse selection", async () => {
  render(<DropdownMenu />);
  await userEvent.click(screen.getByRole("button", { name: "More actions" }));
  await userEvent.click(await screen.findByRole("menuitem", { name: "Copy link" }));
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  await new Promise((r) => setTimeout(r, 150));
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "More actions" }));
  expect(screen.queryByRole("tooltip")).toBeNull();
});

test("a tooltip opened before the menu does not come back when the menu closes (stale state reset on open)", async () => {
  render(<DropdownMenu items={[{ id: "a", label: "Copy path" }]} />);
  const btn = screen.getByRole("button", { name: "More actions" });
  act(() => btn.focus());
  expect(await screen.findByRole("tooltip")).toBeTruthy();
  await userEvent.keyboard("{Enter}");
  await screen.findByRole("menu");
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  await new Promise((r) => setTimeout(r, 150));
  expect(screen.queryByRole("tooltip")).toBeNull();
});
