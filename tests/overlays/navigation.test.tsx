import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DEFAULT_ITEMS as TAB_ITEMS } from "../../src/components/overlays/Tabs";
import { DEFAULT_STEPS } from "../../src/components/overlays/Stepper";
import { DEFAULT_SECTIONS } from "../../src/components/overlays/Sidebar";
import { HorizonProvider, Tabs, TabPanel, Accordion, Collapsible, Breadcrumbs, Pagination, Sidebar, Stepper, ActionBar } from "../../src";

const wrap = (ui: React.ReactElement) => render(<HorizonProvider>{ui}</HorizonProvider>);

test("ActionBar close and action", async () => {
  const onClose = vi.fn(); const onSelect = vi.fn();
  wrap(<ActionBar onClose={onClose} actions={[{ id: "ok", label: "Accept", icon: <span />, confirm: true, onSelect }]} />);
  await userEvent.click(screen.getByRole("button", { name: "Close" }));
  await userEvent.click(screen.getByRole("button", { name: "Accept" }));
  expect(onClose).toHaveBeenCalled();
  expect(onSelect).toHaveBeenCalled();
});

test("ActionBar default copy and floating position", () => {
  const { container } = wrap(<ActionBar floating />);
  expect(screen.getByText("InvoiceService.kt")).toBeTruthy();
  expect(screen.getByText(/3 hunks/)).toBeTruthy();
  expect(container.querySelector(".fixed")).toBeTruthy();
});

test("Tabs switch panels", async () => {
  wrap(<Tabs items={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} defaultValue="a"><TabPanel value="a">Panel A</TabPanel><TabPanel value="b">Panel B</TabPanel></Tabs>);
  expect(screen.getByText("Panel A")).toBeTruthy();
  await userEvent.click(screen.getByRole("tab", { name: "B" }));
  expect(screen.getByText("Panel B")).toBeTruthy();
});

test("Tabs link tab and panel with aria-controls, support arrows, counts and controlled value", async () => {
  const onValueChange = vi.fn();
  wrap(<Tabs items={TAB_ITEMS} variant="underline" value="overview" onValueChange={onValueChange}><TabPanel value="overview">Panel A</TabPanel></Tabs>);
  const tab = screen.getByRole("tab", { name: /Overview/ });
  expect(tab.getAttribute("aria-controls")).toBe(screen.getByRole("tabpanel").id);
  expect(screen.getByRole("tab", { name: /Changes/ }).textContent).toContain("12");
  tab.focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(onValueChange).toHaveBeenCalledWith("changes", expect.objectContaining({ source: "user" }));
  expect(screen.getByRole("tab", { name: /Overview/ }).getAttribute("aria-selected")).toBe("true");
});

test("Tabs closable tabs render a close button", () => {
  wrap(<Tabs items={[{ value: "a", label: "A", closable: true }, { value: "b", label: "B", disabled: true }]} defaultValue="a" />);
  expect(document.querySelector('button[aria-label="Close A"][aria-hidden="true"]')).toBeTruthy();
  expect(screen.getByRole("tab", { name: "B" }).hasAttribute("disabled") || screen.getByRole("tab", { name: "B" }).getAttribute("data-disabled") !== null).toBe(true);
});

test("Accordion toggles an item", async () => {
  wrap(<Accordion items={[{ value: "x", title: "Editor", content: "Font size" }]} defaultValue={[]} />);
  const trigger = screen.getByRole("button", { name: /Editor/ });
  await userEvent.click(trigger);
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
});

test("Accordion single mode closes the other item and reports values", async () => {
  const onValueChange = vi.fn();
  wrap(<Accordion type="single" defaultValue={["a"]} onValueChange={onValueChange} items={[{ value: "a", title: "One", content: "c1" }, { value: "b", title: "Two", content: "c2" }]} />);
  await userEvent.click(screen.getByRole("button", { name: /Two/ }));
  expect(onValueChange).toHaveBeenLastCalledWith(["b"], expect.objectContaining({ source: "user" }));
  expect(screen.getByRole("button", { name: /One/ }).getAttribute("aria-expanded")).toBe("false");
});

