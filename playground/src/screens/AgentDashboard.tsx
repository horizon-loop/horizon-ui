import { useEffect, useState } from "react";
import type { KeyboardEvent } from "react";
import {
  Avatar, Badge, Breadcrumbs, Button, Card, CommandPalette, DataGrid, Icons, InsightCarousel, SearchField, SessionList, Sidebar, TokenUsage,
  Toaster, WorkflowGraph, toast,
} from "@horizonloop/ui";
import type { Column, FlowEdge, FlowNode, Insight, SessionItem, SidebarSection } from "@horizonloop/ui";

interface Run { id: string; name: string; status: "running" | "passed" | "failed" | "waiting"; seconds: number; owner: string; cost: number }

const RUNS: Run[] = [
  { id: "r1", name: "Nightly triage", status: "running", seconds: 312, owner: "Ada Lovelace", cost: 1.84 },
  { id: "r2", name: "Rate table refactor", status: "waiting", seconds: 905, owner: "Grace Hopper", cost: 3.2 },
  { id: "r3", name: "Flaky rounding test", status: "failed", seconds: 188, owner: "Alan Turing", cost: 0.74 },
  { id: "r4", name: "Ledger export docs", status: "passed", seconds: 421, owner: "Barbara Liskov", cost: 0.92 },
  { id: "r5", name: "Webhook retry audit", status: "passed", seconds: 1260, owner: "Edsger Dijkstra", cost: 4.15 },
  { id: "r6", name: "Billing import cleanup", status: "passed", seconds: 96, owner: "Donald Knuth", cost: 0.31 },
  { id: "r7", name: "Schema migration plan", status: "passed", seconds: 733, owner: "Ada Lovelace", cost: 2.08 },
];

const STATUS = {
  running: { tone: "accent", label: "Running" },
  waiting: { tone: "warning", label: "Waiting for you" },
  failed: { tone: "danger", label: "Failed" },
  passed: { tone: "success", label: "Passed" },
} as const;

