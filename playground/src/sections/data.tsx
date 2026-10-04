import { DataGrid, ResourceTable, FilteredTable, ChangeTable, Card, Stat, Sparkline, PropertyGrid, Timeline, Tree, TrackList, Button, Avatar, AvatarStack, Badge, Counter, DeltaPill, HorizonProvider, Icons, Inline, ResourceChip, Stack, StatusDot, StatusPill, Tag, Tooltip, IconButton } from "@horizonloop/ui";
import type { BadgeProps, TagProps } from "@horizonloop/ui";
import { useEffect, useRef } from "react";
import { RUNS, RUN_COLUMNS, TRACKS } from "../demo";
import { Specimen } from "../Section";
import type { SectionDef } from "./registry";

const TONES: NonNullable<BadgeProps["tone"]>[] = ["neutral", "accent", "success", "warning", "danger", "info", "ai"];
const VARIANTS: NonNullable<BadgeProps["variant"]>[] = ["solid", "soft", "outline"];
const CATS: NonNullable<TagProps["color"]>[] = ["cat-1", "cat-2", "cat-3", "cat-4", "cat-5", "cat-6", "cat-7", "cat-8"];
const PEOPLE = [{ name: "Ada Lovelace" }, { name: "Grace Hopper" }, { name: "Alan Turing" }, { name: "Edsger Dijkstra" }, { name: "Barbara Liskov" }, { name: "Donald Knuth" }];

function Badges() {
  return (
    <Stack gap={3}>
      {VARIANTS.map((v) => (
        <Inline key={v} gap={2} wrap>
          {TONES.map((t) => <Badge key={t} tone={t} variant={v}>{t === "ai" ? "Apollo" : t}</Badge>)}
        </Inline>
      ))}
      <Inline gap={2} wrap>
        {TONES.map((t) => <Badge key={t} tone={t} size="sm" icon={<Icons.Circle />}>{t}</Badge>)}
      </Inline>
    </Stack>
  );
}

function Labels() {
  return (
    <Stack gap={3}>
      <Inline gap={2} wrap>
        <Tag>frontend</Tag>
        <Tag onRemove={() => {}}>infra</Tag>
        <Tag icon={<Icons.GitBranch />}>release</Tag>
        {CATS.map((c) => <Tag key={c} color={c} onRemove={() => {}}>{c}</Tag>)}
      </Inline>
      <Inline gap={2} wrap>
        <ResourceChip />
        <ResourceChip name="billing-api" color="cat-4" onClick={() => {}} />
        <ResourceChip name="web-console" color="cat-6" />
        <ResourceChip name="data pipeline" monogram="DP" color="cat-1" />
        <ResourceChip name="legacy-api" color="cat-3" onClick={() => {}} disabled />
      </Inline>
      <Inline gap={3} wrap>
        <Counter />
        <Counter count={12} tone="accent" />
        <Counter count={7} tone="danger" />
        <Counter count={250} />
        <DeltaPill />
        <DeltaPill value="342ms" delta={-8.1} />
        <DeltaPill value="98%" delta={0.4} tone="ai" />
        <DeltaPill value="4" delta={0} />
      </Inline>
      <Inline gap={4} wrap>
        <StatusDot label="Running" />
        <StatusDot status="success" label="Deployed" />
        <StatusDot status="warning" label="Slow" />
        <StatusDot status="error" label="Failed" />
        <StatusDot status="ai" label="Apollo" />
        <StatusDot status="syncing" label="Syncing" />
        <StatusDot status="idle" label="Idle" />
      </Inline>
      <Inline gap={3} wrap>
        <StatusPill />
        <StatusPill status="syncing" label="Offline" detail="4 queued" />
        <StatusPill status="warning" label="Slow network" />
        <StatusPill status="error" label="Sync error" />
        <StatusPill status="ai" label="Apollo" detail="acting" />
        <StatusPill status="idle" label="Idle" />
      </Inline>
    </Stack>
  );
}

