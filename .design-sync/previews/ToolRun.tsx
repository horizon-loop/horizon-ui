import { HorizonProvider, ToolRun } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 560 } as const;

const STATES = [
  { id: "p", tool: "search", title: "Search for defaultRate", status: "pending" as const },
  { id: "r", tool: "web", title: "Fetch the rate table notes", status: "running" as const },
  { id: "s", tool: "read_file", title: "Read RateTable.kt", status: "success" as const, durationMs: 90 },
  { id: "e", tool: "bash", title: "./build test --only InvoiceServiceTest", status: "error" as const, durationMs: 5100 },
  { id: "d", tool: "edit_file", title: "Edit LedgerExport.kt", status: "denied" as const },
];
const EXPANDED = {
  id: "x", tool: "edit_file", title: "Edit InvoiceService.kt", status: "success" as const, durationMs: 340,
  args: { path: "billing/InvoiceService.kt", replacements: 1 },
  result: "@@ InvoiceService.kt\n-    val rate = rates[invoice.currency] ?: defaultRate\n+    val rate = rateTable.lookup(invoice.currency)\n+        ?: throw MissingRateException(invoice.currency)",
  resultKind: "diff" as const,
};
const FAILED = {
  id: "f", tool: "bash", title: "./build test --only InvoiceServiceTest", status: "error" as const, durationMs: 5100,
  args: { command: "./build test --only InvoiceServiceTest", cwd: "billing/" },
  error: "1 test failed: missing rate throws MissingRateException",
  result: "InvoiceServiceTest\n  posts a ledger entry ........ ok\n  missing rate throws ......... FAILED",
};

export const Statuses = () => (
  <HorizonProvider reducedMotion>
    <div style={{ ...box, display: "flex", flexDirection: "column", gap: 6 }}>{STATES.map((c) => <ToolRun key={c.id} call={c} />)}</div>
  </HorizonProvider>
);

export const ExpandedDiff = () => (
  <HorizonProvider reducedMotion><div style={box}><ToolRun defaultOpen call={EXPANDED} /></div></HorizonProvider>
);

export const ExpandedFailure = () => (
  <HorizonProvider reducedMotion><div style={box}><ToolRun defaultOpen call={FAILED} /></div></HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...box, maxWidth: "none", background: "var(--color-hz-canvas)" }}>
      <div style={{ maxWidth: 528, display: "flex", flexDirection: "column", gap: 6 }}>
        {STATES.slice(1, 4).map((c) => <ToolRun key={c.id} call={c} />)}
        <ToolRun defaultOpen call={EXPANDED} />
      </div>
    </div>
  </HorizonProvider>
);
