import { HorizonProvider, Icons, PathBar } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 12, padding: 16, paddingBottom: 24 } as const;
const shell = "overflow-hidden rounded-hz-tray bg-hz-surface shadow-hz-2";
const cap = "text-hz-xs text-hz-fg-subtle";

export const Default = () => (
  <div style={col}>
    <span className={cap}>Module › folder › class › function</span>
    <div className={shell}><PathBar /></div>
  </div>
);

export const Variants = () => (
  <div style={col}>
    <span className={cap}>Test file</span>
    <div className={shell}>
      <PathBar segments={[{ label: "billing", kind: "module" }, { label: "test", kind: "folder" }, { label: "InvoiceServiceTest.kt", kind: "kotlin" }, { label: "missing rate throws" }]} />
    </div>
    <span className={cap}>Config file, custom icon on the last segment</span>
    <div className={shell}>
      <PathBar segments={[{ label: "kotlin-service", kind: "module" }, { label: "config", kind: "folder" }, { label: "rates.json", kind: "json" }, { label: "EUR", icon: <Icons.Hash /> }]} />
    </div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, paddingBottom: 32, background: "var(--color-hz-canvas)" }}>
      <div className={shell}><PathBar /></div>
    </div>
  </HorizonProvider>
);
