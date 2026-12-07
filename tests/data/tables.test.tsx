import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DataGrid, ResourceTable, FilteredTable, ChangeTable } from "../../src";

type R = { id: string; name: string; ms: number };
const cols = [
  { key: "name", header: "Name", sortable: true, accessor: (r: R) => r.name },
  { key: "ms", header: "Duration", sortable: true, align: "right" as const, accessor: (r: R) => r.ms },
];
const rows: R[] = [{ id: "1", name: "b", ms: 30 }, { id: "2", name: "a", ms: 10 }, { id: "3", name: "c", ms: 20 }];
const firstCells = () => screen.getAllByRole("row").slice(1).map((r) => within(r).getAllByRole("gridcell")[0].textContent);

test("DataGrid sorts asc then desc", async () => {
  render(<DataGrid columns={cols} rows={rows} />);
  await userEvent.click(screen.getByRole("button", { name: /Name/ }));
  expect(firstCells()).toEqual(["a", "b", "c"]);
  await userEvent.click(screen.getByRole("button", { name: /Name/ }));
  expect(firstCells()).toEqual(["c", "b", "a"]);
});

test("DataGrid sort cycles back to the original order and reports aria-sort", async () => {
  const onSortChange = vi.fn();
  render(<DataGrid columns={cols} rows={rows} onSortChange={onSortChange} />);
  const header = screen.getByRole("columnheader", { name: /Name/ });
  expect(header.getAttribute("aria-sort")).toBe("none");
  const btn = screen.getByRole("button", { name: /Name/ });
  await userEvent.click(btn);
  expect(header.getAttribute("aria-sort")).toBe("ascending");
  await userEvent.click(btn);
  expect(header.getAttribute("aria-sort")).toBe("descending");
  await userEvent.click(btn);
  expect(onSortChange).toHaveBeenLastCalledWith(null, expect.objectContaining({ source: "user" }));
  expect(firstCells()).toEqual(["b", "a", "c"]);
});

test("DataGrid is a grid with row and cell roles", () => {
  render(<DataGrid columns={cols} rows={rows} />);
  expect(screen.getByRole("grid")).toBeTruthy();
  expect(screen.getAllByRole("columnheader")).toHaveLength(2);
  expect(screen.getAllByRole("row")).toHaveLength(4);
});

test("DataGrid select-all goes indeterminate on partial selection", async () => {
  const onSelectedChange = vi.fn();
  render(<DataGrid columns={cols} rows={rows} selectable onSelectedChange={onSelectedChange} />);
  const boxes = screen.getAllByRole("checkbox");
  await userEvent.click(boxes[1]);
  expect(onSelectedChange).toHaveBeenLastCalledWith([expect.any(String)], expect.objectContaining({ source: "user" }));
  expect(boxes[0].getAttribute("aria-checked")).toBe("mixed");
  await userEvent.click(boxes[0]);
  expect(onSelectedChange).toHaveBeenLastCalledWith(["1", "2", "3"], expect.objectContaining({ source: "user" }));
});

test("DataGrid checkbox does not activate the row", async () => {
  const onRowActivate = vi.fn();
  render(<DataGrid columns={cols} rows={rows} selectable onRowActivate={onRowActivate} />);
  await userEvent.click(screen.getAllByRole("checkbox")[1]);
  expect(onRowActivate).not.toHaveBeenCalled();
  await userEvent.click(screen.getByText("a"));
  expect(onRowActivate).toHaveBeenCalledWith(rows[1]);
});

test("DataGrid empty state", () => {
  render(<DataGrid columns={cols} rows={[]} emptyState="No runs yet" />);
  expect(screen.getByText("No runs yet")).toBeTruthy();
});

test("DataGrid loading shows 6 placeholder rows and marks the grid busy", () => {
  const { container } = render(<DataGrid columns={cols} rows={rows} loading />);
  expect(screen.getByRole("grid").getAttribute("aria-busy")).toBe("true");
  expect(container.querySelectorAll("[data-skeleton-row]")).toHaveLength(6);
  expect(screen.queryByText("a")).toBeNull();
});

test("DataGrid resize handle is a vertical separator that honours the 60px minimum", () => {
  render(<DataGrid columns={cols} rows={rows} resizableColumns />);
  const handle = screen.getAllByRole("separator")[0];
  expect(handle.getAttribute("aria-orientation")).toBe("vertical");
  expect(handle.getAttribute("aria-label")).toMatch(/Resize Name/);
  fireEvent.keyDown(handle, { key: "ArrowLeft" });
  for (let i = 0; i < 30; i++) fireEvent.keyDown(handle, { key: "ArrowLeft" });
  expect(Number(handle.getAttribute("aria-valuenow"))).toBe(60);
  fireEvent.keyDown(handle, { key: "ArrowRight" });
  expect(Number(handle.getAttribute("aria-valuenow"))).toBeGreaterThan(60);
});

test("DataGrid forwards ref to the root and merges className", () => {
  let el: HTMLDivElement | null = null;
  render(<DataGrid columns={cols} rows={rows} className="custom-x" ref={(n) => { el = n; }} />);
  expect(el).toBe(screen.getByRole("grid"));
  expect(el!.className).toContain("custom-x");
});

test("ResourceTable renders defaults", () => {
  render(<ResourceTable />);
  expect(screen.getAllByRole("row").length).toBeGreaterThan(3);
});

test("ResourceTable shows a pulsing dot for syncing rows", () => {
  const { container } = render(<ResourceTable rows={[{ id: "1", name: "billing-api", type: "service", status: "syncing", updated: "now" }]} />);
  expect(container.querySelector('[data-status="syncing"]')?.className).toContain("hz-animate-ring-pulse");
});

