import { ChangeTable, HorizonProvider } from "@horizonloop/ui";

const pad = { padding: 16 } as const;

const CONFIG = [
  { id: "1", field: "replicas", before: "2", after: "4", change: "modified" as const },
  { id: "2", field: "timeout", before: "30s", after: "45s", change: "modified" as const },
  { id: "3", field: "retry.backoff", before: "-", after: "exponential", change: "added" as const },
  { id: "4", field: "feature.legacyAuth", before: "true", after: "-", change: "removed" as const },
  { id: "5", field: "region", before: "eu-west", after: "eu-west", change: "unchanged" as const },
  { id: "6", field: "log.level", before: "info", after: "debug", change: "modified" as const },
];

export const AllFields = () => <div style={pad}><ChangeTable rows={CONFIG} /></div>;

export const ChangesOnly = () => <div style={pad}><ChangeTable rows={CONFIG} showUnchanged={false} /></div>;

export const RateTableRefactor = () => (
  <div style={pad}>
    <ChangeTable rows={[
      { id: "a", field: "rates.source", before: "InvoiceService", after: "RateTable", change: "modified" },
      { id: "b", field: "rates.cacheTtl", before: "-", after: "10m", change: "added" },
      { id: "c", field: "rates.rounding", before: "HALF_UP", after: "HALF_EVEN", change: "modified" },
      { id: "d", field: "rates.legacyLookup", before: "enabled", after: "-", change: "removed" },
      { id: "e", field: "currency.default", before: "EUR", after: "EUR", change: "unchanged" },
    ]} />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <ChangeTable rows={CONFIG} />
    </div>
  </HorizonProvider>
);
