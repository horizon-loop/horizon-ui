import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HorizonProvider, TitleBar, RunControl, DockBar, DockPanel, StatusBar, StatusBarItem } from "../../src";

const wrap = (ui: React.ReactElement) => render(<HorizonProvider>{ui}</HorizonProvider>);

test("TitleBar shows project, branch and run widget", () => {
  wrap(<TitleBar />);
  expect(screen.getByText("kotlin-service")).toBeTruthy();
  expect(screen.getByText("feature/rate-table")).toBeTruthy();
  expect(screen.getByText("InvoiceServiceTest")).toBeTruthy();
});

test("TitleBar mac has traffic lights, windows has window controls", () => {
  const { unmount } = wrap(<TitleBar platform="mac" />);
  expect(screen.queryByRole("button", { name: "Close window" })).toBeNull();
  expect(document.querySelectorAll("[data-traffic-light]").length).toBe(3);
  unmount();
  wrap(<TitleBar platform="windows" />);
  expect(screen.getByRole("button", { name: "Minimize window" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Maximize window" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Close window" })).toBeTruthy();
  expect(document.querySelectorAll("[data-traffic-light]").length).toBe(0);
});

test("TitleBar search button fires onSearch and aiActive glows the Apollo key", async () => {
  const onSearch = vi.fn();
  wrap(<TitleBar onSearch={onSearch} aiActive />);
  await userEvent.click(screen.getByRole("button", { name: "Search" }));
  expect(onSearch).toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Ask Apollo, working" }).closest("[data-ai-glow]")?.className).toMatch(/shadow-hz-ai-glow/);
});

test("RunControl running shows stop", async () => {
  const onStop = vi.fn();
  wrap(<RunControl status="running" onStop={onStop} />);
  await userEvent.click(screen.getByRole("button", { name: /stop/i }));
  expect(onStop).toHaveBeenCalled();
});

test("RunControl idle shows run and debug; running shows rerun", async () => {
  const onRun = vi.fn(); const onDebug = vi.fn();
  const { unmount } = wrap(<RunControl onRun={onRun} onDebug={onDebug} />);
  await userEvent.click(screen.getByRole("button", { name: "Run" }));
  await userEvent.click(screen.getByRole("button", { name: "Debug" }));
  expect(onRun).toHaveBeenCalled();
  expect(onDebug).toHaveBeenCalled();
  unmount();
  wrap(<RunControl status="debugging" onRun={onRun} />);
  expect(screen.queryByRole("button", { name: "Debug" })).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Rerun" }));
  expect(onRun).toHaveBeenCalledTimes(2);
});

test("RunControl building shows an indeterminate bar", () => {
  wrap(<RunControl status="building" />);
  expect(screen.getByRole("progressbar")).toBeTruthy();
});

test("RunControl configuration chip opens a menu and reports the choice", async () => {
  const onConfigurationChange = vi.fn();
  wrap(<RunControl configurations={["InvoiceServiceTest", "RateTableTest"]} onConfigurationChange={onConfigurationChange} />);
  await userEvent.click(screen.getByRole("button", { name: /InvoiceServiceTest/ }));
  await userEvent.click(await screen.findByRole("menuitemradio", { name: "RateTableTest" }));
  expect(onConfigurationChange).toHaveBeenCalledWith("RateTableTest", expect.objectContaining({ source: "user" }));
});

test("DockBar toggles active off on second click", async () => {
  const onActiveChange = vi.fn();
  wrap(<DockBar top={[{ id: "project", label: "Project", icon: <span /> }]} defaultActive="project" onActiveChange={onActiveChange} />);
  await userEvent.click(screen.getByRole("button", { name: "Project" }));
  expect(onActiveChange).toHaveBeenLastCalledWith(null, expect.objectContaining({ source: "user" }));
});