test("FilteredTable removes a filter chip", async () => {
  const onFiltersChange = vi.fn();
  render(<FilteredTable columns={cols} rows={rows} defaultFilters={[{ id: "f", field: "name", op: "contains", value: "a" }]} onFiltersChange={onFiltersChange} />);
  expect(screen.getAllByRole("row")).toHaveLength(2);
  await userEvent.click(screen.getByRole("button", { name: /Remove filter/ }));
  expect(onFiltersChange).toHaveBeenCalledWith([], expect.objectContaining({ source: "user" }));
});

test("FilteredTable adds a filter from the + Filter menu", async () => {
  const onFiltersChange = vi.fn();
  render(<FilteredTable columns={cols} rows={rows} defaultFilters={[]} onFiltersChange={onFiltersChange} />);
  await userEvent.click(screen.getByRole("button", { name: /Filter/ }));
  await userEvent.click(await screen.findByRole("menuitem", { name: "Duration" }));
  expect(onFiltersChange).toHaveBeenCalledWith([expect.objectContaining({ field: "ms", op: "contains", value: "" })], expect.objectContaining({ source: "user" }));
});

test("FilteredTable filters by substring on the chip field", async () => {
  render(<FilteredTable columns={cols} rows={rows} defaultFilters={[{ id: "f", field: "ms", op: "contains", value: "1" }]} />);
  expect(firstCells()).toEqual(["a"]);
});

test("ChangeTable marks changes", () => {
  const { container } = render(<ChangeTable rows={[{ id: "1", field: "replicas", before: "2", after: "4", change: "modified" }]} />);
  expect(container.innerHTML).toContain("bg-hz-success-tint");
});

test("ChangeTable hides unchanged rows when asked", () => {
  const two = [
    { id: "1", field: "replicas", before: "2", after: "4", change: "modified" as const },
    { id: "2", field: "region", before: "eu", after: "eu", change: "unchanged" as const },
  ];
  const { rerender } = render(<ChangeTable rows={two} />);
  expect(screen.getAllByRole("row")).toHaveLength(3);
  rerender(<ChangeTable rows={two} showUnchanged={false} />);
  expect(screen.getAllByRole("row")).toHaveLength(2);
});

test("ChangeTable removed rows are struck through and danger tinted", () => {
  const { container } = render(<ChangeTable rows={[{ id: "1", field: "timeout", before: "30s", after: "", change: "removed" }]} />);
  expect(container.innerHTML).toContain("bg-hz-danger-tint");
  expect(container.innerHTML).toContain("line-through");
});

const tabStops = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>("[tabindex], button, input")].filter((el) => el.getAttribute("tabindex") !== "-1" && !el.closest("[role=row]:first-child"));

test("DataGrid body has a single tab stop (roving tabindex)", () => {
  render(<DataGrid columns={cols} rows={rows} selectable />);
  expect(tabStops(screen.getByRole("grid"))).toHaveLength(1);
});

test("DataGrid arrows, Home and End move the active row", async () => {
  render(<DataGrid columns={cols} rows={rows} selectable />);
  const body = () => screen.getAllByRole("row").slice(1);
  body()[0].focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(body()[1]);
  expect(body()[1].getAttribute("tabindex")).toBe("0");
  expect(body()[0].getAttribute("tabindex")).toBe("-1");
  await userEvent.keyboard("{End}");
  expect(document.activeElement).toBe(body()[2]);
  await userEvent.keyboard("{Home}");
  expect(document.activeElement).toBe(body()[0]);
});

test("DataGrid Space toggles selection, Enter activates", async () => {
  const onSelectedChange = vi.fn();
  const onRowActivate = vi.fn();
  render(<DataGrid columns={cols} rows={rows} selectable onSelectedChange={onSelectedChange} onRowActivate={onRowActivate} />);
  screen.getAllByRole("row")[1].focus();
  await userEvent.keyboard(" ");
  expect(onSelectedChange).toHaveBeenLastCalledWith(["1"], expect.objectContaining({ source: "user" }));
  expect(onRowActivate).not.toHaveBeenCalled();
  await userEvent.keyboard("{Enter}");
  expect(onRowActivate).toHaveBeenCalledWith(rows[0]);
});

test("FilteredTable chips use the column header, not the key", () => {
  const hcols = [{ key: "ms", header: "Duration", accessor: (r: R) => r.ms }];
  render(<FilteredTable columns={hcols} rows={rows} defaultFilters={[{ id: "f", field: "ms", op: "contains", value: "1" }]} />);
  expect(screen.getByLabelText("Duration filter value")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Remove filter Duration" })).toBeTruthy();
});

test("FilteredTable menu is controllable", async () => {
  const onMenuOpenChange = vi.fn();
  render(<FilteredTable columns={cols} rows={rows} defaultFilters={[]} menuOpen={false} onMenuOpenChange={onMenuOpenChange} />);
  await userEvent.click(screen.getByRole("button", { name: /Filter/ }));
  expect(onMenuOpenChange).toHaveBeenCalledWith(true, expect.objectContaining({ source: "user" }));
  expect(screen.queryByRole("menuitem")).toBeNull();
});

test("sortable header buttons keep caps (buttons don't inherit text-transform)", () => {
  render(<DataGrid columns={cols} rows={rows} />);
  expect(screen.getByRole("button", { name: /Name/ }).className).toContain("uppercase");
});
