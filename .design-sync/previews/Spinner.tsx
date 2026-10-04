import { Button, HorizonProvider, Spinner } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16, padding: 16 } as const;

export const Tones = () => (
  <div style={row}>
    <span className="text-hz-fg-muted"><Spinner size={20} /></span>
    <Spinner size={20} tone="accent" />
    <Spinner size={20} tone="ai" />
  </div>
);

export const Sizes = () => (
  <div style={row}>
    <Spinner size={12} tone="accent" />
    <Spinner size={16} tone="accent" />
    <Spinner size={24} tone="accent" />
    <Spinner size={32} tone="accent" />
  </div>
);

export const InContext = () => (
  <div style={{ ...row, flexDirection: "column", alignItems: "flex-start" }}>
    <div className="text-hz-sm text-hz-fg-muted" style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <Spinner tone="current" /> Indexing billing-service (1,284 files)
    </div>
    <div className="text-hz-sm text-hz-fg" style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <Spinner tone="ai" /> Apollo is reading InvoiceService.kt
    </div>
    <Button variant="primary" loading>Deploying</Button>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)" }}>
      <span className="text-hz-fg-muted"><Spinner size={20} /></span>
      <Spinner size={20} tone="accent" />
      <Spinner size={20} tone="ai" />
      <span className="text-hz-sm text-hz-fg-muted" style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Spinner tone="ai" /> Apollo is thinking
      </span>
    </div>
  </HorizonProvider>
);
