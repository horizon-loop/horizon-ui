import { render, screen, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  AppFrame, Breadcrumbs, CodeEditor, DockBar, DockPanel, EditorTabs, HorizonProvider, PathBar, ProblemsList, RunControl,
  StatusBar, StatusBarItem, Terminal, TitleBar,
} from "../../src";
import { CHIP } from "../../src/components/shell/chip";

const wrap = (ui: React.ReactElement) => render(<HorizonProvider>{ui}</HorizonProvider>);
const leftBar = () => screen.getByRole("navigation", { name: "Left tool windows" });
const rightBar = () => screen.getByRole("navigation", { name: "Right tool windows" });
const btn = (bar: HTMLElement, name: string) => within(bar).getByRole("button", { name });
const EDITOR = <CodeEditor className="min-h-0 flex-1" />;
const region = (el: Element | null) => el?.closest("[data-region]")?.getAttribute("data-region");

/* ---- 1. dock wiring ---- */

test("AppFrame: the Files stripe item toggles the left slot", async () => {
  const { container } = wrap(<AppFrame />);
  expect(container.querySelector("[data-panel=left]")).toBeTruthy();
  expect(btn(leftBar(), "Files").getAttribute("aria-pressed")).toBe("true");
  await userEvent.click(btn(leftBar(), "Files"));
  expect(container.querySelector("[data-panel=left]")).toBeNull();
  expect(btn(leftBar(), "Files").getAttribute("aria-pressed")).toBe("false");
  await userEvent.click(btn(leftBar(), "Files"));
  expect(container.querySelector("[data-panel=left]")).toBeTruthy();
  expect(btn(leftBar(), "Files").getAttribute("aria-pressed")).toBe("true");
});

test("AppFrame: DockPanel's Hide inside a slot collapses that slot", async () => {
  const { container } = wrap(<AppFrame />);
  await userEvent.click(within(container.querySelector("[data-panel=left]") as HTMLElement).getByRole("button", { name: "Hide" }));
  expect(container.querySelector("[data-panel=left]")).toBeNull();
  expect(btn(leftBar(), "Files").getAttribute("aria-pressed")).toBe("false");
});

test("AppFrame: bottom panel and the Terminal stripe item stay in sync", async () => {
  const { container } = wrap(<AppFrame bottom={<DockPanel title="Console"><button>b</button></DockPanel>} />);
  expect(btn(leftBar(), "Console").getAttribute("aria-pressed")).toBe("true");
  await userEvent.click(btn(leftBar(), "Console"));
  expect(container.querySelector("[data-panel=bottom]")).toBeNull();
  expect(btn(leftBar(), "Console").getAttribute("aria-pressed")).toBe("false");
  await userEvent.click(btn(leftBar(), "Console"));
  const slot = container.querySelector("[data-panel=bottom]") as HTMLElement;
  expect(slot).toBeTruthy();
  await userEvent.click(within(slot).getByRole("button", { name: "Hide" }));
  expect(container.querySelector("[data-panel=bottom]")).toBeNull();
  expect(btn(leftBar(), "Console").getAttribute("aria-pressed")).toBe("false");
});

test("AppFrame: the Apollo stripe item drives the right slot; Problems shares the bottom slot", async () => {
  const { container } = wrap(<AppFrame right={<div>chat</div>} bottom={<div>out</div>} />);
  expect(btn(rightBar(), "Apollo").getAttribute("aria-pressed")).toBe("true");
  await userEvent.click(btn(rightBar(), "Apollo"));
  expect(container.querySelector("[data-panel=right]")).toBeNull();
  // Problems switches which bottom tool is highlighted without closing the slot.
  await userEvent.click(btn(leftBar(), "Issues"));
  expect(container.querySelector("[data-panel=bottom]")).toBeTruthy();
  expect(btn(leftBar(), "Issues").getAttribute("aria-pressed")).toBe("true");
  expect(btn(leftBar(), "Console").getAttribute("aria-pressed")).toBe("false");
  await userEvent.click(btn(leftBar(), "Issues"));
  expect(container.querySelector("[data-panel=bottom]")).toBeNull();
});

