import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Avatar, AvatarStack, Badge, Banner, Card, ChangeTable, Counter, DataGrid, DeltaPill, EmptyState, ErrorCard, FilteredTable, HorizonProvider,
  InlineAlert, Loader, ProgressBar, ProgressRing, ProgressSteps, PropertyGrid, ResourceChip, ResourceTable, Sparkline, Stat, StatusDot,
  Tag, TagInput, Timeline, Toaster, Tooltip, TrackList, Tree,
} from "../src";
import { STEP_STATUS_TEXT } from "../src/lib/stepStatus";
import { DEFAULT_COLUMNS, DEFAULT_RUNS } from "../src/components/data/DataGrid";

const PROPERTY_ROWS = [
  { key: "Name", value: "billing-service", group: "General", editable: true },
  { key: "Type", value: "Web service", group: "General" },
  { key: "Visibility", value: "Internal", group: "General" },
  { key: "Heap", value: "2.4 GB", mono: true, group: "Runtime" },
  { key: "Threads", value: "128", mono: true, group: "Runtime" },
  { key: "GC", value: "Concurrent", group: "Runtime" },
];

const cls = (el: Element | null | undefined) => (el?.getAttribute("class") ?? "").split(/\s+/);

/* 1. Pills (R55) */
test("badges, tags, delta pills and filter chips are pills", () => {
  const b = render(<Badge />).container.firstElementChild!;
  expect(cls(b)).toEqual(expect.arrayContaining(["rounded-full", "h-5.5", "px-2.5"]));
  expect(cls(b)).not.toContain("rounded-hz-chip");
  const sm = render(<Badge size="sm" />).container.firstElementChild!;
  expect(cls(sm)).toContain("rounded-full");
  expect(cls(sm)).toContain("h-4");
  const t = render(<Tag />).container.firstElementChild!;
  expect(cls(t)).toEqual(expect.arrayContaining(["rounded-full", "h-5.5", "px-2.5"]));
  expect(cls(render(<DeltaPill />).container.firstElementChild)).toContain("rounded-full");
  const { container } = render(<FilteredTable />);
  expect(cls(container.querySelector("input")!.parentElement)).toContain("rounded-full");
});

test("Badge ai outline has an explicit border width", () => {
  const c = cls(render(<Badge tone="ai" variant="outline" />).container.firstElementChild);
  expect(c).toContain("border");
  expect(c).toContain("border-hz-ai");
});

test("Tooltip bubble uses the control radius, sm text and roomier padding", () => {
  render(<HorizonProvider><Tooltip open content="Rerun"><button>t</button></Tooltip></HorizonProvider>);
  const bubble = screen.getAllByText("Rerun").find((e) => e.className.includes("bg-hz-tooltip"))!;
  expect(cls(bubble)).toEqual(expect.arrayContaining(["rounded-hz-control", "text-hz-sm", "px-2.5", "py-1.5"]));
  expect(cls(bubble)).not.toContain("rounded-hz-chip");
});

/* 2. Fills (R56) */
test("tag, filter chip, empty tile and progress track use the translucent hover-2 fill", () => {
  expect(cls(render(<Tag />).container.firstElementChild)).toContain("bg-hz-hover-2");
  expect(cls(render(<Tag />).container.firstElementChild)).not.toContain("bg-hz-inset");
  const f = render(<FilteredTable />).container;
  expect(cls(f.querySelector("input")!.parentElement)).toContain("bg-hz-hover-2");
  const tile = render(<EmptyState />).container.querySelector("[aria-hidden=true]")!;
  expect(cls(tile)).toContain("bg-hz-hover-2");
  const track = render(<ProgressBar />).container.querySelector("[role=progressbar]");
  expect(cls(track)).toContain("bg-hz-hover-2");
  expect(cls(track)).not.toContain("bg-hz-well");
});

test("ring and arc loader tracks stroke with hover-2", () => {
  const ring = render(<ProgressRing />).container.querySelectorAll("circle");
  expect(cls(ring[0])).toContain("stroke-hz-hover-2");
  const arc = render(<Loader variant="arc" />).container.querySelectorAll("circle");
  expect(cls(arc[0])).toContain("stroke-hz-hover-2");
});

