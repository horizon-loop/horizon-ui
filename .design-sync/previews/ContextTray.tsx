import { ContextTray, HorizonProvider } from "@horizonloop/ui";
import type { ContextItem } from "@horizonloop/ui";

const box = { padding: 16 } as const;
const noop = () => {};

const ALL_KINDS: ContextItem[] = [
  { id: "1", kind: "file", label: "RateTable.kt", detail: "billing/", tokens: 1200, pinned: true },
  { id: "2", kind: "selection", label: "InvoiceService.kt:41-52", detail: "12 lines", tokens: 340 },
  { id: "3", kind: "symbol", label: "RateTable.lookup", detail: "function", tokens: 90 },
  { id: "4", kind: "url", label: "Rate table notes", detail: "docs.example.com", tokens: 2100 },
  { id: "5", kind: "doc", label: "Ledger drift postmortem", detail: "docs", tokens: 3800 },
  { id: "6", kind: "terminal", label: "Last test run", detail: "1 failed", tokens: 620 },
  { id: "7", kind: "image", label: "rate-flow.png", detail: "48 KB", tokens: 480 },
  { id: "8", kind: "file", label: "InvoiceServiceIntegrationTest.kt", detail: "billing/test/", tokens: 5400, pinned: true },
];

export const Row = () => (
  <HorizonProvider reducedMotion>
    <div style={box}><ContextTray onRemove={noop} onPinChange={noop} /></div>
  </HorizonProvider>
);

export const Grid = () => (
  <HorizonProvider reducedMotion>
    <div style={{ ...box, maxWidth: 660 }}><ContextTray layout="grid" items={ALL_KINDS} onRemove={noop} onPinChange={noop} /></div>
  </HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...box, paddingBottom: 32, background: "var(--color-hz-canvas)" }}>
      <div style={{ maxWidth: 628 }}><ContextTray layout="grid" items={ALL_KINDS.slice(0, 6)} onRemove={noop} onPinChange={noop} /></div>
    </div>
  </HorizonProvider>
);
