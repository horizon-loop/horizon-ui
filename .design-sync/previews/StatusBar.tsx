import { Breadcrumbs, HorizonProvider, Icons, StatusBar, StatusBarItem } from "@horizonloop/ui";

const LEFT = <Breadcrumbs maxItems={5} size="sm" items={[{ label: "billing" }, { label: "InvoiceService.kt" }]} />;
const RIGHT = (
  <>
    <StatusBarItem className="font-hz-mono">42:18</StatusBarItem>
    <StatusBarItem icon={<Icons.GitBranch />}>feature/rate-table</StatusBarItem>
  </>
);

const col = { display: "flex", flexDirection: "column", gap: 12, padding: 16 } as const;
const bar = "overflow-hidden rounded-hz-card";
const cap = "text-hz-xs text-hz-fg-subtle";

export const Default = () => (
  <div style={col}>
    <span className={cap}>Path, position, line ending, encoding, indent, branch, Apollo</span>
    <div className={bar}><StatusBar /></div>
  </div>
);

export const Progress = () => (
  <div style={col}>
    <span className={cap}>Indeterminate task</span>
    <div className={bar}><StatusBar left={LEFT} right={RIGHT} progress={{ label: "Running tests" }} /></div>
    <span className={cap}>Determinate task</span>
    <div className={bar}><StatusBar left={LEFT} right={RIGHT} progress={{ label: "Indexing 62%", value: 62 }} /></div>
  </div>
);

export const CustomItems = () => (
  <div style={col}>
    <div className={bar}>
      <StatusBar
        left={<StatusBarItem icon={<Icons.Warning />} tone="warning" tooltip="Open problems" onClick={() => {}}>2 warnings</StatusBarItem>}
        right={
          <>
            <StatusBarItem icon={<Icons.Success />} tone="success">Build passed</StatusBarItem>
            <StatusBarItem icon={<Icons.GitBranch />} onClick={() => {}}>feature/rate-table</StatusBarItem>
            <StatusBarItem icon={<Icons.Sparkles />} tone="ai">Apollo · Balanced</StatusBarItem>
          </>
        }
      />
    </div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <div className={bar}><StatusBar /></div>
      <div className={bar}><StatusBar left={LEFT} right={RIGHT} progress={{ label: "Indexing 62%", value: 62 }} /></div>
    </div>
  </HorizonProvider>
);
