import { render, screen, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppFrame, CodeEditor, DockPanel, HorizonProvider, SettingsLayout } from "../../src";
import { DEFAULT_TREE } from "../../src/components/shell/SettingsLayout";

const wrap = (ui: React.ReactElement) => render(<HorizonProvider>{ui}</HorizonProvider>);

test("AppFrame composes titlebar, tree, editor and status bar by default", () => {
  wrap(<AppFrame />);
  expect(screen.getAllByText("kotlin-service").length).toBeGreaterThan(0);
  expect(screen.getByRole("tree")).toBeTruthy();
  expect(screen.getByRole("textbox", { name: /editor/i })).toBeTruthy();
  expect(screen.getByText("UTF-8")).toBeTruthy();
  expect(screen.getByRole("navigation", { name: "Right tool windows" })).toBeTruthy();
  for (const name of ["Apollo", "Database", "Build"]) expect(within(screen.getByRole("navigation", { name: "Right tool windows" })).getByRole("button", { name })).toBeTruthy();
});

test("AppFrame renders docked right and bottom panels when given", () => {
  wrap(<AppFrame right={<div>AI panel</div>} bottom={<div>Terminal panel</div>} />);
  expect(screen.getByText("AI panel")).toBeTruthy();
  expect(screen.getByText("Terminal panel")).toBeTruthy();
});

test("AppFrame docked areas are floating panels on the canvas", () => {
  const { container } = wrap(<AppFrame right={<div>AI panel</div>}><CodeEditor className="min-h-0 flex-1" /></AppFrame>);
  const frame = container.querySelector("[data-appframe]") as HTMLElement;
  expect(frame.className).toContain("rounded-hz-window");
  expect(frame.className).toContain("bg-hz-canvas");
  const editor = screen.getByRole("textbox", { name: /editor/i }).closest("[data-panel='editor']") as HTMLElement;
  expect(editor.className).toContain("rounded-hz-card");
  expect(editor.className).toContain("bg-hz-surface");
  expect(editor.className).toContain("shadow-hz-1");
  const right = screen.getByText("AI panel").closest("[data-panel='right']") as HTMLElement;
  expect(right.className).toContain("bg-hz-panel");
  expect(right.className).toContain("shadow-hz-1");
});

test("AppFrame left is omitted with null and resizes from the keyboard", () => {
  const onLeft = vi.fn();
  const { unmount } = wrap(<AppFrame left={null} />);
  expect(screen.queryByRole("tree")).toBeNull();
  unmount();
  wrap(<AppFrame leftWidth={280} onLeftWidthChange={onLeft} left={<DockPanel />} right={<div>AI panel</div>} rightWidth={380} />);
  const [leftSep, rightSep] = screen.getAllByRole("separator");
  expect(leftSep.getAttribute("aria-valuenow")).toBe("280");
  fireEvent.keyDown(leftSep, { key: "ArrowRight" });
  expect(onLeft).toHaveBeenLastCalledWith(296, expect.objectContaining({ source: "user" }));
  // The right panel is anchored to the right edge, so moving its divider left makes it wider.
  expect(rightSep.getAttribute("aria-valuenow")).toBe("380");
});

test("SettingsLayout filters the tree by search", async () => {
  wrap(<SettingsLayout />);
  await userEvent.type(screen.getByRole("searchbox"), "git");
  expect(screen.getByRole("treeitem", { name: /Git$/ })).toBeTruthy();
  expect(screen.queryByRole("treeitem", { name: /Shortcuts/ })).toBeNull();
  expect(screen.getByRole("treeitem", { name: /Source control/ })).toBeTruthy();
});

test("SettingsLayout shows the selected page as a breadcrumb title and reports selection", async () => {
  const onSelectedChange = vi.fn();
  wrap(<SettingsLayout onSelectedChange={onSelectedChange} />);
  expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Apollo › Models");
  await userEvent.click(screen.getByRole("treeitem", { name: /Font/ }));
  expect(onSelectedChange).toHaveBeenLastCalledWith("editor-font", expect.objectContaining({ source: "user" }));
  expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Editor › Font");
});

test("SettingsLayout controlled selected and search", () => {
  wrap(<SettingsLayout tree={DEFAULT_TREE} selected="source-remotes" search="rem" />);
  expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Source control › Remotes");
  expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("rem");
});

