import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { VisuallyHidden } from "../foundations/VisuallyHidden";
import { isDemo } from "../../lib/demo";

export interface DiffRow { id: string; field: string; before: ReactNode; after: ReactNode; change: "added" | "removed" | "modified" | "unchanged" }
export interface ChangeTableProps {
  rows?: DiffRow[];
  /** Default true. */
  showUnchanged?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

export const DEFAULT_ROWS: DiffRow[] = [
  { id: "1", field: "replicas", before: "2", after: "4", change: "modified" },
  { id: "2", field: "timeout", before: "30s", after: "45s", change: "modified" },
  { id: "3", field: "retry.backoff", before: "-", after: "exponential", change: "added" },
  { id: "4", field: "feature.legacyAuth", before: "true", after: "-", change: "removed" },
  { id: "5", field: "region", before: "eu-west", after: "eu-west", change: "unchanged" },
  { id: "6", field: "log.level", before: "info", after: "debug", change: "modified" },
];

/* Literal maps: Tailwind must see every class spelled out. */
const MARKER: Record<DiffRow["change"], string> = {
  added: "bg-hz-vcs-added",
  removed: "bg-hz-vcs-deleted",
  modified: "bg-hz-vcs-modified",
  unchanged: "bg-transparent",
};
const BEFORE: Record<DiffRow["change"], string> = {
  added: "text-hz-fg-subtle",
  removed: "bg-hz-danger-tint text-hz-danger-fg line-through",
  modified: "bg-hz-danger-tint text-hz-danger-fg line-through",
  unchanged: "text-hz-fg-muted",
};
const AFTER: Record<DiffRow["change"], string> = {
  added: "bg-hz-success-tint text-hz-success-fg",
  removed: "text-hz-fg-subtle",
  modified: "bg-hz-success-tint text-hz-success-fg",
  unchanged: "text-hz-fg-muted",
};
const COLS = { gridTemplateColumns: "minmax(0,1fr) minmax(0,1.5fr) minmax(0,1.5fr)" };
const CELL = "flex min-h-hz-row min-w-0 items-center px-3 py-1 font-hz-mono text-hz-sm";

/** Three-column field / before / after diff with a coloured change marker on each row.
 *
 * @example
 * ```tsx
 * const CONFIG = [
 *   { id: "1", field: "replicas", before: "2", after: "4", change: "modified" as const },
 *   { id: "2", field: "timeout", before: "30s", after: "45s", change: "modified" as const },
 *   { id: "3", field: "retry.backoff", before: "-", after: "exponential", change: "added" as const },
 *   { id: "4", field: "feature.legacyAuth", before: "true", after: "-", change: "removed" as const },
 *   { id: "5", field: "region", before: "eu-west", after: "eu-west", change: "unchanged" as const },
 *   { id: "6", field: "log.level", before: "info", after: "debug", change: "modified" as const },
 * ];
 *
 * <ChangeTable rows={CONFIG} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/change-table.md}
 */
export function ChangeTable(props: ChangeTableProps) {
  const demo = isDemo(props, ["showUnchanged"]);
  const { rows = demo ? DEFAULT_ROWS : [], showUnchanged = true, className, ref } = props;
  const shown = showUnchanged ? rows : rows.filter((r) => r.change !== "unchanged");
  return (
    <div ref={ref} role="table" aria-label="Changes" className={cn("overflow-hidden rounded-hz-card border border-hz-line bg-hz-surface text-hz-base text-hz-fg", className)}>
      <div role="row" style={COLS} className="grid h-8 items-center bg-hz-panel hz-hairline-b hz-caps text-hz-xs text-hz-fg-subtle">
        <div role="columnheader" className="px-3">Field</div>
        <div role="columnheader" className="px-3">Before</div>
        <div role="columnheader" className="px-3">After</div>
      </div>
      {shown.map((r) => (
        <div key={r.id} role="row" style={COLS} className="relative grid items-stretch hz-hairline-b">
          <span aria-hidden="true" className={cn("absolute inset-y-0 left-0 w-0.5", MARKER[r.change])} />
          <div role="cell" className={cn(CELL, "text-hz-fg")}>
            <span className="truncate">{r.field}</span>
            <VisuallyHidden>{r.change}</VisuallyHidden>
          </div>
          <div role="cell" className={cn(CELL, BEFORE[r.change])}>{r.before}</div>
          <div role="cell" className={cn(CELL, AFTER[r.change])}>{r.after}</div>
        </div>
      ))}
    </div>
  );
}
