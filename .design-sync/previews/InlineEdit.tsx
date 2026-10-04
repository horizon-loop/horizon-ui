import { HorizonProvider, InlineEdit } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 14, padding: 16, width: 360 } as const;
const line = "flex items-center gap-3 text-hz-sm text-hz-fg-muted";

export const Default = () => (
  <div style={col}>
    <div className={line}>Branch <InlineEdit defaultValue="feature/rate-table" /></div>
    <div className={line}>Run configuration <InlineEdit defaultValue="InvoiceServiceTest" /></div>
    <div className={line}>Scratch file <InlineEdit defaultValue="" placeholder="Untitled" /></div>
  </div>
);

export const States = () => (
  <div style={col}>
    <div className={line}>Hover <InlineEdit defaultValue="feature/rate-table" state="hover" /></div>
    <div className={line}>Focused <InlineEdit defaultValue="InvoiceServiceTest" state="focused" /></div>
    <div className={line}>Disabled <InlineEdit defaultValue="release/2.4" disabled /></div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <div className={line}>Branch <InlineEdit defaultValue="feature/rate-table" /></div>
      <div className={line}>Run configuration <InlineEdit defaultValue="InvoiceServiceTest" /></div>
      <div className={line}>Focused <InlineEdit defaultValue="release/2.4" state="focused" /></div>
    </div>
  </HorizonProvider>
);
