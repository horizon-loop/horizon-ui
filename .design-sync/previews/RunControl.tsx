import { HorizonProvider, RunControl } from "@horizonloop/ui";

const cap = "text-hz-xs text-hz-fg-subtle";
const grid = { display: "flex", flexDirection: "column", gap: 14, padding: 16 } as const;
const item = { display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-start" } as const;

export const Statuses = () => (
  <div style={grid}>
    {(["idle", "running", "debugging", "building"] as const).map((s) => (
      <div key={s} style={item}><span className={cap}>{s}</span><RunControl status={s} /></div>
    ))}
  </div>
);

export const Configurations = () => (
  <div style={grid}>
    <div style={item}><span className={cap}>Application configuration</span><RunControl configuration="billing-service" configurations={["billing-service", "InvoiceServiceTest", "RateTableTest"]} /></div>
    <div style={item}><span className={cap}>Test configuration, running</span><RunControl status="running" configuration="RateTableTest" configurations={["billing-service", "InvoiceServiceTest", "RateTableTest"]} /></div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...grid, paddingBottom: 32, background: "var(--color-hz-canvas)" }}>
      {(["idle", "running", "debugging", "building"] as const).map((s) => (
        <div key={s} style={item}><span className={cap}>{s}</span><RunControl status={s} /></div>
      ))}
    </div>
  </HorizonProvider>
);