test("AppFrame: open state is controllable per side", async () => {
  const onLeft = vi.fn();
  const { container, rerender } = wrap(<AppFrame leftOpen={false} onLeftOpenChange={onLeft} />);
  expect(container.querySelector("[data-panel=left]")).toBeNull();
  await userEvent.click(btn(leftBar(), "Files"));
  expect(onLeft).toHaveBeenLastCalledWith(true, expect.objectContaining({ source: "user" }));
  expect(container.querySelector("[data-panel=left]")).toBeNull();
  rerender(<HorizonProvider><AppFrame leftOpen onLeftOpenChange={onLeft} /></HorizonProvider>);
  expect(container.querySelector("[data-panel=left]")).toBeTruthy();
  const { container: c2 } = wrap(<AppFrame defaultLeftOpen={false} right={<div>r</div>} defaultRightOpen={false} defaultBottomOpen={false} bottom={<div>b</div>} />);
  expect(c2.querySelector("[data-panel=left]")).toBeNull();
  expect(c2.querySelector("[data-panel=right]")).toBeNull();
  expect(c2.querySelector("[data-panel=bottom]")).toBeNull();
});

test("AppFrame: consumer stripes keep full control", () => {
  wrap(<AppFrame leftStripe={<div>my stripe</div>} rightStripe={<div>other stripe</div>} />);
  expect(screen.queryByRole("navigation", { name: "Left tool windows" })).toBeNull();
  expect(screen.getByText("my stripe")).toBeTruthy();
});

