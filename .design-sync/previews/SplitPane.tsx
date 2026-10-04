import { HorizonProvider, SplitPane } from "@horizonloop/ui";

const frame = {
  height: 160,
  width: 440,
  overflow: "hidden",
  boxShadow: "inset 0 0 0 1px var(--color-hz-line)",
} as const;

const Explorer = () => (
  <div className="p-3 text-hz-sm text-hz-fg-muted">
    <div className="hz-caps text-hz-xs text-hz-fg-subtle mb-2">Explorer</div>
    <div>InvoiceService.kt</div>
    <div>RateTable.kt</div>
    <div>TaxRule.kt</div>
  </div>
);
const Editor = () => (
  <div className="p-3 font-hz-mono text-hz-sm text-hz-fg">
    <div>class InvoiceService(</div>
    <div>&nbsp;&nbsp;private val rates: RateTable,</div>
    <div>)</div>
  </div>
);

export const Horizontal = () => (
  <div style={{ padding: 16 }}>
    <div className="rounded-hz-field bg-hz-panel" style={frame}>
      <SplitPane defaultSize={150} min={80} max={260} aria-label="Resize explorer" first={<Explorer />} second={<Editor />} />
    </div>
  </div>
);

export const Vertical = () => (
  <div style={{ padding: 16 }}>
    <div className="rounded-hz-field bg-hz-panel" style={{ ...frame, height: 200 }}>
      <SplitPane
        orientation="vertical"
        defaultSize={96}
        min={60}
        aria-label="Resize terminal"
        first={<Editor />}
        second={<div className="p-3 font-hz-mono text-hz-xs text-hz-fg-muted">$ ./build test --only RateTableTest<br />42 tests passed in 3.1s</div>}
      />
    </div>
  </div>
);

export const FixedSecond = () => (
  <div style={{ padding: 16 }}>
    <div className="rounded-hz-field bg-hz-panel" style={frame}>
      <SplitPane
        fixed="second"
        min={100}
        defaultSize={160}
        aria-label="Resize Apollo panel"
        first={<Editor />}
        second={<div className="p-3 text-hz-sm text-hz-fg-muted"><div className="hz-caps text-hz-xs text-hz-fg-subtle mb-2">Apollo</div>Extract rate lookup into RateTable.</div>}
      />
    </div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ padding: 16, background: "var(--color-hz-canvas)" }}>
      <div className="rounded-hz-field bg-hz-panel" style={frame}>
        <SplitPane defaultSize={150} aria-label="Resize explorer" first={<Explorer />} second={<Editor />} />
      </div>
    </div>
  </HorizonProvider>
);
