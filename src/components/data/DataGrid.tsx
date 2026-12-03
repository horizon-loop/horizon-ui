import { useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent, ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { formatDuration } from "../../lib/formatDuration";
import { setRefs } from "../../lib/setRefs";
import { useRoving } from "../../lib/useRoving";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { Checkbox } from "../inputs/Checkbox";
import { VisuallyHidden } from "../foundations/VisuallyHidden";
import { Avatar } from "./Avatar";
import { Badge } from "./Badge";
import { Skeleton } from "../feedback/Skeleton";
import { EmptyState } from "../feedback/EmptyState";
import { isDemo } from "../../lib/demo";

export interface Column<Row> {
  key: string;
  header: ReactNode;
  width?: number;
  minWidth?: number;
  align?: "left" | "right" | "center";
  sortable?: boolean;
  mono?: boolean;
  render?: (row: Row) => ReactNode;
  accessor?: (row: Row) => string | number;
}
export type SortState = { key: string; dir: "asc" | "desc" } | null;

export interface DataGridProps<Row extends { id: string }> {
  /** Defaults to the demo test-run columns. */
  columns?: Column<Row>[];
  /** Defaults to 12 demo test runs. */
  rows?: Row[];
  sort?: SortState;
  defaultSort?: SortState;
  onSortChange?: (s: SortState) => void;
  selectable?: boolean;
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  resizableColumns?: boolean;
  /** Default true. */
  stickyHeader?: boolean;
  /** Row height: comfortable = list row, compact = dense row. Default comfortable. */
  density?: "compact" | "comfortable";
  maxHeight?: number | string;
  loading?: boolean;
  /** Shown when there are no rows. Default: a compact "No results" EmptyState. */
  emptyState?: ReactNode;
  onRowActivate?: (row: Row) => void;
  /** Extra classes per row (used by ResourceTable for syncing rows). */
  rowClassName?: (row: Row) => string | undefined;
  className?: string;
  "aria-label"?: string;
  /** Ref to the grid root. */
  ref?: Ref<HTMLDivElement>;
}

export interface TestRun { id: string; name: string; status: "passing" | "failing" | "running" | "flaky"; ms: number; owner: string; updated: string }

export const DEFAULT_RUNS: TestRun[] = [
  { id: "r1", name: "InvoiceServiceTest", status: "passing", ms: 1240, owner: "Ada Lovelace", updated: "2 min ago" },
  { id: "r2", name: "PaymentGatewayTest", status: "failing", ms: 3870, owner: "Grace Hopper", updated: "4 min ago" },
  { id: "r3", name: "LedgerMigrationTest", status: "running", ms: 920, owner: "Alan Turing", updated: "just now" },
  { id: "r4", name: "AuthTokenRefreshTest", status: "passing", ms: 410, owner: "Edsger Dijkstra", updated: "11 min ago" },
  { id: "r5", name: "WebhookRetryTest", status: "flaky", ms: 2210, owner: "Barbara Liskov", updated: "18 min ago" },
  { id: "r6", name: "CurrencyRoundingTest", status: "passing", ms: 160, owner: "Donald Knuth", updated: "26 min ago" },
  { id: "r7", name: "ReportExportTest", status: "passing", ms: 5120, owner: "Ada Lovelace", updated: "41 min ago" },
  { id: "r8", name: "RateLimiterTest", status: "failing", ms: 780, owner: "Grace Hopper", updated: "1 h ago" },
  { id: "r9", name: "SchemaValidationTest", status: "passing", ms: 95, owner: "Alan Turing", updated: "1 h ago" },
  { id: "r10", name: "CacheEvictionTest", status: "passing", ms: 1480, owner: "Edsger Dijkstra", updated: "2 h ago" },
  { id: "r11", name: "NotificationQueueTest", status: "flaky", ms: 3340, owner: "Barbara Liskov", updated: "3 h ago" },
  { id: "r12", name: "AuditTrailTest", status: "passing", ms: 640, owner: "Donald Knuth", updated: "5 h ago" },
];

const STATUS_TONE = { passing: "success", failing: "danger", running: "accent", flaky: "warning" } as const;

export const DEFAULT_COLUMNS: Column<TestRun>[] = [
  { key: "name", header: "Test", sortable: true, mono: true, minWidth: 180, accessor: (r) => r.name },
  { key: "status", header: "Status", sortable: true, width: 110, accessor: (r) => r.status, render: (r) => <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge> },
  { key: "ms", header: "Duration", sortable: true, align: "right", mono: true, width: 120, accessor: (r) => r.ms, render: (r) => formatDuration(r.ms) },
  { key: "owner", header: "Owner", sortable: true, minWidth: 150, accessor: (r) => r.owner, render: (r) => (
    <span className="flex min-w-0 items-center gap-2"><Avatar name={r.owner} size={20} /><span className="truncate">{r.owner}</span></span>
  ) },
  { key: "updated", header: "Updated", width: 110, accessor: (r) => r.updated },
];

const ALIGN = { left: "justify-start text-left", right: "justify-end text-right", center: "justify-center text-center" } as const;
const SKELETON_W = ["66%", "50%", "75%", "33%", "50%"] as const;
const ROW_H = { comfortable: "h-hz-list-row", compact: "h-hz-row" } as const;
const MIN_RESIZE = 60;
const KEY_STEP = 8;
const SELECT_COL = 40;

const cellValue = <Row,>(c: Column<Row>, row: Row) => (c.accessor ? c.accessor(row) : (row as Record<string, unknown>)[c.key] as string | number | undefined);
/** Text a column shows for a row: used by sorting and by FilteredTable. */
export const cellText = <Row,>(c: Column<Row>, row: Row) => String(cellValue(c, row) ?? "");

function compare(a: unknown, b: unknown) {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a ?? "").localeCompare(String(b ?? ""), undefined, { numeric: true });
}

