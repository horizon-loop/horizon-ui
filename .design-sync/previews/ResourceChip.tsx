import { HorizonProvider, ResourceChip } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: 16 } as const;
const noop = () => {};
const cap = { display: "flex", flexDirection: "column", alignItems: "center", gap: 6 } as const;

export const Colors = () => (
  <div style={row}>
    <ResourceChip name="billing-api" color="cat-1" />
    <ResourceChip name="web-console" color="cat-2" />
    <ResourceChip name="rate-engine" color="cat-3" />
    <ResourceChip name="invoice-worker" color="cat-4" />
    <ResourceChip name="auth-gateway" color="cat-5" />
    <ResourceChip name="search-index" color="cat-6" />
    <ResourceChip name="ledger-db" color="cat-7" />
    <ResourceChip name="notify-svc" color="cat-8" />
  </div>
);

export const Monogram = () => (
  <div style={row}>
    <ResourceChip name="data pipeline" monogram="DP" color="cat-1" />
    <ResourceChip name="billing service" color="cat-4" />
    <ResourceChip name="ops console" monogram="OC" color="cat-6" />
  </div>
);

export const Clickable = () => (
  <div style={{ ...row, gap: 16, alignItems: "flex-start" }}>
    {([
      ["Rest", undefined],
      ["Hover", "hover"],
      ["Pressed", "pressed"],
      ["Focused", "focused"],
    ] as const).map(([label, state]) => (
      <div key={label} style={cap}>
        <ResourceChip name="billing-api" color="cat-4" onClick={noop} state={state} />
        <span className="text-hz-xs text-hz-fg-subtle">{label}</span>
      </div>
    ))}
    <div style={cap}>
      <ResourceChip name="legacy-api" color="cat-3" onClick={noop} disabled />
      <span className="text-hz-xs text-hz-fg-subtle">Disabled</span>
    </div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)" }}>
      <ResourceChip name="billing-api" color="cat-4" onClick={noop} />
      <ResourceChip name="web-console" color="cat-6" />
      <ResourceChip name="data pipeline" monogram="DP" color="cat-1" />
      <ResourceChip name="legacy-api" color="cat-3" onClick={noop} disabled />
    </div>
  </HorizonProvider>
);
