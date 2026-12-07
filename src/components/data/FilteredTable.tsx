import { useRef } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { Button } from "../actions/Button";
import { DropdownMenu } from "../overlays/DropdownMenu";
import { EmptyState } from "../feedback/EmptyState";
import { DEFAULT_COLUMNS, DEFAULT_RUNS, DataGrid, cellText } from "./DataGrid";
import type { Column } from "./DataGrid";
import { isDemo } from "../../lib/demo";

export interface FilterChip { id: string; field: string; op: string; value: string }
export interface FilteredTableProps<Row extends { id: string }> {
  columns?: Column<Row>[];
  rows?: Row[];
  filters?: FilterChip[];
  defaultFilters?: FilterChip[];
  onFiltersChange?: (f: FilterChip[]) => void;
  /** "+ Filter" menu open state (controlled / uncontrolled). */
  menuOpen?: boolean;
  defaultMenuOpen?: boolean;
  onMenuOpenChange?: (open: boolean) => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_FILTERS: FilterChip[] = [{ id: "f1", field: "status", op: "is", value: "failing" }];

/** A DataGrid under a filter bar: chips narrow rows by substring on their field; "+ Filter" adds a chip.
 *
 * @example
 * ```tsx
 * type Run = { id: string; name: string; status: "passing" | "failing"; owner: string };
 *
 * const RUNS: Run[] = [
 *   { id: "r1", name: "InvoiceServiceTest", status: "passing", owner: "Ada Lovelace" },
 *   { id: "r2", name: "PaymentGatewayTest", status: "failing", owner: "Grace Hopper" },
 *   { id: "r3", name: "RateTableTest", status: "failing", owner: "Alan Turing" },
 * ];
 *
 * const COLUMNS = [
 *   { key: "name", header: "Test", sortable: true, mono: true, accessor: (r: Run) => r.name },
 *   { key: "status", header: "Status", accessor: (r: Run) => r.status, render: (r: Run) => <Badge tone={r.status === "passing" ? "success" : "danger"}>{r.status}</Badge> },
 *   { key: "owner", header: "Owner", accessor: (r: Run) => r.owner },
 * ];
 *
 * <FilteredTable columns={COLUMNS} rows={RUNS} defaultFilters={[{ id: "f1", field: "status", op: "is", value: "failing" }]} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/filtered-table.md}
 */
export function FilteredTable<Row extends { id: string }>(props: FilteredTableProps<Row>) {
  const demo = isDemo(props, ["menuOpen", "defaultMenuOpen"]);
  const {
    columns: columnsProp, rows: rowsProp, filters, defaultFilters, onFiltersChange, menuOpen, defaultMenuOpen, onMenuOpenChange, className, ref,
  } = props;
  const columns = columnsProp ?? (demo ? (DEFAULT_COLUMNS as unknown as Column<Row>[]) : []);
  const rows = rowsProp ?? (demo ? (DEFAULT_RUNS as unknown as Row[]) : []);
  const [chips, setChips] = useControllable<FilterChip[]>({ value: filters, defaultValue: defaultFilters ?? (demo ? DEFAULT_FILTERS : []), onChange: onFiltersChange });
  const [open, setOpen] = useControllable<boolean>({ value: menuOpen, defaultValue: defaultMenuOpen ?? false, onChange: onMenuOpenChange });
  const next = useRef(1);
  const bar = useRef<HTMLDivElement>(null);
  const focusNew = useRef<string | undefined>(undefined);
  const label = (field: string) => {
    const h = columns.find((c) => c.key === field)?.header;
    return typeof h === "string" ? h : field;
  };

  const shown = rows.filter((row) =>
    chips.every((f) => {
      const col = columns.find((c) => c.key === f.field);
      return !f.value || !col || cellText(col, row).toLowerCase().includes(f.value.toLowerCase());
    }),
  );
  const setValue = (id: string, value: string) => setChips(chips.map((f) => (f.id === id ? { ...f, value } : f)));
  const add = (field: string) => {
    const id = `filter-${next.current++}-${field}`;
    focusNew.current = id;
    setChips([...chips, { id, field, op: "contains", value: "" }]);
  };
  // When the menu closes after adding, focus goes to the new chip's value input instead of back to "+ Filter".
  const onCloseAutoFocus = (e: Event) => {
    const id = focusNew.current;
    focusNew.current = undefined;
    const input = id ? bar.current?.querySelector<HTMLInputElement>(`[data-chip-id="${CSS.escape(id)}"] input`) : null;
    if (!input) return;
    e.preventDefault();
    input.focus();
  };

  return (
    <div ref={ref} className={cn("flex min-w-0 flex-col gap-2", className)}>
      <div ref={bar} className="flex flex-wrap items-center gap-1.5">
        {chips.map((f) => (
          <span key={f.id} data-chip-id={f.id} className="inline-flex h-6 items-center gap-1.5 rounded-full bg-hz-hover-2 pl-2.5 pr-1 text-hz-sm focus-within:shadow-hz-focus">
            <span className="text-hz-fg-muted">{label(f.field)}</span>
            <span className="text-hz-fg-subtle">{f.op}</span>
            <input
              aria-label={`${label(f.field)} filter value`}
              value={f.value}
              onChange={(e) => setValue(f.id, e.target.value)}
              placeholder="value"
              style={{ width: `${Math.max(f.value.length, 5)}ch` }}
              className="min-w-0 bg-transparent font-medium text-hz-fg outline-none placeholder:text-hz-fg-subtle"
            />
            <button
              type="button"
              aria-label={`Remove filter ${label(f.field)}`}
              onClick={() => setChips(chips.filter((c) => c.id !== f.id))}
              className="flex size-4 items-center justify-center rounded-full text-hz-fg-subtle hz-transition hover:bg-hz-hover-2 hover:text-hz-fg hz-focus-ring"
            >
              <Icons.Close aria-hidden="true" className="size-3" />
            </button>
          </span>
        ))}
        <DropdownMenu
          modal={false}
          open={open}
          onOpenChange={(o) => setOpen(o)}
          align="start"
          onCloseAutoFocus={onCloseAutoFocus}
          trigger={<Button variant="secondary" size="sm" leading={<Icons.Plus aria-hidden="true" />}>Filter</Button>}
          items={[
            { type: "label", id: "filter-by", label: "Filter by" },
            ...columns.map((c) => ({ id: c.key, label: typeof c.header === "string" ? c.header : c.key, onSelect: () => add(c.key) })),
          ]}
        />
      </div>
      <DataGrid<Row> columns={columns} rows={shown} emptyState={<EmptyState size="sm" icon={<Icons.Search />} title="No rows match these filters" description={null} actions={null} />} />
    </div>
  );
}