test("SettingsLayout modified shows the badge and enables Apply", () => {
  const { unmount } = wrap(<SettingsLayout />);
  expect(screen.queryByText("Modified")).toBeNull();
  expect((screen.getByRole("button", { name: "Apply" }) as HTMLButtonElement).disabled).toBe(true);
  unmount();
  wrap(<SettingsLayout modified />);
  expect(screen.getByText("Modified")).toBeTruthy();
  expect((screen.getByRole("button", { name: "Apply" }) as HTMLButtonElement).disabled).toBe(false);
  for (const name of ["Cancel", "OK"]) expect(screen.getByRole("button", { name })).toBeTruthy();
});

test("SettingsLayout default page has the Apollo model form", () => {
  wrap(<SettingsLayout />);
  expect(screen.getByRole("slider")).toBeTruthy();
  expect(screen.getAllByRole("switch").length).toBeGreaterThan(1);
  expect(screen.getByText("Temperature")).toBeTruthy();
});

test("DockPanel inside an AppFrame slot drops its own chrome and fills the slot", () => {
  const { container } = wrap(<AppFrame />);
  const slot = container.querySelector("[data-panel='left']") as HTMLElement;
  expect(slot.className).toContain("shadow-hz-1");
  const dock = slot.firstElementChild as HTMLElement;
  expect(dock.className).not.toContain("shadow-hz-1");
  expect(dock.className).not.toContain("rounded-hz-card");
  expect(dock.className).not.toContain("bg-hz-panel");
  for (const c of ["flex-1", "min-h-0", "h-full"]) expect(dock.className).toContain(c);
});

test("DockPanel outside a frame keeps its own panel chrome", () => {
  const { container } = wrap(<DockPanel />);
  expect((container.querySelector("section") as HTMLElement).className).toContain("shadow-hz-1");
});

test("AppFrame right (anchored) and bottom dividers resize from the keyboard", () => {
  const onRight = vi.fn();
  const onBottom = vi.fn();
  wrap(<AppFrame left={null} right={<div>R</div>} bottom={<div>B</div>} rightWidth={380} onRightWidthChange={onRight} bottomHeight={220} onBottomHeightChange={onBottom} />);
  const seps = screen.getAllByRole("separator");
  expect(seps).toHaveLength(2);
  // DOM order: the bottom divider sits inside the centre column, before the right divider.
  const [bottomSep, rightSep] = seps;
  fireEvent.keyDown(rightSep, { key: "ArrowLeft" });
  expect(onRight).toHaveBeenLastCalledWith(396, expect.objectContaining({ source: "user" }));
  fireEvent.keyDown(rightSep, { key: "ArrowRight" });
  expect(onRight).toHaveBeenLastCalledWith(364, expect.objectContaining({ source: "user" }));
  expect(bottomSep.getAttribute("aria-orientation")).toBe("horizontal");
  fireEvent.keyDown(bottomSep, { key: "ArrowUp" });
  expect(onBottom).toHaveBeenLastCalledWith(236, expect.objectContaining({ source: "user" }));
  fireEvent.keyDown(bottomSep, { key: "ArrowDown" });
  expect(onBottom).toHaveBeenLastCalledWith(204, expect.objectContaining({ source: "user" }));
});

test("AppFrame without panels has no dividers", () => {
  wrap(<AppFrame left={null} />);
  expect(screen.queryAllByRole("separator")).toHaveLength(0);
});

test("SettingsLayout ArrowDown in search moves focus into the tree", async () => {
  wrap(<SettingsLayout />);
  await userEvent.click(screen.getByRole("searchbox"));
  await userEvent.keyboard("{ArrowDown}");
  expect(screen.getAllByRole("treeitem")[0]).toBe(document.activeElement);
});

test("SettingsLayout expands groups that appear when the tree prop changes", () => {
  const a = [{ id: "g1", label: "Group one", children: [{ id: "g1a", label: "Alpha" }] }];
  const b = [...a, { id: "g2", label: "Group two", children: [{ id: "g2a", label: "Beta" }] }];
  const { rerender } = wrap(<SettingsLayout tree={a} />);
  expect(screen.getByRole("treeitem", { name: "Alpha" })).toBeTruthy();
  rerender(<HorizonProvider><SettingsLayout tree={b} /></HorizonProvider>);
  expect(screen.getByRole("treeitem", { name: "Beta" })).toBeTruthy();
});
