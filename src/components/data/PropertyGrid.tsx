import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import { Collapsible } from "../overlays/Collapsible";
import { InlineEdit } from "../inputs/InlineEdit";
import { isDemo } from "../../lib/demo";

export interface PropertyRow { key: string; value: ReactNode; mono?: boolean; editable?: boolean; group?: string }
export interface PropertyGridProps {
  rows?: PropertyRow[];
  /** Called when an editable value is committed. */
  onValueChange?: (key: string, v: string) => void;
  /** Group headers toggle their rows. */
  collapsibleGroups?: boolean;
  /** Names of the open groups (controlled / uncontrolled). Uncontrolled default: every group open. */
  openGroups?: string[];
  defaultOpenGroups?: string[];
  onOpenGroupsChange?: (names: string[]) => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

export const DEFAULT_ROWS: PropertyRow[] = [
  { key: "Name", value: "billing-service", group: "General", editable: true },
  { key: "Type", value: "Web service", group: "General" },
  { key: "Visibility", value: "Internal", group: "General" },
  { key: "Heap", value: "2.4 GB", mono: true, group: "Runtime" },
  { key: "Threads", value: "128", mono: true, group: "Runtime" },
  { key: "GC", value: "Concurrent", group: "Runtime" },
];

function Row({ row, onValueChange }: { row: PropertyRow; onValueChange?: (key: string, v: string) => void }) {
  const editable = row.editable && typeof row.value === "string";
  return (
    <div role="row" className="flex h-hz-row items-center gap-3 px-2 text-hz-base hz-hairline-b">
      <div role="rowheader" className="w-2/5 shrink-0 truncate text-hz-fg-muted">{row.key}</div>
      <div role="cell" className={cn("min-w-0 flex-1 truncate text-hz-fg", row.mono && "font-hz-mono hz-tabular")}>
        {editable ? (
          <InlineEdit defaultValue={row.value as string} onValueChange={(v) => onValueChange?.(row.key, v)} className={cn("-ml-1.5 text-hz-base", row.mono && "font-hz-mono")} />
        ) : row.value}
      </div>
    </div>
  );
}

/** Two-column key/value list with optional collapsible groups and inline-editable values.
 *
 * @example
 * ```tsx
 * const SERVICE = [
 *   { key: "Name", value: "billing-service", group: "General", editable: true },
 *   { key: "Type", value: "Web service", group: "General" },
 *   { key: "Visibility", value: "Internal", group: "General" },
 *   { key: "Heap", value: "2.4 GB", mono: true, group: "Runtime" },
 *   { key: "Threads", value: "128", mono: true, group: "Runtime" },
 *   { key: "GC", value: "Concurrent", group: "Runtime" },
 * ];
 *
 * <PropertyGrid rows={SERVICE} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/property-grid.md}
 */
export function PropertyGrid(props: PropertyGridProps) {
  const demo = isDemo(props, ["collapsibleGroups"]);
  const {
    rows = demo ? DEFAULT_ROWS : [], onValueChange, collapsibleGroups, openGroups, defaultOpenGroups, onOpenGroupsChange, className, ref,
  } = props;
  // `undefined` means "every group", so groups that appear later start open too.
  const [openState, setOpenState] = useControllable<string[] | undefined>({ value: openGroups, defaultValue: defaultOpenGroups, onChange: (v) => v && onOpenGroupsChange?.(v) });
  const groups: Array<{ name?: string; rows: PropertyRow[] }> = [];
  for (const r of rows) {
    const g = groups.find((x) => x.name === r.group);
    if (g) g.rows.push(r); else groups.push({ name: r.group, rows: [r] });
  }
  const isOpen = (name: string) => openState === undefined || openState.includes(name);
  const setGroup = (name: string, want: boolean) => {
    const base = openState ?? groups.flatMap((g) => (g.name ? [g.name] : []));
    setOpenState(want ? [...base.filter((n) => n !== name), name] : base.filter((n) => n !== name));
  };
  return (
    <div ref={ref} role="table" className={cn("flex flex-col text-hz-fg", className)}>
      {groups.map((g, i) => {
        const body = g.rows.map((r) => <Row key={r.key} row={r} onValueChange={onValueChange} />);
        if (!g.name) return <div key={`g${i}`} role="rowgroup">{body}</div>;
        if (!collapsibleGroups) {
          return (
            <div key={g.name} role="rowgroup">
              <div role="row" className="flex h-hz-row items-center px-2 hz-caps text-hz-xs text-hz-fg-subtle hz-hairline-b"><div role="columnheader">{g.name}</div></div>
              {body}
            </div>
          );
        }
        return (
          <Collapsible
            key={g.name}
            variant="caps"
            role="rowgroup"
            title={g.name}
            open={isOpen(g.name)}
            onOpenChange={(want) => setGroup(g.name!, want)}
            wrapTrigger={(trigger) => <div role="row"><div role="columnheader">{trigger}</div></div>}
          >
            {body}
          </Collapsible>
        );
      })}
    </div>
  );
}