test("Accordion default shows four settings sections with Workspace open", () => {
  wrap(<Accordion />);
  expect(screen.getAllByRole("button")).toHaveLength(4);
  expect(screen.getByRole("button", { name: /Workspace/ }).getAttribute("aria-expanded")).toBe("true");
});

test("Collapsible opens", async () => {
  wrap(<Collapsible title="Advanced">Hidden stuff</Collapsible>);
  await userEvent.click(screen.getByRole("button", { name: /Advanced/ }));
  expect(screen.getByText("Hidden stuff")).toBeTruthy();
});

test("Collapsible is controllable", async () => {
  const onOpenChange = vi.fn();
  wrap(<Collapsible title="Advanced options" open={false} onOpenChange={onOpenChange}>body</Collapsible>);
  await userEvent.click(screen.getByRole("button", { name: /Advanced options/ }));
  expect(onOpenChange).toHaveBeenCalledWith(true, expect.objectContaining({ source: "user" }));
  expect(screen.getByRole("button", { name: /Advanced options/ }).getAttribute("aria-expanded")).toBe("false");
});

test("Breadcrumbs collapse the middle beyond maxItems", () => {
  wrap(<Breadcrumbs maxItems={3} items={[{ label: "a" }, { label: "b" }, { label: "c" }, { label: "d" }, { label: "e" }]} />);
  expect(screen.getByRole("button", { name: /more/i })).toBeTruthy();
  expect(screen.getByText("e")).toBeTruthy();
});

test("Breadcrumbs overflow menu lists hidden items and the last is the current page", async () => {
  const onClick = vi.fn();
  wrap(<Breadcrumbs maxItems={3} items={[{ label: "a" }, { label: "b", onClick }, { label: "c" }, { label: "d" }, { label: "e" }]} />);
  expect(screen.queryByText("b")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: /more/i }));
  await userEvent.click(await screen.findByRole("menuitem", { name: "b" }));
  expect(onClick).toHaveBeenCalled();
  expect(screen.getByText("e").closest("[aria-current]")?.getAttribute("aria-current")).toBe("page");
});

test("Breadcrumbs default path", () => {
  wrap(<Breadcrumbs />);
  expect(screen.getByRole("navigation", { name: /breadcrumb/i })).toBeTruthy();
  expect(screen.getByText("InvoiceService.kt")).toBeTruthy();
  expect(screen.getByRole("button", { name: /more/i })).toBeTruthy();
});

test("Pagination next", async () => {
  const onPageChange = vi.fn();
  wrap(<Pagination defaultPage={1} pageCount={5} onPageChange={onPageChange} />);
  await userEvent.click(screen.getByRole("button", { name: /next/i }));
  expect(onPageChange).toHaveBeenCalledWith(2, expect.objectContaining({ source: "user" }));
});

test("Pagination marks the current page, shows ellipses and disables prev on the first page", async () => {
  wrap(<Pagination defaultPage={1} pageCount={20} />);
  expect(screen.getByRole("button", { name: "Page 1" }).getAttribute("aria-current")).toBe("page");
  expect(screen.getByRole("button", { name: /previous/i }).hasAttribute("disabled")).toBe(true);
  expect(screen.getAllByText("…").length).toBe(1);
  await userEvent.click(screen.getByRole("button", { name: "Page 20" }));
  expect(screen.getByRole("button", { name: "Page 20" }).getAttribute("aria-current")).toBe("page");
  expect(screen.getAllByText("…").length).toBe(1);
});

test("Pagination default is page 3 of 12", () => {
  wrap(<Pagination />);
  expect(screen.getByRole("button", { name: "Page 3" }).getAttribute("aria-current")).toBe("page");
  expect(screen.getByRole("button", { name: "Page 12" })).toBeTruthy();
});

test("Sidebar selects an item", async () => {
  const onValueChange = vi.fn();
  wrap(<Sidebar onValueChange={onValueChange} />);
  await userEvent.click(screen.getByText("Agents"));
  expect(onValueChange).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ source: "user" }));
});