/* 4. Type scale (R57) */
test("chrome rows are 13px, content is 14px", () => {
  const pg = render(<PropertyGrid rows={[{ key: "Name", value: "x", editable: true }]} />).container;
  expect(cls(pg.querySelector("[role=row]"))).toContain("text-hz-base");
  expect(cls(pg.querySelector("[role=row]"))).not.toContain("text-hz-sm");
  expect(pg.innerHTML).not.toContain("text-hz-sm");
  expect(cls(render(<Banner />).container.querySelector(".px-4"))).toContain("text-hz-base");
  expect(cls(render(<InlineAlert />).container.firstElementChild)).toContain("text-hz-base");
  expect(cls(render(<Card />).container.querySelector("p"))).toContain("text-hz-md");
  expect(cls(render(<ErrorCard />).getByText("Cannot find RateTable"))).toContain("text-hz-md");
  expect(cls(render(<EmptyState />).getByText("Run checks to analyze the project."))).toContain("text-hz-base");
});

/* 5. Controlled / uncontrolled */
test("Banner controlled: dismiss reports, stays until the parent closes it", async () => {
  const onOpenChange = vi.fn(); const onDismiss = vi.fn();
  const { rerender } = render(<HorizonProvider reducedMotion><Banner open onOpenChange={onOpenChange} onDismiss={onDismiss} /></HorizonProvider>);
  await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
  expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ source: "user" }));
  expect(onDismiss).toHaveBeenCalled();
  expect(screen.getByText("Sync paused")).toBeTruthy();
  rerender(<HorizonProvider reducedMotion><Banner open={false} onOpenChange={onOpenChange} /></HorizonProvider>);
  await waitFor(() => expect(screen.queryByText("Sync paused")).toBeNull());
});

test("Banner uncontrolled: defaultOpen=false renders nothing; dismiss still collapses", async () => {
  const { container, unmount } = render(<Banner defaultOpen={false} />);
  expect(container.firstChild).toBeNull();
  unmount();
  render(<HorizonProvider reducedMotion><Banner /></HorizonProvider>);
  await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
  await waitFor(() => expect(screen.queryByText("Sync paused")).toBeNull());
});

test("Banner plays the collapse before unmounting (closing state is visible)", async () => {
  render(<Banner />);
  await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
  expect(screen.getByRole("status").className).toContain("grid-rows-[0fr]");
});

test("ErrorCard disclosure: controlled and uncontrolled", async () => {
  const onOpenChange = vi.fn();
  const { rerender, unmount } = render(<ErrorCard stack="TRACE-LINE" open={false} onOpenChange={onOpenChange} />);
  await userEvent.click(screen.getByRole("button", { name: /Stack trace/ }));
  expect(onOpenChange).toHaveBeenCalledWith(true, expect.objectContaining({ source: "user" }));
  expect(screen.queryByText("TRACE-LINE")).toBeNull();
  rerender(<ErrorCard stack="TRACE-LINE" open onOpenChange={onOpenChange} />);
  expect(screen.getByText("TRACE-LINE")).toBeTruthy();
  unmount();
  render(<ErrorCard stack="TRACE-LINE" defaultOpen />);
  expect(screen.getByText("TRACE-LINE")).toBeTruthy();
});

test("PropertyGrid open groups: controlled and uncontrolled", async () => {
  const onOpenGroupsChange = vi.fn();
  const { unmount } = render(<PropertyGrid rows={PROPERTY_ROWS} collapsibleGroups openGroups={["General"]} onOpenGroupsChange={onOpenGroupsChange} />);
  expect(screen.getByText("Name")).toBeTruthy();
  expect(screen.queryByText("Heap")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Runtime" }));
  expect(onOpenGroupsChange).toHaveBeenCalledWith(["General", "Runtime"]);
  expect(screen.queryByText("Heap")).toBeNull();
  unmount();
  render(<PropertyGrid rows={PROPERTY_ROWS} collapsibleGroups defaultOpenGroups={["Runtime"]} />);
  expect(screen.queryByText("Visibility")).toBeNull();
  expect(screen.getByText("Heap")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "General" }));
  expect(screen.getByText("Visibility")).toBeTruthy();
});

test("PropertyGrid opens every group by default", () => {
  render(<PropertyGrid collapsibleGroups />);
  expect(screen.getByText("Visibility")).toBeTruthy();
  expect(screen.getByText("Heap")).toBeTruthy();
});

/* 7. Roving */
test("TrackList clamps at the ends", async () => {
  render(<TrackList />);
  const opts = screen.getAllByRole("option");
  opts[0].focus();
  await userEvent.keyboard("{ArrowUp}");
  expect(document.activeElement).toBe(opts[0]);
  await userEvent.keyboard("{End}{ArrowDown}");
  expect(document.activeElement).toBe(opts[opts.length - 1]);
});