test("DockBar pressed/onPress control several items at once", async () => {
  const onPress = vi.fn();
  wrap(<DockBar top={[{ id: "a", label: "A", icon: <span /> }, { id: "b", label: "B", icon: <span /> }]} pressed={["a", "b"]} onPress={onPress} />);
  expect(screen.getByRole("button", { name: "A" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("button", { name: "B" }).getAttribute("aria-pressed")).toBe("true");
  await userEvent.click(screen.getByRole("button", { name: "A" }));
  expect(onPress).toHaveBeenCalledWith("a", false);
});

/* ---- 2. regions and F6 ---- */

test("AppFrame regions have names", () => {
  const { container } = wrap(<AppFrame left={<DockPanel />} right={<DockPanel title="Apollo"><button>x</button></DockPanel>}>{EDITOR}</AppFrame>);
  expect(screen.getByRole("region", { name: "Editor" })).toBeTruthy();
  expect(screen.getByRole("region", { name: "Files" })).toBeTruthy();
  expect(screen.getByRole("region", { name: "Apollo" })).toBeTruthy();
  const h2 = container.querySelector("section h2") as HTMLElement;
  expect(h2.id).toBeTruthy();
  expect((h2.closest("section") as HTMLElement).getAttribute("aria-labelledby")).toBe(h2.id);
});

test("AppFrame separators have names", () => {
  wrap(<AppFrame left={<DockPanel />} right={<button>r</button>} bottom={<button>b</button>} />);
  const names = screen.getAllByRole("separator").map((s) => s.getAttribute("aria-label"));
  expect(names).toEqual(["Resize bottom panel", "Resize left panel", "Resize right panel"].sort((a, b) => names.indexOf(a) - names.indexOf(b)));
  expect([...names].sort()).toEqual(["Resize bottom panel", "Resize left panel", "Resize right panel"]);
});

test("F6 and Shift+F6 cycle focus across regions, skipping absent ones", () => {
  wrap(<AppFrame left={null} right={<button>r</button>} bottom={<button>b</button>} statusBar={<footer><button>s</button></footer>}>{EDITOR}</AppFrame>);
  const order = ["titlebar", "left-stripe", "editor", "bottom", "right", "right-stripe", "status"];
  (document.querySelector("[data-region=titlebar] button") as HTMLElement).focus();
  for (const expected of order.slice(1)) {
    fireEvent.keyDown(document.activeElement!, { key: "F6" });
    expect(region(document.activeElement)).toBe(expected);
  }
  fireEvent.keyDown(document.activeElement!, { key: "F6" });
  expect(region(document.activeElement)).toBe("titlebar");
  fireEvent.keyDown(document.activeElement!, { key: "F6", shiftKey: true });
  expect(region(document.activeElement)).toBe("status");
  fireEvent.keyDown(document.activeElement!, { key: "F6", shiftKey: true });
  expect(region(document.activeElement)).toBe("right-stripe");
});

test("F6 lands on the roving tab stop of a stripe and includes the left panel", () => {
  wrap(<AppFrame />);
  (document.querySelector("[data-region=titlebar] button") as HTMLElement).focus();
  fireEvent.keyDown(document.activeElement!, { key: "F6" });
  expect(region(document.activeElement)).toBe("left-stripe");
  expect((document.activeElement as HTMLElement).tabIndex).toBe(0);
  fireEvent.keyDown(document.activeElement!, { key: "F6" });
  expect(region(document.activeElement)).toBe("left");
});

/* ---- 3. ProblemsList tree ---- */

const items = (level: number) => screen.getAllByRole("treeitem").filter((e) => e.getAttribute("aria-level") === String(level));

test("ProblemsList is a tree: file items at level 1, problems at level 2, one tab stop", () => {
  wrap(<ProblemsList />);
  expect(screen.getByRole("tree")).toBeTruthy();
  expect(items(1)).toHaveLength(3);
  expect(items(2)).toHaveLength(7);
  for (const f of items(1)) expect(f.getAttribute("aria-expanded")).toBe("true");
  expect(screen.getAllByRole("treeitem").filter((e) => e.tabIndex === 0)).toHaveLength(1);
  // The quick-fix buttons never take a tab stop.
  for (const b of screen.getAllByRole("button", { name: /Quick fix/ })) expect(b.tabIndex).toBe(-1);
  expect(screen.getAllByRole("button").filter((b) => b.tabIndex === 0)).toHaveLength(0);
});

test("ProblemsList arrows move, Home/End clamp, one tab stop follows", async () => {
  wrap(<ProblemsList />);
  items(1)[0].focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(items(2)[0]);
  await userEvent.keyboard("{End}");
  const all = screen.getAllByRole("treeitem");
  expect(document.activeElement).toBe(all[all.length - 1]);
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(all[all.length - 1]);
  expect(all.filter((e) => e.tabIndex === 0)).toEqual([all[all.length - 1]]);
  await userEvent.keyboard("{Home}");
  expect(document.activeElement).toBe(all[0]);
});

test("ProblemsList Left collapses or moves to the parent; Right expands or moves to the first child", async () => {
  wrap(<ProblemsList />);
  const file = items(1)[0];
  const first = items(2)[0];
  first.focus();
  await userEvent.keyboard("{ArrowLeft}");
  expect(document.activeElement).toBe(file);
  await userEvent.keyboard("{ArrowLeft}");
  expect(file.getAttribute("aria-expanded")).toBe("false");
  expect(items(2)).toHaveLength(3);
  await userEvent.keyboard("{ArrowRight}");
  expect(file.getAttribute("aria-expanded")).toBe("true");
  expect(items(2)).toHaveLength(7);
  await userEvent.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(items(2)[0]);
});

test("ProblemsList Enter opens a problem; clicking a row opens it too", async () => {
  const onOpen = vi.fn();
  wrap(<ProblemsList onOpen={onOpen} />);
  items(2)[1].focus();
  await userEvent.keyboard("{Enter}");
  expect(onOpen).toHaveBeenLastCalledWith(expect.objectContaining({ id: "p2" }));
  await userEvent.click(items(2)[3]);
  expect(onOpen).toHaveBeenLastCalledWith(expect.objectContaining({ id: "p4" }));
});

test("ProblemsList quick fix is reached with ArrowRight and left with Escape or ArrowLeft", async () => {
  const onQuickFix = vi.fn();
  const onOpen = vi.fn();
  wrap(<ProblemsList onQuickFix={onQuickFix} onOpen={onOpen} />);
  const p1 = items(2)[0];
  p1.focus();
  await userEvent.keyboard("{ArrowRight}");
  const fix = screen.getByRole("button", { name: "Quick fix: Import RateTable.lookup" });
  expect(document.activeElement).toBe(fix);
  await userEvent.keyboard("{Escape}");
  expect(document.activeElement).toBe(p1);
  await userEvent.keyboard("{ArrowRight}{ArrowLeft}");
  expect(document.activeElement).toBe(p1);
  await userEvent.keyboard("{ArrowRight}{Enter}");
  expect(onQuickFix).toHaveBeenCalledWith(expect.objectContaining({ id: "p1" }));
  expect(onOpen).not.toHaveBeenCalled();
  // A problem without a quick fix: ArrowRight stays put.
  items(2)[1].focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(items(2)[1]);
});

test("ProblemsList quick fix shows a Tooltip, never a native title; hover uses the glide highlight", async () => {
  const { container } = wrap(<ProblemsList />);
  const fix = screen.getByRole("button", { name: /Quick fix: Import/ });
  expect(fix.hasAttribute("title")).toBe(false);
  items(2)[0].focus();
  await userEvent.keyboard("{ArrowRight}");
  expect((await screen.findAllByText("Quick fix: Import RateTable.lookup")).length).toBeGreaterThan(0);
  expect(container.querySelector("[data-glide-highlight]")).toBeTruthy();
  for (const row of screen.getAllByRole("treeitem")) expect(row.className).not.toMatch(/hover:bg/);
});

test("ProblemsList flat mode is a tree of level-1 problems", () => {
  wrap(<ProblemsList groupByFile={false} />);
  expect(screen.getAllByRole("treeitem")).toHaveLength(7);
  for (const i of screen.getAllByRole("treeitem")) expect(i.getAttribute("aria-level")).toBe("1");
});

/* ---- 4. status to AT ---- */

test("RunControl chip name carries the status", () => {
  const { unmount } = wrap(<RunControl />);
  expect(screen.getByRole("button", { name: "InvoiceServiceTest, configuration" })).toBeTruthy();
  unmount();
  wrap(<RunControl status="debugging" />);
  expect(screen.getByRole("button", { name: "InvoiceServiceTest, debugging" })).toBeTruthy();
});

test("RunControl announces status changes in a polite status, not on mount", () => {
  const { rerender } = wrap(<RunControl status="running" />);
  const live = screen.getAllByRole("status")[0];
  expect(live.textContent).toBe("");
  rerender(<HorizonProvider><RunControl status="idle" /></HorizonProvider>);
  expect(live.textContent).toMatch(/idle|stopped/i);
  rerender(<HorizonProvider><RunControl status="building" /></HorizonProvider>);
  expect(live.textContent).toMatch(/building/i);
});

test("RunControl build bar is named Building <config>", () => {
  wrap(<RunControl status="building" configuration="App" />);
  expect(screen.getByRole("progressbar", { name: "Building App" })).toBeTruthy();
});

test("TitleBar Apollo key says working when aiActive and fires onAskApollo", async () => {
  const onAskApollo = vi.fn();
  const { unmount } = wrap(<TitleBar />);
  expect(screen.getByRole("button", { name: "Ask Apollo" })).toBeTruthy();
  unmount();
  wrap(<TitleBar aiActive onAskApollo={onAskApollo} />);
  await userEvent.click(screen.getByRole("button", { name: "Ask Apollo, working" }));
  expect(onAskApollo).toHaveBeenCalled();
});

test("TitleBar Settings key fires onSettings", async () => {
  const onSettings = vi.fn();
  wrap(<TitleBar onSettings={onSettings} />);
  await userEvent.click(screen.getByRole("button", { name: "Settings" }));
  expect(onSettings).toHaveBeenCalled();
});

test("StatusBar progress label is in a polite status that exists before the label does", () => {
  const { rerender } = wrap(<StatusBar />);
  const live = screen.getAllByRole("status").find((e) => e.getAttribute("aria-live") === "polite" || e.getAttribute("role") === "status")!;
  expect(live).toBeTruthy();
  rerender(<HorizonProvider><StatusBar progress={{ label: "Running tests" }} /></HorizonProvider>);
  expect(within(live).getByText("Running tests")).toBeTruthy();
  expect(screen.getAllByRole("status")).toContain(live);
});

/* ---- 5. API ---- */

test("Terminal session tabs: Tabs underline sm, keyed by index, controllable", async () => {
  const onActiveTabChange = vi.fn();
  const { rerender } = render(<HorizonProvider><Terminal tabs={["sh", "sh"]} onActiveTabChange={onActiveTabChange} /></HorizonProvider>);
  const tabs = screen.getAllByRole("tab");
  expect(tabs).toHaveLength(2);
  expect(screen.getByRole("tablist", { name: "Terminal sessions" })).toBeTruthy();
  expect(tabs[0].className).toContain("h-8");
  expect(tabs[0].getAttribute("aria-selected")).toBe("true");
  await userEvent.click(tabs[1]);
  expect(onActiveTabChange).toHaveBeenCalledWith(1, expect.objectContaining({ source: "user" }));
  expect(tabs[1].getAttribute("aria-selected")).toBe("true");
  rerender(<HorizonProvider><Terminal tabs={["sh", "sh"]} activeTab={0} onActiveTabChange={onActiveTabChange} /></HorizonProvider>);
  expect(screen.getAllByRole("tab")[0].getAttribute("aria-selected")).toBe("true");
});

test("Terminal defaultActiveTab picks the starting session", () => {
  render(<HorizonProvider><Terminal tabs={["a", "b", "c"]} defaultActiveTab={2} /></HorizonProvider>);
  expect(screen.getAllByRole("tab")[2].getAttribute("aria-selected")).toBe("true");
});

/* ---- minors ---- */

test("Breadcrumbs size sm uses the small item text and md the base text", () => {
  const items = [{ label: "a", href: "#" }, { label: "b" }];
  const sm = render(<HorizonProvider><Breadcrumbs size="sm" items={items} /></HorizonProvider>);
  const smLink = sm.container.querySelector("a") as HTMLElement;
  expect(smLink.className).toContain("text-hz-sm");
  expect(smLink.className).not.toContain("text-hz-base");
  sm.unmount();
  const md = render(<HorizonProvider><Breadcrumbs items={items} /></HorizonProvider>);
  const mdLink = md.container.querySelector("a") as HTMLElement;
  expect(mdLink.className).toContain("text-hz-base");
  expect(mdLink.className).not.toContain("text-hz-sm");
});

test("Breadcrumbs sm shows the last crumb in the same style as the rest", () => {
  render(<HorizonProvider><Breadcrumbs size="sm" items={[{ label: "a", href: "#" }, { label: "b" }]} /></HorizonProvider>);
  const last = document.querySelector("[aria-current=page]") as HTMLElement;
  expect(last.className).not.toContain("font-medium");
  expect(last.className).toContain("text-hz-fg-muted");
});

test("StatusBar metrics: 30px bar, 22px pill items, small uniform path without descendant selectors", () => {
  wrap(<StatusBar />);
  const bar = screen.getByRole("contentinfo");
  expect(bar.className).toContain("h-[30px]");
  const item = screen.getByText("UTF-8");
  expect(item.className).toContain("h-[22px]");
  expect(item.className).toContain("rounded-full");
  const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
  expect(nav.className).not.toMatch(/\[&_/);
  expect((nav.querySelector("[aria-current=page]") as HTMLElement).className).toContain("text-hz-sm");
  expect((nav.querySelector("[aria-current=page]") as HTMLElement).className).not.toContain("font-medium");
});

test("StatusBarItem pill metrics", () => {
  wrap(<StatusBarItem>LF</StatusBarItem>);
  expect(screen.getByText("LF").className).toMatch(/h-\[22px\].*rounded-full|rounded-full.*h-\[22px\]/);
});

test("PathBar text is the small size", () => {
  wrap(<PathBar />);
  expect(screen.getByRole("navigation", { name: "Code path" }).className).toContain("text-hz-sm");
});

test("default right stripe lists Build without an AppFrame patch", () => {
  wrap(<DockBar side="right" />);
  expect(screen.getByRole("button", { name: "Build" })).toBeTruthy();
});

test("TitleBar and RunControl chips share one chip class", () => {
  wrap(<TitleBar />);
  const project = screen.getByRole("button", { name: /Project kotlin-service/ });
  const run = screen.getByRole("button", { name: /InvoiceServiceTest, configuration/ });
  for (const t of CHIP.split(" ")) {
    expect(project.className).toContain(t);
    expect(run.className).toContain(t);
  }
});

test("RunControl configuration menu uses radio items", async () => {
  const onConfigurationChange = vi.fn();
  wrap(<RunControl configurations={["InvoiceServiceTest", "RateTableTest"]} onConfigurationChange={onConfigurationChange} />);
  await userEvent.click(screen.getByRole("button", { name: /InvoiceServiceTest/ }));
  const current = await screen.findByRole("menuitemradio", { name: "InvoiceServiceTest" });
  expect(current.getAttribute("aria-checked")).toBe("true");
  expect(screen.getByRole("menuitemradio", { name: "RateTableTest" }).getAttribute("aria-checked")).toBe("false");
  await userEvent.click(screen.getByRole("menuitemradio", { name: "RateTableTest" }));
  expect(onConfigurationChange).toHaveBeenCalledWith("RateTableTest", expect.objectContaining({ source: "user" }));
});

test("DockBar wraps its buttons in a vertical toolbar; the nav carries no orientation", () => {
  wrap(<DockBar side="left" />);
  const nav = leftBar();
  expect(nav.hasAttribute("aria-orientation")).toBe(false);
  const toolbar = within(nav).getByRole("toolbar");
  expect(toolbar.getAttribute("aria-orientation")).toBe("vertical");
  expect(within(toolbar).getAllByRole("button").length).toBeGreaterThan(2);
});

test("DockBar disabled items are disabled and skipped by the arrows", async () => {
  wrap(<DockBar top={[{ id: "a", label: "A", icon: <span /> }, { id: "b", label: "B", icon: <span />, disabled: true }, { id: "c", label: "C", icon: <span /> }]} bottom={[]} />);
  expect((screen.getByRole("button", { name: "B" }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByRole("button", { name: "B" }).className).toContain("disabled:opacity-45");
  screen.getByRole("button", { name: "A" }).focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "C" }));
});

test("fixture quick-fix labels are neutral copy", () => {
  wrap(<ProblemsList />);
  expect(screen.getByRole("button", { name: "Quick fix: Use the value directly" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Quick fix: Split into smaller functions" })).toBeTruthy();
});

test("EditorTabs Delete without onClose leaves focus where it is", async () => {
  wrap(<EditorTabs />);
  const tab = screen.getAllByRole("tab")[0];
  tab.focus();
  await userEvent.keyboard("{Delete}");
  expect(document.activeElement).toBe(tab);
});

/* ---- follow-up round ---- */

test("bottomTool: pressing Issues reports it and the zero-prop frame shows the Issues panel", async () => {
  const onBottomToolChange = vi.fn();
  const { container } = wrap(<AppFrame onBottomToolChange={onBottomToolChange} />);
  expect(container.querySelector("[data-panel=bottom]")).toBeNull();
  await userEvent.click(btn(leftBar(), "Issues, 3"));
  expect(onBottomToolChange).toHaveBeenCalledWith("issues", expect.objectContaining({ source: "user" }));
  const slot = container.querySelector("[data-panel=bottom]") as HTMLElement;
  expect(within(slot).getByRole("region", { name: "Issues" })).toBeTruthy();
  expect(within(slot).getByRole("tree", { name: "Issues" })).toBeTruthy();
  expect(btn(leftBar(), "Issues, 3").getAttribute("aria-pressed")).toBe("true");
  expect(btn(leftBar(), "Console").getAttribute("aria-pressed")).toBe("false");
  await userEvent.click(btn(leftBar(), "Console"));
  expect(within(container.querySelector("[data-panel=bottom]") as HTMLElement).getByRole("log", { name: "Terminal output" })).toBeTruthy();
});

test("bottomTool is controllable and defaultBottomTool picks the start", () => {
  const { container, unmount } = wrap(<AppFrame defaultBottomTool="issues" defaultBottomOpen />);
  expect(within(container.querySelector("[data-panel=bottom]") as HTMLElement).getByRole("region", { name: "Issues" })).toBeTruthy();
  unmount();
  const c2 = wrap(<AppFrame bottomTool="console" defaultBottomOpen />);
  expect(btn(leftBar(), "Console").getAttribute("aria-pressed")).toBe("true");
  expect(c2.container.querySelector("[data-panel=bottom] [role=log]")).toBeTruthy();
});

test("zero-prop frame: Apollo opens a minimal default right panel", async () => {
  const { container } = wrap(<AppFrame />);
  expect(container.querySelector("[data-panel=right]")).toBeNull();
  expect(btn(rightBar(), "Apollo").getAttribute("aria-pressed")).toBe("false");
  await userEvent.click(btn(rightBar(), "Apollo"));
  expect(within(container.querySelector("[data-panel=right]") as HTMLElement).getByRole("region", { name: "Apollo" })).toBeTruthy();
  expect(btn(rightBar(), "Apollo").getAttribute("aria-pressed")).toBe("true");
});

test("explicit null keeps a panel hidden even when its stripe item is pressed", async () => {
  const { container } = wrap(<AppFrame right={null} bottom={null} />);
  await userEvent.click(btn(rightBar(), "Apollo"));
  await userEvent.click(btn(leftBar(), "Console"));
  expect(container.querySelector("[data-panel=right]")).toBeNull();
  expect(container.querySelector("[data-panel=bottom]")).toBeNull();
});

test("Hide moves focus to the slot's stripe button instead of dropping it on body", async () => {
  const { container } = wrap(<AppFrame left={<DockPanel />} right={<DockPanel title="Apollo"><button>x</button></DockPanel>} bottom={<DockPanel title="Console"><button>y</button></DockPanel>} />);
  const hide = (side: string) => within(container.querySelector(`[data-panel=${side}]`) as HTMLElement).getByRole("button", { name: "Hide" });
  await userEvent.click(hide("left"));
  expect(document.activeElement).toBe(btn(leftBar(), "Files"));
  await userEvent.click(hide("bottom"));
  expect(document.activeElement).toBe(btn(leftBar(), "Console"));
  await userEvent.click(hide("right"));
  expect(document.activeElement).toBe(btn(rightBar(), "Apollo"));
  // F6 still works afterwards.
  fireEvent.keyDown(document.activeElement!, { key: "F6" });
  expect(document.activeElement).not.toBe(document.body);
});

test("Hide without a stripe button falls back to the editor region", async () => {
  const { container } = wrap(<AppFrame leftStripe={<div />} left={<DockPanel />}>{EDITOR}</AppFrame>);
  await userEvent.click(within(container.querySelector("[data-panel=left]") as HTMLElement).getByRole("button", { name: "Hide" }));
  expect(document.activeElement).not.toBe(document.body);
  expect(region(document.activeElement)).toBe("editor");
});

test("Hide leaves focus alone when it was not inside the slot", async () => {
  const onHide = vi.fn();
  const { container } = wrap(<AppFrame bottom={<DockPanel title="Console" onHide={onHide}><button>y</button></DockPanel>} />);
  const outside = container.querySelector("[data-region=titlebar] button") as HTMLElement;
  outside.focus();
  fireEvent.click(within(container.querySelector("[data-panel=bottom]") as HTMLElement).getByRole("button", { name: "Hide" }));
  expect(container.querySelector("[data-panel=bottom]")).toBeNull();
  expect(document.activeElement).toBe(outside);
});

test("onToolWindowPress reports every stripe item, mapped or not", async () => {
  const onToolWindowPress = vi.fn();
  wrap(<AppFrame onToolWindowPress={onToolWindowPress} left={<DockPanel />} right={<div>r</div>} />);
  await userEvent.click(btn(leftBar(), "History"));
  expect(onToolWindowPress).toHaveBeenLastCalledWith("left", "history", true);
  await userEvent.click(btn(rightBar(), "Build"));
  expect(onToolWindowPress).toHaveBeenLastCalledWith("right", "build", true);
  await userEvent.click(btn(leftBar(), "Files"));
  expect(onToolWindowPress).toHaveBeenLastCalledWith("left", "files", false);
  await userEvent.click(btn(rightBar(), "Apollo"));
  expect(onToolWindowPress).toHaveBeenLastCalledWith("right", "apollo", false);
});

test("Terminal session tabs never have a dangling aria-controls", () => {
  const { container } = render(<HorizonProvider><Terminal tabs={["Local", "Tests", "Logs"]} /></HorizonProvider>);
  const tabs = screen.getAllByRole("tab");
  for (const t of tabs) {
    const id = t.getAttribute("aria-controls");
    expect(id).toBeTruthy();
    expect(container.querySelector(`[id="${id}"]`)).toBeTruthy();
  }
  // Only the active session's panel is exposed and holds the output.
  expect(screen.getAllByRole("tabpanel")).toHaveLength(1);
  expect(container.querySelectorAll("[role=log]")).toHaveLength(1);
});
