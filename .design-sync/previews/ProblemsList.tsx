import { HorizonProvider, ProblemsList } from "@horizonloop/ui";

const panel = "flex flex-col overflow-hidden rounded-hz-tray bg-hz-surface shadow-hz-2";
const pad = { padding: 16, paddingBottom: 24 } as const;

const FLAT = [
  { id: "e", severity: "error" as const, message: "Cannot find 'lookup' in RateTable", file: "InvoiceService.kt", line: 9, column: 28, source: "compiler", quickFix: "Import RateTable.lookup" },
  { id: "w", severity: "warning" as const, message: "Variable is never reassigned", file: "InvoiceService.kt", line: 9, column: 13, source: "lint" },
  { id: "i", severity: "info" as const, message: "Consider extracting a constant", file: "RateTable.kt", line: 31 },
  { id: "h", severity: "hint" as const, message: "Redundant qualifier name", file: "RateTable.kt", line: 44, column: 9 },
];

export const GroupedByFile = () => (
  <div style={pad}>
    <div className={panel} style={{ height: 340 }}><ProblemsList className="flex-1" /></div>
  </div>
);

export const FlatEverySeverity = () => (
  <div style={pad}>
    <div className={panel} style={{ height: 160 }}><ProblemsList className="flex-1" groupByFile={false} problems={FLAT} /></div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, paddingBottom: 32, background: "var(--color-hz-canvas)" }}>
      <div className={panel} style={{ height: 340 }}><ProblemsList className="flex-1" /></div>
    </div>
  </HorizonProvider>
);
