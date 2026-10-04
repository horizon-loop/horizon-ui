import { Avatar, Badge, DataGrid, HorizonProvider } from "@horizonloop/ui";

type Run = { id: string; name: string; status: "passing" | "failing" | "running" | "flaky"; ms: number; owner: string; updated: string };

const RUNS: Run[] = [
  { id: "r1", name: "InvoiceServiceTest", status: "passing", ms: 1240, owner: "Ada Lovelace", updated: "2 min ago" },
  { id: "r2", name: "PaymentGatewayTest", status: "failing", ms: 3870, owner: "Grace Hopper", updated: "4 min ago" },
  { id: "r3", name: "LedgerMigrationTest", status: "running", ms: 920, owner: "Alan Turing", updated: "just now" },
  { id: "r4", name: "AuthTokenRefreshTest", status: "passing", ms: 410, owner: "Edsger Dijkstra", updated: "11 min ago" },
  { id: "r5", name: "WebhookRetryTest", status: "flaky", ms: 2210, owner: "Barbara Liskov", updated: "18 min ago" },
  { id: "r6", name: "CurrencyRoundingTest", status: "passing", ms: 160, owner: "Donald Knuth", updated: "26 min ago" },
  { id: "r7", name: "RateTableTest", status: "failing", ms: 780, owner: "Grace Hopper", updated: "1 h ago" },
  { id: "r8", name: "ReportExportTest", status: "passing", ms: 5120, owner: "Ada Lovelace", updated: "1 h ago" },
];

const TONE = { passing: "success", failing: "danger", running: "accent", flaky: "warning" } as const;
const fmt = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${ms} ms`);

const COLUMNS = [
  { key: "name", header: "Test", sortable: true, mono: true, minWidth: 180, accessor: (r: Run) => r.name },
  { key: "status", header: "Status", sortable: true, width: 110, accessor: (r: Run) => r.status, render: (r: Run) => <Badge tone={TONE[r.status]}>{r.status}</Badge> },
  { key: "ms", header: "Duration", sortable: true, align: "right" as const, mono: true, width: 120, accessor: (r: Run) => r.ms, render: (r: Run) => fmt(r.ms) },
  { key: "owner", header: "Owner", sortable: true, minWidth: 150, accessor: (r: Run) => r.owner, render: (r: Run) => (
    <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}><Avatar name={r.owner} size={20} /><span className="truncate">{r.owner}</span></span>
  ) },
  { key: "updated", header: "Updated", width: 110, accessor: (r: Run) => r.updated },
];

const pad = { padding: 16 } as const;

export const SortedWithSelection = () => (
  <div style={pad}>
    <DataGrid aria-label="Test runs" columns={COLUMNS} rows={RUNS} selectable resizableColumns defaultSort={{ key: "ms", dir: "desc" }} defaultSelected={["r2", "r5"]} />
  </div>
);

export const Compact = () => (
  <div style={pad}>
    <DataGrid aria-label="Test runs" columns={COLUMNS} rows={RUNS.slice(0, 5)} density="compact" defaultSort={{ key: "name", dir: "asc" }} />
  </div>
);

export const Loading = () => (
  <div style={pad}>
    <DataGrid aria-label="Test runs" columns={COLUMNS} rows={RUNS} selectable loading density="compact" />
  </div>
);

export const Empty = () => (
  <div style={pad}>
    <DataGrid aria-label="Test runs" columns={COLUMNS} rows={[]} emptyState="No test runs yet" />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <DataGrid aria-label="Test runs" columns={COLUMNS} rows={RUNS.slice(0, 6)} selectable defaultSort={{ key: "ms", dir: "desc" }} defaultSelected={["r2"]} />
    </div>
  </HorizonProvider>
);
