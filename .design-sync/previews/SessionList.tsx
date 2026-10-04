import { HorizonProvider, SessionList } from "@horizonloop/ui";

const SESSIONS = [
  { id: "s1", title: "Move InvoiceService onto RateTable", status: "acting" as const, updated: "now", branch: "rate-table-refactor", changes: { added: 42, removed: 31 } },
  { id: "s2", title: "Approve the ledger export change", status: "waiting" as const, updated: "2m", branch: "ledger-export", changes: { added: 8, removed: 2 }, unread: true },
  { id: "s3", title: "Fix flaky currency rounding test", status: "error" as const, updated: "14m", branch: "fix-rounding-test", changes: { added: 3, removed: 3 } },
  { id: "s4", title: "Document the RateTable cache", status: "done" as const, updated: "1h", branch: "docs-rate-table", changes: { added: 64, removed: 0 } },
  { id: "s5", title: "Rename MissingRateException", status: "done" as const, updated: "3h", changes: { added: 12, removed: 12 } },
];
const SPARSE = [
  { id: "a", title: "Explain the billing module", status: "idle" as const, updated: "now" },
  { id: "b", title: "Rename MissingRateException", status: "thinking" as const, updated: "1m", unread: true },
];

const wrap = { padding: 16, maxWidth: 380 } as const;
const panel = "rounded-hz-card bg-hz-panel p-2";

export const Selected = () => (
  <HorizonProvider reducedMotion>
    <div style={wrap}><div className={panel}><SessionList sessions={SESSIONS} defaultValue="s1" onNew={() => {}} /></div></div>
  </HorizonProvider>
);

export const WaitingSelected = () => (
  <HorizonProvider reducedMotion>
    <div style={wrap}><div className={panel}><SessionList sessions={SESSIONS} defaultValue="s2" /></div></div>
  </HorizonProvider>
);

export const Sparse = () => (
  <HorizonProvider reducedMotion>
    <div style={wrap}><div className={panel}><SessionList sessions={SPARSE} defaultValue="a" /></div></div>
  </HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...wrap, maxWidth: "none", background: "var(--color-hz-canvas)" }}>
      <div style={{ maxWidth: 348 }} className={panel}><SessionList sessions={SESSIONS} defaultValue="s1" /></div>
    </div>
  </HorizonProvider>
);