test("Sidebar marks the active item and moves with arrow keys", async () => {
  wrap(<Sidebar sections={DEFAULT_SECTIONS} defaultValue="runs" />);
  const runs = screen.getByRole("button", { name: /Runs/ });
  expect(runs.getAttribute("aria-current")).toBe("page");
  runs.focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: /Datasets/ }));
});

test("Sidebar collapsed keeps labels accessible and calls onCollapsedChange", async () => {
  const onCollapsedChange = vi.fn();
  const { container } = wrap(<Sidebar collapsed onCollapsedChange={onCollapsedChange} />);
  expect(screen.getByRole("button", { name: /Agents/ })).toBeTruthy();
  expect(container.querySelector("aside")!.className).toContain("w-12");
  await userEvent.click(screen.getByRole("button", { name: /expand sidebar/i }));
  expect(onCollapsedChange).toHaveBeenCalledWith(false, expect.objectContaining({ source: "user" }));
});

test("Sidebar expands items that have children", async () => {
  wrap(<Sidebar sections={[{ id: "s", items: [{ id: "p", label: "Projects", children: [{ id: "c", label: "Child item" }] }] }]} />);
  expect(screen.queryByText("Child item")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: /Projects/ }));
  expect(screen.getByText("Child item")).toBeTruthy();
});

test("Stepper next advances", async () => {
  const onCurrentChange = vi.fn();
  wrap(<Stepper steps={DEFAULT_STEPS} defaultCurrent={0} onCurrentChange={onCurrentChange} />);
  await userEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(onCurrentChange).toHaveBeenCalledWith(1, expect.objectContaining({ source: "user" }));
});

test("Stepper marks current step, bounds Back/Next, and shows children", async () => {
  function Host() {
    const [c, setC] = useState(0);
    return <Stepper steps={DEFAULT_STEPS} current={c} onCurrentChange={setC}>content</Stepper>;
  }
  wrap(<Host />);
  expect(screen.getByRole("button", { name: "Back" }).hasAttribute("disabled")).toBe(true);
  expect(within(screen.getByRole("list")).getAllByRole("listitem")[0].getAttribute("aria-current")).toBe("step");
  for (let i = 0; i < 3; i++) await userEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(within(screen.getByRole("list")).getAllByRole("listitem")[3].getAttribute("aria-current")).toBe("step");
  expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
  expect(screen.getByText("content")).toBeTruthy();
});

test("Tabs pill list is the positioning context of the sliding indicator", () => {
  wrap(<Tabs />);
  expect(screen.getByRole("tablist").className.split(/\s+/)).toContain("relative");
});

test("Delete on a focused closable tab closes it; the close button is a mouse-only duplicate", async () => {
  const onClose = vi.fn();
  wrap(<Tabs onClose={onClose} defaultValue="a" items={[{ value: "a", label: "A", closable: true }, { value: "b", label: "B" }]} />);
  const tab = screen.getByRole("tab", { name: "A" });
  expect(tab.getAttribute("aria-keyshortcuts")).toBe("Delete");
  const close = document.querySelector<HTMLElement>('button[aria-label="Close A"]')!;
  expect(close.getAttribute("aria-hidden")).toBe("true");
  expect(close.getAttribute("tabindex")).toBe("-1");
  tab.focus();
  await userEvent.keyboard("{Delete}");
  expect(onClose).toHaveBeenCalledWith("a");
});

test("Pagination never hides a single page behind an ellipsis", () => {
  wrap(<Pagination defaultPage={4} pageCount={12} />);
  expect(screen.getByRole("button", { name: "Page 2" })).toBeTruthy();
  expect(screen.getAllByText("…").length).toBe(1);
});

test("Pagination moves focus to the current page when Next becomes disabled", async () => {
  wrap(<Pagination defaultPage={4} pageCount={5} />);
  await userEvent.click(screen.getByRole("button", { name: /next/i }));
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Page 5" }));
});

test("Stepper step buttons are named once", () => {
  wrap(<Stepper steps={DEFAULT_STEPS} defaultCurrent={0} />);
  expect(screen.getByRole("button", { name: "Connect repository" })).toBeTruthy();
});