function Avatars() {
  return (
    <Stack gap={4}>
      <Inline gap={3} wrap>
        {([16, 20, 24, 32, 40] as const).map((s) => <Avatar key={s} size={s} name={PEOPLE[s % 6].name} status="online" />)}
      </Inline>
      <Inline gap={3} wrap>
        {PEOPLE.map((p) => <Avatar key={p.name} name={p.name} size={32} />)}
        <Avatar bot name="Apollo" size={32} status="online" />
        <Avatar name="Alan Turing" size={32} status="busy" />
        <Avatar name="Grace Hopper" size={32} status="away" />
        <Avatar name="Ada Lovelace" size={32} status="offline" />
      </Inline>
      <Inline gap={4} wrap>
        <AvatarStack />
        <AvatarStack people={PEOPLE} max={4} size={32} />
        <AvatarStack people={PEOPLE.slice(0, 2)} size={20} />
      </Inline>
    </Stack>
  );
}

function Tips() {
  return (
    <Stack gap={4}>
      <div className="flex h-24 items-end gap-6 pl-2">
        <Tooltip defaultOpen />
        <Tooltip defaultOpen content="Rerun failed" side="right">
          <IconButton tooltip={false} icon={<Icons.Rerun />} label="Rerun failed" />
        </Tooltip>
      </div>
    </Stack>
  );
}

const CARD_BODY = <p className="text-hz-md text-hz-fg-muted">All 42 checks passed. Ready to deploy.</p>;

function Cards() {
  return (
    <Stack gap={4}>
      <div className="grid grid-cols-3 gap-4">
        {([0, 1, 2, 3, 4] as const).map((e) => <Card key={e} elevation={e} title={`Elevation ${e}`} description="Hairline at 0, shadow above">{CARD_BODY}</Card>)}
        <Card interactive title="Interactive" description="Hover lifts one level">{CARD_BODY}</Card>
        <Card interactive title="With actions" description="The title is the button" actions={<Button size="sm" variant="ghost">Details</Button>}>{CARD_BODY}</Card>
        <Card interactive disabled title="Disabled" description="Dimmed, not focusable">{CARD_BODY}</Card>
      </div>
      <div className="grid grid-cols-3 gap-4">
        <Card title="Deploy" description="3 of 8 regions" actions={<Button size="sm" variant="ghost">Details</Button>} footer="Started 4m ago by Apollo">
          <Timeline items={[{ id: "a", title: "Build", status: "done" }, { id: "b", title: "Deploy", status: "active" }]} />
        </Card>
        <Card padding="lg" title={null} description={null}><Stat label="p95 latency" value="182" unit="ms" delta={-4.2} spark={[22, 21, 23, 20, 19, 21, 18, 17, 18, 16, 15, 14]} /></Card>
        <Card padding="sm" title={null} description={null}><Stat label="Requests" value="1.2M" delta={12.4} /></Card>
      </div>
      <div className="grid grid-cols-4 gap-4">
        <Card title={null} description={null}><Stat /></Card>
        <Card title={null} description={null}><Stat label="Errors" value="37" delta={-18} tone="danger" /></Card>
        <Card title={null} description={null}><Stat label="Apollo runs" value="512" delta={22.5} spark={[3, 5, 4, 8, 7, 11, 10, 14, 13, 17, 16, 21, 20, 24, 23, 28]} /></Card>
        <Card title={null} description={null}><Stat label="Queue" value="4" delta={0} tone="neutral" /></Card>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Sparkline />
        <Sparkline tone="success" />
        <Sparkline tone="danger" area={false} />
        <Sparkline tone="ai" width={160} height={40} />
        <Sparkline tone="neutral" animate={false} />
      </div>
    </Stack>
  );
}

function Grid() {
  return (
    <div className="grid grid-cols-2 gap-6">
      <PropertyGrid collapsibleGroups />
      <PropertyGrid rows={[{ key: "Branch", value: "main", mono: true }, { key: "Commit", value: "9f3c2a1", mono: true, editable: true }, { key: "Author", value: "Ada Lovelace" }]} />
    </div>
  );
}