test("DataGrid row checkbox click moves the roving stop", async () => {
  render(<DataGrid selectable />);
  const rows = screen.getAllByRole("row").filter((r) => r.hasAttribute("data-row"));
  expect(rows[0].tabIndex).toBe(0);
  await userEvent.click(within(rows[2]).getByRole("checkbox"));
  expect(rows[2].tabIndex).toBe(0);
  expect(rows[0].tabIndex).toBe(-1);
});

test("DataGrid ArrowDown moves focus between rows and clamps", async () => {
  render(<DataGrid />);
  const rows = screen.getAllByRole("row").filter((r) => r.hasAttribute("data-row"));
  rows[0].focus();
  await userEvent.keyboard("{ArrowUp}");
  expect(document.activeElement).toBe(rows[0]);
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(rows[1]);
  await userEvent.keyboard("{End}");
  expect(document.activeElement).toBe(rows[rows.length - 1]);
});

/* 8. FilteredTable chip focus */
test("FilteredTable chip shows a composed focus glow; the input has no outline of its own", () => {
  const { container } = render(<FilteredTable />);
  const input = container.querySelector("input")!;
  expect(cls(input.parentElement)).toContain("focus-within:shadow-hz-focus");
  expect(cls(input)).toContain("outline-none");
});

test("FilteredTable focuses the new chip's value input after adding a filter", async () => {
  render(<FilteredTable columns={DEFAULT_COLUMNS} rows={DEFAULT_RUNS} defaultFilters={[]} />);
  await userEvent.click(screen.getByRole("button", { name: /Filter/ }));
  await userEvent.click(await screen.findByRole("menuitem", { name: "Duration" }));
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("Duration filter value")));
});

/* Minors */
test("DeltaPill: direction is spoken, zero is neutral with no arrow", () => {
  const up = render(<DeltaPill delta={4} />).container;
  expect(within(up as HTMLElement).getByText("up").className).toContain("sr-only");
  const down = render(<DeltaPill delta={-4} />).container;
  expect(within(down as HTMLElement).getByText("down").className).toContain("sr-only");
  const zero = render(<DeltaPill delta={0} value={null} />).container;
  expect(zero.querySelector("svg")).toBeNull();
  expect(zero.textContent).toContain("0.0%");
  expect(zero.innerHTML).toContain("text-hz-fg-muted");
  expect(zero.textContent).not.toMatch(/up|down/);
});

test("Sparkline fluid width and Stat usage", () => {
  const { container } = render(<Sparkline width="100%" />);
  const svg = container.querySelector("svg")!;
  expect(svg.getAttribute("width")).toBe("100%");
  expect(svg.getAttribute("preserveAspectRatio")).toBe("none");
  expect(svg.querySelector("[vector-effect=non-scaling-stroke]")).toBeTruthy();
  const stat = render(<Stat />).container;
  const spark = stat.querySelector("svg[preserveAspectRatio=none]")!;
  expect(spark.getAttribute("width")).toBe("100%");
  expect(spark.getAttribute("aria-hidden")).toBe("true");
  expect(spark.getAttribute("role")).toBeNull();
});

test("Tree speaks VCS status inside the item's name", () => {
  render(<Tree />);
  expect(screen.getByRole("treeitem", { name: /InvoiceService\.kt.*modified/ })).toBeTruthy();
  expect(screen.getByRole("treeitem", { name: /PaymentGateway\.kt.*added/ })).toBeTruthy();
  expect(screen.getByRole("treeitem", { name: /LegacyClient\.kt.*deleted/ })).toBeTruthy();
  expect(screen.getByRole("treeitem", { name: /^Application\.kt$/ })).toBeTruthy();
  render(<Tree nodes={[{ id: "c", label: "clash.kt", status: "conflict" }, { id: "i", label: "ign", status: "ignored" }]} />);
  expect(screen.getByRole("treeitem", { name: /clash\.kt.*conflict/ })).toBeTruthy();
  expect(screen.getByRole("treeitem", { name: /ign.*ignored/ })).toBeTruthy();
});

test("names: unlabeled StatusDot, AvatarStack overflow, ProgressRing", () => {
  render(<StatusDot status="running" />);
  expect(screen.getByRole("img", { name: "running" })).toBeTruthy();
  render(<StatusDot status="success" label="Deployed" />);
  expect(screen.queryByRole("img", { name: "success" })).toBeNull();
  render(<AvatarStack />);
  expect(screen.getByLabelText("2 more")).toBeTruthy();
  render(<ProgressRing />);
  expect(screen.getByRole("progressbar", { name: "Progress" })).toBeTruthy();
  render(<ProgressRing label="Upload" />);
  expect(screen.getByRole("progressbar", { name: "Upload" })).toBeTruthy();
});

