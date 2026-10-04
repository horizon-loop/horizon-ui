import { HorizonProvider, StatusPill } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: 16 } as const;

export const Statuses = () => (
  <div style={row}>
    <StatusPill status="ok" label="Synced" />
    <StatusPill status="syncing" label="Syncing" />
    <StatusPill status="warning" label="Slow network" />
    <StatusPill status="error" label="Sync error" />
    <StatusPill status="ai" label="Apollo" />
    <StatusPill status="idle" label="Idle" />
  </div>
);

export const WithDetail = () => (
  <div style={row}>
    <StatusPill status="ok" label="Synced" detail="2 min ago" />
    <StatusPill status="syncing" label="Offline" detail="4 queued" />
    <StatusPill status="error" label="Build failed" detail="2 errors" />
    <StatusPill status="ai" label="Apollo" detail="acting" />
  </div>
);

export const InStatusBar = () => (
  <div style={{ padding: 16 }}>
    <div
      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "6px 12px" }}
      className="rounded-hz-card bg-hz-surface hz-hairline"
    >
      <span className="font-hz-mono text-hz-sm text-hz-fg-muted">billing-service · main</span>
      <div style={{ display: "flex", gap: 12 }}>
        <StatusPill status="ai" label="Apollo" detail="editing" />
        <StatusPill status="ok" label="Synced" />
      </div>
    </div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)" }}>
      <StatusPill status="ok" label="Synced" />
      <StatusPill status="syncing" label="Offline" detail="4 queued" />
      <StatusPill status="warning" label="Slow network" />
      <StatusPill status="error" label="Sync error" />
      <StatusPill status="ai" label="Apollo" detail="acting" />
    </div>
  </HorizonProvider>
);