/** Pins the glide highlight on a row for static screenshots by sending the row a pointer move on mount and again after expand animations end. */
function Hovered({ row, children }: { row: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const hover = () => {
      const el = [...root.querySelectorAll("[data-glide-row]")].find((n) => n.textContent?.includes(row));
      el?.dispatchEvent(new PointerEvent("pointermove", { bubbles: true }));
    };
    hover();
    root.addEventListener("animationend", hover);
    return () => root.removeEventListener("animationend", hover);
  }, [row]);
  return (
    <div ref={ref} data-pin-glide="">
      <style>{"[data-pin-glide] [data-glide-highlight]{transition:none !important}"}</style>
      {children}
    </div>
  );
}

const TREE_NODES = [
  { id: "app", label: "app", kind: "module" as const, children: [
    { id: "app/src", label: "src", kind: "folder" as const, children: [
      { id: "app/src/Main.kt", label: "Main.kt", kind: "kotlin" as const, status: "modified" as const, meta: "M" },
      { id: "app/src/Router.kt", label: "Router.kt", kind: "kotlin" as const, status: "added" as const, meta: "A" },
      { id: "app/src/Old.kt", label: "Old.kt", kind: "kotlin" as const, status: "deleted" as const, meta: "D" },
      { id: "app/src/Merge.kt", label: "Merge.kt", kind: "kotlin" as const, status: "conflict" as const, meta: "C" },
      { id: "app/src/locked.kt", label: "locked.kt", kind: "kotlin" as const, disabled: true },
    ] },
    { id: "app/dist", label: "dist", kind: "folder" as const, status: "ignored" as const, children: [] },
    { id: "app/README.md", label: "README.md", kind: "md" as const },
  ] },
];

function Trees() {
  return (
    <div className="grid grid-cols-3 gap-6">
      <div>
        <p className="mb-2 text-hz-xs text-hz-fg-subtle">Default, focused selection</p>
        <Tree />
      </div>
      <div>
        <p className="mb-2 text-hz-xs text-hz-fg-subtle">VCS colours, hover glide on Router.kt</p>
        <Hovered row="Router.kt"><Tree nodes={TREE_NODES} defaultExpanded={["app", "app/src"]} defaultSelected="app/src/Main.kt" aria-label="VCS" /></Hovered>
      </div>
      <div>
        <p className="mb-2 text-hz-xs text-hz-fg-subtle">Unfocused selection</p>
        <Tree nodes={TREE_NODES} defaultExpanded={["app", "app/src"]} defaultSelected="app/src/Main.kt" focused={false} aria-label="Unfocused" />
      </div>
    </div>
  );
}

function GlideLists() {
  return (
    <div className="grid grid-cols-2 gap-6">
      <Hovered row="web-console"><TrackList items={TRACKS} defaultValue="kotlin-service" /></Hovered>
      <TrackList dense defaultValue="billing-api" items={[
        { id: "a", label: "Open project", trailing: "Cmd O" }, { id: "b", label: "Recent", description: "6 items" },
        { id: "c", label: "Disabled row", disabled: true }, { id: "billing-api", label: "billing-api", description: "~/work/billing-api" },
      ]} />
    </div>
  );
}

function Grids() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="mb-2 text-hz-xs text-hz-fg-subtle">Sorted by duration, partial selection, resizable</p>
        <DataGrid columns={RUN_COLUMNS} rows={RUNS} selectable resizableColumns maxHeight={300} defaultSort={{ key: "ms", dir: "desc" }} defaultSelected={["r2", "r5"]} />
      </div>
      <div className="grid grid-cols-2 gap-6">
        <div>
          <p className="mb-2 text-hz-xs text-hz-fg-subtle">Loading</p>
          <DataGrid columns={RUN_COLUMNS} rows={RUNS} selectable loading density="compact" />
        </div>
        <div>
          <p className="mb-2 text-hz-xs text-hz-fg-subtle">Empty</p>
          <DataGrid columns={RUN_COLUMNS} rows={[]} emptyState="No test runs yet" />
        </div>
      </div>
    </div>
  );
}

function Records() {
  return (
    <div className="max-w-3xl">
      <p className="mb-2 text-hz-xs text-hz-fg-subtle">Two rows syncing: pulsing dot, one shimmer</p>
      <ResourceTable />
    </div>
  );
}

