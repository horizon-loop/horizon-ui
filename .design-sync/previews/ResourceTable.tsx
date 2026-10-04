import { HorizonProvider, ResourceTable } from "@horizonloop/ui";

const pad = { padding: 16 } as const;

const RESOURCES = [
  { id: "a", name: "billing-api", type: "service", status: "ok" as const, updated: "3 min ago", size: "212 MB" },
  { id: "b", name: "ledger-db", type: "database", status: "syncing" as const, updated: "just now", size: "4.8 GB" },
  { id: "c", name: "invoice-worker", type: "worker", status: "warning" as const, updated: "12 min ago", size: "96 MB" },
  { id: "d", name: "payment-gateway", type: "service", status: "error" as const, updated: "27 min ago", size: "140 MB" },
  { id: "e", name: "report-exports", type: "bucket", status: "ok" as const, updated: "1 h ago", size: "18.2 GB" },
  { id: "f", name: "audit-stream", type: "queue", status: "syncing" as const, updated: "just now" },
  { id: "g", name: "web-console", type: "static site", status: "ok" as const, updated: "2 h ago", size: "8 MB" },
];

export const Resources = () => <div style={pad}><ResourceTable rows={RESOURCES} /></div>;

export const AllHealthy = () => (
  <div style={pad}>
    <ResourceTable rows={[
      { id: "1", name: "rate-table-cache", type: "cache", status: "ok", updated: "1 min ago", size: "512 MB" },
      { id: "2", name: "invoice-api", type: "service", status: "ok", updated: "6 min ago", size: "188 MB" },
      { id: "3", name: "ledger-replica", type: "database", status: "ok", updated: "9 min ago", size: "4.7 GB" },
    ]} />
  </div>
);

export const Empty = () => <div style={pad}><ResourceTable rows={[]} /></div>;

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <ResourceTable rows={RESOURCES} />
    </div>
  </HorizonProvider>
);