test("Avatar falls back to initials when the image fails", () => {
  const { container } = render(<Avatar name="Grace Hopper" src="x.png" />);
  const img = container.querySelector("img")!;
  fireEvent.error(img);
  expect(container.querySelector("img")).toBeNull();
  expect(container.textContent).toContain("GH");
});

test("ResourceChip (clickable) gains state and disabled", () => {
  const onClick = vi.fn();
  const { container, rerender } = render(<ResourceChip onClick={onClick} state="hover" />);
  const btn = container.querySelector("button")!;
  // The clickable chip is a keycap: static hover and press go through hz-key's attribute hooks, like Button and Key.
  expect(cls(btn)).toContain("hz-key");
  expect(btn.hasAttribute("data-hz-hover")).toBe(true);
  rerender(<ResourceChip onClick={onClick} state="pressed" />);
  expect(container.querySelector("button")!.hasAttribute("data-pressed")).toBe(true);
  rerender(<ResourceChip onClick={onClick} state="focused" />);
  expect(container.querySelector("button")!.hasAttribute("data-hz-focused")).toBe(true);
  rerender(<ResourceChip onClick={onClick} disabled />);
  const d = container.querySelector("button")!;
  expect(d.disabled).toBe(true);
  expect(cls(d)).toContain("disabled:opacity-45");
  fireEvent.click(d);
  expect(onClick).not.toHaveBeenCalled();
});

test("interactive Card: state and disabled", () => {
  const onClick = vi.fn();
  const { container, rerender } = render(<Card interactive state="pressed" onClick={onClick} />);
  expect((container.firstElementChild as HTMLElement).className).toContain("translate-y-0");
  rerender(<Card interactive state="focused" onClick={onClick} />);
  expect(container.firstElementChild!.hasAttribute("data-hz-focused")).toBe(true);
  rerender(<Card interactive disabled onClick={onClick} />);
  const root = container.firstElementChild as HTMLElement;
  expect(root.getAttribute("aria-disabled")).toBe("true");
  expect(root.tabIndex).toBe(-1);
  expect(cls(root)).toContain("opacity-45");
  fireEvent.click(root);
  expect(onClick).not.toHaveBeenCalled();
});

test("interactive Card with actions: the title is the button, actions are not nested in it", async () => {
  const onClick = vi.fn(); const onAct = vi.fn();
  const { container } = render(<Card interactive title="Build #1" onClick={onClick} actions={<button onClick={onAct}>Rerun</button>} />);
  const root = container.firstElementChild as HTMLElement;
  expect(root.getAttribute("role")).toBeNull();
  expect(root.tabIndex).toBe(-1);
  const title = screen.getByRole("button", { name: "Build #1" });
  expect(title.className).toContain("after:absolute");
  expect(within(title).queryByText("Rerun")).toBeNull();
  await userEvent.click(title);
  expect(onClick).toHaveBeenCalledTimes(1);
  await userEvent.click(screen.getByRole("button", { name: "Rerun" }));
  expect(onAct).toHaveBeenCalled();
  expect(onClick).toHaveBeenCalledTimes(1);
});

test("Card disabled with actions disables the title button", () => {
  render(<Card interactive disabled title="Build #1" actions={<span>x</span>} />);
  expect((screen.getByRole("button", { name: "Build #1" }) as HTMLButtonElement).disabled).toBe(true);
});

test("Timeline and ProgressSteps share one status vocabulary via VisuallyHidden", () => {
  expect(STEP_STATUS_TEXT).toEqual({ done: "Completed", active: "In progress", pending: "Pending", error: "Failed" });
  const t = render(<Timeline />).container;
  expect(within(t as HTMLElement).getAllByText("Completed")[0].className).toContain("sr-only");
  const p = render(<ProgressSteps />).container;
  const hit = within(p as HTMLElement).getAllByText(/Completed/)[0];
  expect(hit.className).toContain("sr-only");
  expect(within(p as HTMLElement).getByText(/In progress/).className).toContain("sr-only");
});