/** Data grid with sortable headers, row selection, resizable columns, a sticky header and loading rows.
 *
 * @example
 * ```tsx
 * type Run = { id: string; name: string; status: "passing" | "failing" | "running" | "flaky"; ms: number; owner: string; updated: string };
 *
 * const TONE = { passing: "success", failing: "danger", running: "accent", flaky: "warning" } as const;
 *
 * const fmt = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${ms} ms`);
 *
 * const COLUMNS = [
 *   { key: "name", header: "Test", sortable: true, mono: true, minWidth: 180, accessor: (r: Run) => r.name },
 *   { key: "status", header: "Status", sortable: true, width: 110, accessor: (r: Run) => r.status, render: (r: Run) => <Badge tone={TONE[r.status]}>{r.status}</Badge> },
 *   { key: "ms", header: "Duration", sortable: true, align: "right" as const, mono: true, width: 120, accessor: (r: Run) => r.ms, render: (r: Run) => fmt(r.ms) },
 *   { key: "owner", header: "Owner", sortable: true, minWidth: 150, accessor: (r: Run) => r.owner, render: (r: Run) => (
 *     <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}><Avatar name={r.owner} size={20} /><span className="truncate">{r.owner}</span></span>
 *   ) },
 *   { key: "updated", header: "Updated", width: 110, accessor: (r: Run) => r.updated },
 * ];
 *
 * <DataGrid aria-label="Test runs" columns={COLUMNS} rows={[]} emptyState="No test runs yet" />
 * ```
 * @see {@link https://horizonui.dev/docs/components/data-grid.md}
 */
