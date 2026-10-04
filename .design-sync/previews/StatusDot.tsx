import { HorizonProvider, StatusDot } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16, padding: 16 } as const;
const col = { display: "flex", flexDirection: "column", gap: 10, padding: 16 } as const;

export const Statuses = () => (
  <div style={row}>
    <StatusDot status="running" label="Running" pulse={false} />
    <StatusDot status="success" label="Deployed" />
    <StatusDot status="warning" label="Slow" />
    <StatusDot status="error" label="Failed" />
    <StatusDot status="ai" label="Apollo" pulse={false} />
    <StatusDot status="syncing" label="Syncing" pulse={false} />
    <StatusDot status="idle" label="Idle" />
  </div>
);

export const DotOnly = () => (
  <div style={row}>
    {(["running", "success", "warning", "error", "ai", "syncing", "idle"] as const).map((s) => (
      <StatusDot key={s} status={s} pulse={false} />
    ))}
  </div>
);

export const ServiceList = () => (
  <div className="text-hz-md" style={col}>
    <StatusDot status="success" label="billing-api · eu-west" />
    <StatusDot status="syncing" label="invoice-worker · syncing 4 jobs" pulse={false} />
    <StatusDot status="error" label="rate-engine · health check failed" />
    <StatusDot status="ai" label="Apollo · refactoring RateTable" pulse={false} />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)" }}>
      <StatusDot status="running" label="Running" pulse={false} />
      <StatusDot status="success" label="Deployed" />
      <StatusDot status="warning" label="Slow" />
      <StatusDot status="error" label="Failed" />
      <StatusDot status="ai" label="Apollo" pulse={false} />
      <StatusDot status="idle" label="Idle" />
    </div>
  </HorizonProvider>
);