test("ResourceTable: status 'warning'; syncing is amber and pulses", () => {
  const { container } = render(<ResourceTable rows={[
    { id: "a", name: "x", type: "t", status: "warning", updated: "now" },
    { id: "b", name: "y", type: "t", status: "syncing", updated: "now" },
  ]} />);
  expect(screen.getByText("Degraded")).toBeTruthy();
  const dots = [...container.querySelectorAll("[data-status]")];
  expect(dots.map((d) => d.getAttribute("data-status"))).toEqual(["warning", "syncing"]);
  expect(cls(dots[1])).toContain("bg-hz-warning");
  expect(cls(dots[1])).toContain("hz-animate-ring-pulse");
});

test("ProgressBar / ProgressRing ink tone; determinate defaults to ink, indeterminate to accent", () => {
  const bar = (p: object) => render(<ProgressBar {...p} />).container.querySelector("[role=progressbar]")!.innerHTML;
  expect(bar({})).toContain("bg-hz-ink");
  expect(bar({})).not.toContain("bg-hz-accent");
  expect(bar({ indeterminate: true })).toContain("bg-hz-accent");
  expect(bar({ tone: "ink" })).toContain("bg-hz-ink");
  expect(bar({ tone: "accent" })).toContain("bg-hz-accent");
  const ring = (p: object) => render(<ProgressRing {...p} />).container.innerHTML;
  expect(ring({})).toContain("stroke-hz-ink");
  expect(ring({ indeterminate: true })).toContain("stroke-hz-accent");
  expect(ring({ tone: "ink", indeterminate: true })).toContain("stroke-hz-ink");
});

test("default empty states are EmptyState with a search glyph", () => {
  const { container } = render(<DataGrid rows={[]} />);
  expect(screen.getByText("No results")).toBeTruthy();
  expect(container.querySelector("[role=gridcell] svg")).toBeTruthy();
  expect(screen.queryByText("Run checks")).toBeNull();
  render(<FilteredTable defaultFilters={[{ id: "x", field: "name", op: "contains", value: "zzz" }]} />);
  expect(screen.getByText("No rows match these filters")).toBeTruthy();
});

test("custom emptyState still wins", () => {
  render(<DataGrid rows={[]} emptyState="Nothing here" />);
  expect(screen.getByText("Nothing here")).toBeTruthy();
});

test("DataGrid resize drag ends on pointercancel", () => {
  render(<DataGrid resizableColumns />);
  const handle = screen.getAllByRole("separator")[0];
  const w = () => Number(handle.getAttribute("aria-valuenow"));
  const start = w();
  fireEvent.pointerDown(handle, { clientX: 100, pointerId: 1 });
  fireEvent.pointerMove(handle, { clientX: 140, pointerId: 1 });
  const moved = w();
  expect(moved).toBeGreaterThan(start);
  fireEvent.pointerCancel(handle, { pointerId: 1 });
  fireEvent.pointerMove(handle, { clientX: 300, pointerId: 1 });
  expect(w()).toBe(moved);
});

test("ChangeTable: change type is spoken in the field cell; field truncates", () => {
  const { container } = render(<ChangeTable rows={[{ id: "1", field: "replicas", before: "2", after: "4", change: "modified" }]} />);
  const cell = container.querySelector("[role=cell]")!;
  expect(within(cell as HTMLElement).getByText("modified").className).toContain("sr-only");
  expect(screen.getByText("replicas").className).toContain("truncate");
});

test("ErrorCard chevron uses hz-transition; no redundant uppercase next to hz-caps", () => {
  render(<ErrorCard />);
  const chev = screen.getByRole("button", { name: /Stack trace/ }).querySelector("svg")!;
  expect(cls(chev)).toContain("hz-transition");
  expect(cls(chev)).not.toContain("transition-transform");
  // DataGrid sort buttons need their own `uppercase` (buttons do not inherit text-transform) — see tables.test.tsx.
  expect(render(<ChangeTable />).container.innerHTML).not.toContain("uppercase");
});

test("TagInput chips stay readable inside the well (hover-2 on the inset well is the same fill as Tag)", () => {
  const { container } = render(<TagInput defaultValue={["a"]} />);
  expect(container.innerHTML).toContain("bg-hz-hover-2");
});

test("Counter neutral reuses the soft tone", () => {
  expect(cls(render(<Counter />).container.firstElementChild)).toEqual(expect.arrayContaining(["bg-hz-hover-2", "text-hz-fg-muted"]));
});

test("Toast description is 13px", async () => {
  render(<Toaster demo />);
  expect(cls(screen.getByText("main to origin/main"))).toContain("text-hz-base");
});