function FilterTables({ menu }: { menu: boolean }) {
  return (
    <div className="flex flex-col gap-6">
      <div style={{ minHeight: 300 }}>
        <p className="mb-2 text-hz-xs text-hz-fg-subtle">{menu ? "Chip applied, menu open" : "Chip applied"}</p>
        <FilteredTable columns={RUN_COLUMNS} rows={RUNS} defaultFilters={[{ id: "f1", field: "status", op: "is", value: "failing" }]} menuOpen={menu} onMenuOpenChange={() => {}} />
      </div>
      <div>
        <p className="mb-2 text-hz-xs text-hz-fg-subtle">Two chips, no match</p>
        <FilteredTable columns={RUN_COLUMNS} rows={RUNS} defaultFilters={[
          { id: "a", field: "status", op: "is", value: "passing" },
          { id: "b", field: "owner", op: "contains", value: "zzz" },
        ]} />
      </div>
    </div>
  );
}

function DiffTables() {
  return (
    <div className="grid grid-cols-2 gap-6">
      <ChangeTable />
      <ChangeTable showUnchanged={false} />
    </div>
  );
}

const both = (node: React.ReactNode) => (
  <>
    <Specimen label="Light" wide>
      <HorizonProvider theme="light" className="rounded-hz-card p-4">{node}</HorizonProvider>
    </Specimen>
    <Specimen label="Dark" wide>
      <HorizonProvider theme="dark" className="rounded-hz-card p-4">{node}</HorizonProvider>
    </Specimen>
  </>
);

export const dataSections: SectionDef[] = [
  {
    id: "data-badges",
    group: "Data",
    title: "Badges, tags, chips, status",
    render: () => (
      <>
        <Specimen label="Badge" wide><Badges /></Specimen>
        {both(<Labels />)}
      </>
    ),
  },
  {
    id: "data-avatars",
    group: "Data",
    title: "Avatars",
    render: () => both(<Avatars />),
  },
  {
    id: "data-tooltip",
    group: "Data",
    title: "Tooltip",
    render: () => both(<Tips />),
  },
  {
    id: "data-cards",
    group: "Data",
    title: "Card, Stat, Sparkline",
    render: () => both(<Cards />),
  },
  {
    id: "data-property-grid",
    group: "Data",
    title: "PropertyGrid",
    render: () => both(<Grid />),
  },
  {
    id: "data-timeline",
    group: "Data",
    title: "Timeline",
    render: () => both(
      <div className="grid grid-cols-2 gap-8">
        <Timeline />
        <Timeline items={[
          { id: "a", title: "Plan", time: "09:12", description: "Apollo outlined 4 steps", status: "done" },
          { id: "b", title: "Edit files", time: "09:14", description: "Changed 6 files", status: "done" },
          { id: "c", title: "Run tests", time: "09:16", description: "2 failures in billing", status: "error" },
          { id: "d", title: "Review", status: "pending" },
        ]} />
      </div>,
    ),
  },
  {
    id: "data-tree",
    group: "Data",
    title: "Tree",
    render: () => both(<Trees />),
  },
  {
    id: "data-glide-list",
    group: "Data",
    title: "TrackList and glide highlight",
    render: () => both(<GlideLists />),
  },
  { id: "data-grid", group: "Data", title: "DataGrid", render: () => both(<Grids />) },
  { id: "data-records", group: "Data", title: "ResourceTable", render: () => both(<Records />), settleMs: 1800 },
  { id: "data-filter-table", group: "Data", title: "FilteredTable", render: () => (
    <>
      <Specimen label="Light" wide>
        <HorizonProvider theme="light" className="rounded-hz-card p-4"><FilterTables menu /></HorizonProvider>
      </Specimen>
      <Specimen label="Dark" wide>
        <HorizonProvider theme="dark" className="rounded-hz-card p-4"><FilterTables menu={false} /></HorizonProvider>
      </Specimen>
    </>
  ) },
  { id: "data-diff-table", group: "Data", title: "ChangeTable", render: () => both(<DiffTables />) },
];