const mmss = (s: number) => `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;

const COLUMNS: Column<Run>[] = [
  { key: "name", header: "Run", sortable: true, accessor: (r) => r.name, minWidth: 180 },
  { key: "status", header: "Status", width: 150, render: (r) => <Badge tone={STATUS[r.status].tone} size="sm">{STATUS[r.status].label}</Badge> },
  { key: "seconds", header: "Duration", width: 120, align: "right", mono: true, sortable: true, accessor: (r) => r.seconds, render: (r) => mmss(r.seconds) },
  { key: "owner", header: "Owner", width: 190, render: (r) => <span className="flex items-center gap-2"><Avatar size={20} name={r.owner} />{r.owner}</span> },
  { key: "cost", header: "Cost", width: 80, align: "right", mono: true, sortable: true, accessor: (r) => r.cost, render: (r) => `$${r.cost.toFixed(2)}` },
];

const SECTIONS: SidebarSection[] = [
  {
    id: "workspace", title: "Workspace",
    items: [
      { id: "agents", label: "Agents", icon: <Icons.Bot /> },
      { id: "runs", label: "Runs", icon: <Icons.Play /> },
      { id: "workflows", label: "Workflows", icon: <Icons.GitBranch /> },
      { id: "datasets", label: "Datasets", icon: <Icons.Database /> },
    ],
  },
  { id: "admin", title: "Admin", items: [{ id: "usage", label: "Usage", icon: <Icons.Chart /> }, { id: "settings", label: "Settings", icon: <Icons.Settings /> }] },
];

const SESSIONS: SessionItem[] = [
  { id: "s1", title: "Move InvoiceService onto RateTable", status: "acting", updated: "now", branch: "rate-table-refactor", changes: { added: 42, removed: 31 } },
  { id: "s2", title: "Approve the ledger export change", status: "waiting", updated: "2m", branch: "ledger-export", changes: { added: 8, removed: 2 }, unread: true },
];

const NODES: FlowNode[] = [
  { id: "t", label: "Nightly schedule", kind: "trigger", status: "done", detail: "02:00 UTC" },
  { id: "c", label: "Any failures?", kind: "condition", status: "done", detail: "14 failing tests" },
  { id: "a", label: "Triage agent", kind: "agent", status: "running", detail: "Grouping failures" },
  { id: "o", label: "Post summary", kind: "output", detail: "All green" },
];
const EDGES: FlowEdge[] = [{ from: "t", to: "c" }, { from: "c", to: "a", label: "yes" }, { from: "c", to: "o", label: "no" }];

/* Insight cards without body text keep the carousel one row tall, so the whole screen fits the viewport. */
const INSIGHTS: Insight[] = [
  { id: "flaky", title: "Test flakiness", value: "2.1%", delta: -18.4, tone: "success", series: [4.2, 4.0, 3.8, 3.9, 3.4, 3.1, 2.9, 2.6, 2.4, 2.2, 2.1] },
  { id: "build", title: "Build time", value: "6m 12s", delta: 4.3, tone: "warning", series: [5.4, 5.5, 5.5, 5.7, 5.6, 5.9, 6.0, 5.9, 6.1, 6.2] },
  { id: "success", title: "Agent success rate", value: "87%", delta: 5.2, tone: "success", series: [78, 80, 79, 82, 83, 85, 84, 86, 87] },
];

/** The agent operations dashboard: runs, sessions, spend and the active workflow. Prop-driven demo data; nothing runs.
 * Pass `toaster={false}` when the host page already mounts a Toaster: every live Toaster renders every toast. */
export function AgentDashboard({ toaster = true }: { toaster?: boolean }) {
  const [palette, setPalette] = useState(false);
  const [query, setQuery] = useState("");
  // One AI toast on mount. It stays until dismissed so a screenshot always catches it; the id makes a remount replace it.
  useEffect(() => {
    toast.ai("Apollo finished Rate table refactor", { id: "dashboard-ai", description: "12 files changed. Review the diff.", duration: Infinity });
    return () => toast.dismiss("dashboard-ai");
  }, []);
  // The search field is a button in disguise: click, Enter or typing opens the palette. Focus alone does not, so Escape stays closed.
  const openFromKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Enter") { e.preventDefault(); setQuery(""); setPalette(true); }
    else if (e.key.length === 1 && e.key !== " ") { e.preventDefault(); setQuery(e.key); setPalette(true); }
  };
  return (
    <div className="flex h-full min-h-0 bg-hz-canvas">
      <Sidebar sections={SECTIONS} header={<span className="text-hz-base font-medium text-hz-fg">Horizon Loop</span>} defaultValue="runs" className="h-full" footer={<span aria-hidden="true" className="block h-1" />} />
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-4 px-6">
          <Breadcrumbs items={[{ label: "Workspace" }, { label: "Runs" }]} />
          <span className="flex-1" />
          <SearchField
            readOnly aria-label="Search runs" placeholder="Search runs" shortcut={["⌘", "K"]} className="w-72"
            onClick={() => { setQuery(""); setPalette(true); }} onKeyDown={openFromKey}
          />
          <Button variant="ai" leading={<Icons.Sparkles />}>New agent</Button>
        </header>
        <div className="hz-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-auto px-6 pb-3">
          <InsightCarousel insights={INSIGHTS} />
          <div className="flex gap-3">
            <Card title="Runs" description="Last 24 hours" padding="sm" className="min-w-0 flex-1">
              <DataGrid<Run> aria-label="Runs" columns={COLUMNS} rows={RUNS} density="compact" defaultSort={{ key: "seconds", dir: "desc" }} />
            </Card>
            <div className="flex w-80 shrink-0 flex-col gap-4">
              <Card title={null} description={null} padding="sm">
                <SessionList sessions={SESSIONS} defaultValue="s1" />
              </Card>
              <TokenUsage cost={18.42} period="Today" input={1_240_000} output={182_000} cached={640_000} history={[]} budget={0} />
            </div>
          </div>
          <Card title="Nightly triage" description="Active workflow" padding="sm">
            <WorkflowGraph direction="horizontal" nodes={NODES} edges={EDGES} />
          </Card>
        </div>
      </main>
      <CommandPalette open={palette} onOpenChange={setPalette} query={query} onQueryChange={setQuery} />
      {/* Bottom left: the toast must not cover the totals or the workflow on the right. */}
      {toaster && <Toaster position="bottom-left" />}
    </div>
  );
}