test("DockBar selects another item, shows badge, and moves with arrow keys", async () => {
  const onActiveChange = vi.fn();
  wrap(<DockBar
    top={[{ id: "project", label: "Project", icon: <span /> }, { id: "git", label: "Git", icon: <span /> }]}
    bottom={[{ id: "problems", label: "Problems", icon: <span />, badge: 4 }]}
    onActiveChange={onActiveChange}
  />);
  expect(within(screen.getByRole("button", { name: "Problems, 4" })).getByText("4")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Git" }));
  expect(onActiveChange).toHaveBeenLastCalledWith("git", expect.objectContaining({ source: "user" }));
  expect(screen.getByRole("button", { name: "Git" }).getAttribute("aria-pressed")).toBe("true");
  screen.getByRole("button", { name: "Project" }).focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Git" }));
  await userEvent.keyboard("{End}");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Problems, 4" }));
});

test("DockBar is controlled by active", () => {
  wrap(<DockBar top={[{ id: "a", label: "A", icon: <span /> }, { id: "b", label: "B", icon: <span /> }]} active="b" />);
  expect(screen.getByRole("button", { name: "B" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("button", { name: "A" }).getAttribute("aria-pressed")).toBe("false");
});

test("DockPanel tabs", async () => {
  const onActiveTabChange = vi.fn();
  wrap(<DockPanel title="Problems" tabs={[{ id: "a", label: "Current File", count: 3 }, { id: "b", label: "Project" }]} onActiveTabChange={onActiveTabChange} />);
  await userEvent.click(screen.getByRole("tab", { name: /Project/ }));
  expect(onActiveTabChange).toHaveBeenCalledWith("b", expect.objectContaining({ source: "user" }));
});

test("DockPanel default shows the Files tree, neutral header actions, and hide fires onHide", async () => {
  const onHide = vi.fn();
  wrap(<DockPanel onHide={onHide} />);
  expect(screen.getByText("Files")).toBeTruthy();
  for (const name of ["Reveal", "Collapse", "Hide"]) expect(screen.getByRole("button", { name })).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Locate|Collapse all/ })).toBeNull();
  expect(screen.getByRole("tree")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Hide" }));
  expect(onHide).toHaveBeenCalled();
});

test("StatusBar defaults and item click", async () => {
  const onClick = vi.fn();
  wrap(<StatusBar right={<StatusBarItem onClick={onClick}>UTF-8</StatusBarItem>} />);
  await userEvent.click(screen.getByRole("button", { name: "UTF-8" }));
  expect(onClick).toHaveBeenCalled();
});

test("StatusBar default content and progress", () => {
  const { unmount } = wrap(<StatusBar />);
  expect(screen.getByText("42:18")).toBeTruthy();
  expect(screen.getByText("Apollo · idle")).toBeTruthy();
  expect(screen.queryByRole("progressbar")).toBeNull();
  unmount();
  wrap(<StatusBar progress={{ label: "Running tests" }} />);
  expect(screen.getByRole("progressbar")).toBeTruthy();
  expect(screen.getByText("Running tests")).toBeTruthy();
});

test("StatusBarItem without onClick is not a button", () => {
  wrap(<StatusBarItem>LF</StatusBarItem>);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByText("LF")).toBeTruthy();
});

test("DockBar default items follow the side", () => {
  const { unmount } = wrap(<DockBar side="left" />);
  for (const name of ["Files", "History", "Outline", "Console", "Issues, 3"]) expect(screen.getByRole("button", { name }), name).toBeTruthy();
  unmount();
  wrap(<DockBar side="right" />);
  expect(screen.getByRole("button", { name: "Apollo" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Files" })).toBeNull();
});

test("DockBar badge is a neutral counter", () => {
  wrap(<DockBar top={[{ id: "p", label: "Problems", icon: <span />, badge: 3 }]} bottom={[]} />);
  const badge = within(screen.getByRole("button", { name: "Problems, 3" })).getByText("3");
  expect(badge.className).toMatch(/bg-hz-hover-2/);
  expect(badge.className).not.toMatch(/bg-hz-accent/);
});

test("StatusBar default path is item sized and has no links", () => {
  wrap(<StatusBar />);
  const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
  expect((nav.querySelector("[aria-current=page]") as HTMLElement).className).toMatch(/text-hz-sm/);
  expect(nav.querySelectorAll("a").length).toBe(0);
});

test("StatusBar sits on the canvas with no panel fill or hairline", () => {
  wrap(<StatusBar />);
  const bar = screen.getByRole("contentinfo");
  expect(bar.className).not.toMatch(/bg-hz-panel|hz-hairline/);
});

test("StatusBar and RunControl progress bars are named by their visible label", () => {
  const { unmount } = wrap(<StatusBar progress={{ label: "Running tests" }} />);
  expect(screen.getByRole("progressbar", { name: "Running tests" })).toBeTruthy();
  unmount();
  wrap(<RunControl status="building" />);
  expect(screen.getByRole("progressbar", { name: "Building InvoiceServiceTest" })).toBeTruthy();
});

test("StatusBarItem with only a tooltip is keyboard reachable", () => {
  wrap(<StatusBarItem tooltip="Line ending">LF</StatusBarItem>);
  expect(screen.getByText("LF").getAttribute("tabindex")).toBe("0");
});

test("TitleBar tray: stop key only with onStop, then a groove", async () => {
  const { unmount } = wrap(<TitleBar />);
  expect(screen.queryByRole("button", { name: "Stop all" })).toBeNull();
  unmount();
  const onStop = vi.fn();
  wrap(<TitleBar onStop={onStop} aiActive />);
  await userEvent.click(screen.getByRole("button", { name: "Stop all" }));
  expect(onStop).toHaveBeenCalled();
  expect(screen.getAllByRole("separator").length).toBeGreaterThan(0);
  expect(screen.getByRole("button", { name: "Ask Apollo, working" }).hasAttribute("data-pressed")).toBe(true);
});

test("TitleBar chips fire onProjectClick and onBranchClick", async () => {
  const onProjectClick = vi.fn(); const onBranchClick = vi.fn();
  wrap(<TitleBar onProjectClick={onProjectClick} onBranchClick={onBranchClick} />);
  await userEvent.click(screen.getByRole("button", { name: /Project kotlin-service/ }));
  await userEvent.click(screen.getByRole("button", { name: /Branch feature/ }));
  expect(onProjectClick).toHaveBeenCalled();
  expect(onBranchClick).toHaveBeenCalled();
});