export function DataGrid<Row extends { id: string }>(props: DataGridProps<Row>) {
  const demo = isDemo(props, ["selectable", "resizableColumns", "stickyHeader", "maxHeight"]);
  const {
    columns: columnsProp, rows: rowsProp,
    sort, defaultSort, onSortChange,
    selectable, selected, defaultSelected, onSelectedChange,
    resizableColumns, stickyHeader = true, density = "comfortable", maxHeight,
    loading, emptyState = <EmptyState size="sm" icon={<Icons.Search />} title="No results" description={null} actions={null} />, onRowActivate, rowClassName, className, "aria-label": ariaLabel, ref,
  } = props;
  const columns = columnsProp ?? (demo ? (DEFAULT_COLUMNS as unknown as Column<Row>[]) : []);
  const rows = rowsProp ?? (demo ? (DEFAULT_RUNS as unknown as Row[]) : []);
  const [sortState, setSort] = useControllable<SortState>({ value: sort, defaultValue: defaultSort ?? null, onChange: onSortChange });
  const [sel, setSel] = useControllable<string[]>({ value: selected, defaultValue: defaultSelected ?? [], onChange: onSelectedChange });
  const [widths, setWidths] = useState<Record<string, number>>({});
  const rootRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ key: string; x: number; w: number } | null>(null);

  const sorted = useMemo(() => {
    const col = sortState && columns.find((c) => c.key === sortState.key);
    if (!sortState || !col) return rows;
    const sign = sortState.dir === "asc" ? 1 : -1;
    return rows.map((r, i) => [r, i] as const).sort(([a, i], [b, j]) => sign * compare(cellValue(col, a), cellValue(col, b)) || i - j).map(([r]) => r);
  }, [rows, columns, sortState]);

  const template = [
    ...(selectable ? [`${SELECT_COL}px`] : []),
    ...columns.map((c) => {
      const w = widths[c.key] ?? c.width;
      return w !== undefined ? `${w}px` : `minmax(${Math.max(MIN_RESIZE, c.minWidth ?? MIN_RESIZE)}px, 1fr)`;
    }),
  ].join(" ");
  const minTotal = (selectable ? SELECT_COL : 0) + columns.reduce((n, c) => n + (widths[c.key] ?? c.width ?? Math.max(MIN_RESIZE, c.minWidth ?? MIN_RESIZE)), 0);
  const rowStyle = { gridTemplateColumns: template, minWidth: minTotal };

  const toggleSort = (key: string) => {
    if (sortState?.key !== key) setSort({ key, dir: "asc" });
    else if (sortState.dir === "asc") setSort({ key, dir: "desc" });
    else setSort(null);
  };
  const allIds = rows.map((r) => r.id);
  const picked = allIds.filter((id) => sel.includes(id));
  const allState = picked.length === 0 ? false : picked.length === allIds.length ? true : "indeterminate";
  const toggleRow = (id: string) => setSel(sel.includes(id) ? sel.filter((s) => s !== id) : [...sel, id]);

  const startResize = (e: PointerEvent<HTMLDivElement>, c: Column<Row>) => {
    const measured = e.currentTarget.parentElement?.getBoundingClientRect().width;
    drag.current = { key: c.key, x: e.clientX, w: widths[c.key] ?? (measured || c.width || 120) };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const moveResize = (e: PointerEvent<HTMLDivElement>, c: Column<Row>) => {
    const d = drag.current;
    if (d?.key !== c.key) return;
    setWidths((w) => ({ ...w, [c.key]: Math.max(MIN_RESIZE, c.minWidth ?? 0, d.w + e.clientX - d.x) }));
  };
  const keyResize = (e: KeyboardEvent<HTMLDivElement>, c: Column<Row>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const measured = e.currentTarget.parentElement?.getBoundingClientRect().width;
    const now = widths[c.key] ?? (measured || c.width || 120);
    setWidths((w) => ({ ...w, [c.key]: Math.max(MIN_RESIZE, c.minWidth ?? 0, now + (e.key === "ArrowRight" ? KEY_STEP : -KEY_STEP)) }));
  };

  const roving = useRoving({ ids: sorted.map((r) => r.id), containerRef: rootRef, attr: "data-row-id" });
  const rowKeys = (e: KeyboardEvent<HTMLDivElement>, row: Row) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter") { e.preventDefault(); onRowActivate?.(row); return; }
    if (e.key === " ") { e.preventDefault(); if (selectable) toggleRow(row.id); return; }
    roving.onKeyDown(e);
  };
  const tabbableId = roving.tabId;

  const cellBase = "flex min-w-0 items-center px-3";
  return (
    <div
      ref={setRefs(rootRef, ref)}
      role="grid"
      aria-label={ariaLabel}
      aria-busy={loading || undefined}
      aria-rowcount={rows.length + 1}
      style={{ maxHeight }}
      className={cn("relative overflow-auto rounded-hz-card border border-hz-line bg-hz-surface text-hz-base text-hz-fg hz-scrollbar", className)}
    >
      <div
        role="row"
        style={rowStyle}
        className={cn("grid h-8 items-center bg-hz-panel/90 backdrop-blur-sm hz-hairline-b", stickyHeader ? "sticky top-0 z-10" : "relative")}
      >
        {selectable && (
          <div role="columnheader" className="flex items-center justify-center">
            <Checkbox
              checked={allState}
              onCheckedChange={() => setSel(allState === true ? [] : allIds)}
              disabled={loading || rows.length === 0}
              className="gap-0"
            >
              <VisuallyHidden>Select all rows</VisuallyHidden>
            </Checkbox>
          </div>
        )}
        {columns.map((c) => {
          const active = sortState?.key === c.key;
          const label = typeof c.header === "string" ? c.header : c.key;
          return (
            <div
              key={c.key}
              role="columnheader"
              aria-sort={c.sortable ? (active ? (sortState.dir === "asc" ? "ascending" : "descending") : "none") : undefined}
              className={cn("relative flex h-full min-w-0 items-center px-3 hz-caps text-hz-xs text-hz-fg-subtle", ALIGN[c.align ?? "left"])}
            >
              {c.sortable ? (
                <button
                  type="button"
                  onClick={() => toggleSort(c.key)}
                  className={cn("group/h -mx-1.5 flex min-w-0 items-center gap-1 rounded-hz-chip px-1.5 py-0.5 uppercase hz-transition hz-focus-ring hover:text-hz-fg", active && "text-hz-fg")}
                >
                  <span className="truncate">{c.header}</span>
                  <Icons.ArrowUp
                    aria-hidden="true"
                    className={cn("size-3 shrink-0 hz-transition", active ? "opacity-100" : "opacity-0 group-hover/h:opacity-60", active && sortState.dir === "desc" && "rotate-180")}
                  />
                </button>
              ) : (
                <span className="truncate">{c.header}</span>
              )}
              {resizableColumns && (
                <div
                  role="separator"
                  aria-orientation="vertical"
                  aria-label={`Resize ${label}`}
                  aria-valuenow={widths[c.key] ?? c.width ?? 120}
                  aria-valuemin={MIN_RESIZE}
                  tabIndex={0}
                  onPointerDown={(e) => startResize(e, c)}
                  onPointerMove={(e) => moveResize(e, c)}
                  onPointerUp={() => { drag.current = null; }}
                  onPointerCancel={() => { drag.current = null; }}
                  onKeyDown={(e) => keyResize(e, c)}
                  className="absolute inset-y-1 right-0 flex w-2 cursor-col-resize touch-none justify-center rounded-hz-chip hz-focus-ring after:w-px after:bg-hz-line-strong hover:bg-hz-hover"
                />
              )}
            </div>
          );
        })}
      </div>

      {loading
        ? Array.from({ length: 6 }, (_, i) => (
            <div key={i} data-skeleton-row aria-hidden="true" style={rowStyle} className={cn("grid items-center hz-hairline-b", ROW_H[density])}>
              {selectable && <div />}
              {columns.map((c, j) => (
                <div key={c.key} className={cn(cellBase, ALIGN[c.align ?? "left"])}>
                  <Skeleton height={10} width={SKELETON_W[(i + j) % SKELETON_W.length]} />
                </div>
              ))}
            </div>
          ))
        : sorted.length === 0
          ? (
            <div role="row" className="flex">
              <div role="gridcell" className="flex min-h-hz-list-row flex-1 items-center justify-center px-3 py-6 text-hz-sm text-hz-fg-muted">{emptyState}</div>
            </div>
          )
          : sorted.map((row) => {
              const on = sel.includes(row.id);
              return (
                <div
                  key={row.id}
                  role="row"
                  data-row
                  data-row-id={row.id}
                  tabIndex={row.id === tabbableId ? 0 : -1}
                  onFocus={(e) => { if (e.target === e.currentTarget) roving.onItemFocus(row.id); }}
                  aria-selected={selectable ? on : undefined}
                  onClick={() => onRowActivate?.(row)}
                  onKeyDown={(e) => rowKeys(e, row)}
                  style={rowStyle}
                  className={cn(
                    "grid items-center hz-hairline-b hz-animate-fade-in hz-transition hz-focus-ring",
                    ROW_H[density],
                    onRowActivate && "cursor-default",
                    on ? "bg-hz-selected" : "hover:bg-hz-hover",
                    rowClassName?.(row),
                  )}
                >
                  {selectable && (
                    <div role="gridcell" onClick={(e) => e.stopPropagation()} className="flex items-center justify-center">
                      <Checkbox checked={on} tabIndex={-1} onCheckedChange={() => { roving.onItemFocus(row.id); toggleRow(row.id); }} className="gap-0">
                        <VisuallyHidden>{`Select ${cellText(columns[0], row) || "row"}`}</VisuallyHidden>
                      </Checkbox>
                    </div>
                  )}
                  {columns.map((c) => (
                    <div
                      key={c.key}
                      role="gridcell"
                      className={cn(cellBase, ALIGN[c.align ?? "left"], (c.mono || c.align === "right") && "hz-tabular", c.mono && "font-hz-mono text-hz-sm", !c.mono && c.align !== "right" && "truncate")}
                    >
                      {c.render ? c.render(row) : <span className="truncate">{cellText(c, row)}</span>}
                    </div>
                  ))}
                </div>
              );
            })}
    </div>
  );
}
