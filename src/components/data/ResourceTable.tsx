import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { DataGrid } from "./DataGrid";
import type { Column } from "./DataGrid";
import { StatusDot } from "./StatusDot";
import { isDemo } from "../../lib/demo";

export interface ResourceRow { id: string; name: string; type: string; status: "ok" | "warning" | "error" | "syncing"; updated: string; size?: string }
export interface ResourceTableProps {
  rows?: ResourceRow[];
  /** Stretches to the height of the parent. */
  fill?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

export const DEFAULT_RESOURCES: ResourceRow[] = [
  { id: "a", name: "billing-api", type: "service", status: "ok", updated: "3 min ago", size: "212 MB" },
  { id: "b", name: "ledger-db", type: "database", status: "syncing", updated: "just now", size: "4.8 GB" },
  { id: "c", name: "invoice-worker", type: "worker", status: "warning", updated: "12 min ago", size: "96 MB" },
  { id: "d", name: "payment-gateway", type: "service", status: "error", updated: "27 min ago", size: "140 MB" },
  { id: "e", name: "report-exports", type: "bucket", status: "ok", updated: "1 h ago", size: "18.2 GB" },
  { id: "f", name: "audit-stream", type: "queue", status: "syncing", updated: "just now" },
  { id: "g", name: "web-console", type: "static site", status: "ok", updated: "2 h ago", size: "8 MB" },
];

const STATUS = {
  ok: { dot: "success", label: "Healthy" },
  warning: { dot: "warning", label: "Degraded" },
  error: { dot: "error", label: "Failing" },
  syncing: { dot: "syncing", label: "Syncing" },
} as const;

const COLUMNS: Column<ResourceRow>[] = [
  { key: "name", header: "Name", mono: true, sortable: true, minWidth: 160, accessor: (r) => r.name },
  { key: "type", header: "Type", width: 110, accessor: (r) => r.type },
  { key: "status", header: "Status", width: 120, accessor: (r) => STATUS[r.status].label, render: (r) => <StatusDot status={STATUS[r.status].dot} label={STATUS[r.status].label} /> },
  { key: "updated", header: "Updated", width: 110, accessor: (r) => r.updated },
  { key: "size", header: "Size", align: "right", mono: true, width: 90, accessor: (r) => r.size ?? "-" },
];

/* The shimmer sweeps across a syncing row once, as the row appears. */
const SYNCING_ROW = "relative overflow-hidden after:pointer-events-none after:absolute after:inset-0 after:hz-animate-shimmer after:[animation-iteration-count:1]";

/** Compact resource listing: syncing rows pulse their status dot and shimmer once.
 *
 * @example
 * ```tsx
 * const RESOURCES = [
 *   { id: "a", name: "billing-api", type: "service", status: "ok" as const, updated: "3 min ago", size: "212 MB" },
 *   { id: "b", name: "ledger-db", type: "database", status: "syncing" as const, updated: "just now", size: "4.8 GB" },
 *   { id: "c", name: "invoice-worker", type: "worker", status: "warning" as const, updated: "12 min ago", size: "96 MB" },
 *   { id: "d", name: "payment-gateway", type: "service", status: "error" as const, updated: "27 min ago", size: "140 MB" },
 *   { id: "e", name: "report-exports", type: "bucket", status: "ok" as const, updated: "1 h ago", size: "18.2 GB" },
 *   { id: "f", name: "audit-stream", type: "queue", status: "syncing" as const, updated: "just now" },
 *   { id: "g", name: "web-console", type: "static site", status: "ok" as const, updated: "2 h ago", size: "8 MB" },
 * ];
 *
 * <ResourceTable rows={RESOURCES} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/resource-table.md}
 */
export function ResourceTable(props: ResourceTableProps) {
  const demo = isDemo(props);
  const { rows = demo ? DEFAULT_RESOURCES : [], fill, className, ref } = props;
  return (
    <DataGrid<ResourceRow>
      ref={ref}
      aria-label="Resources"
      columns={COLUMNS}
      rows={rows}
      density="compact"
      className={cn(fill && "h-full", className)}
      rowClassName={(r) => (r.status === "syncing" ? SYNCING_ROW : undefined)}
    />
  );
}
