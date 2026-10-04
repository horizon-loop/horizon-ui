import { HorizonProvider, ToolRunGroup } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 560 } as const;

const LIVE = [
  { id: "r", tool: "web", title: "Fetch the rate table notes", status: "running" as const },
  { id: "s", tool: "read_file", title: "Read RateTable.kt", status: "success" as const, durationMs: 90 },
  { id: "e", tool: "bash", title: "./build test --only InvoiceServiceTest", status: "error" as const, durationMs: 5100 },
];

export const Collapsed = () => (
  <HorizonProvider reducedMotion><div style={box}><ToolRunGroup /></div></HorizonProvider>
);

export const Expanded = () => (
  <HorizonProvider reducedMotion><div style={box}><ToolRunGroup defaultOpen /></div></HorizonProvider>
);

export const InProgress = () => (
  <HorizonProvider reducedMotion><div style={box}><ToolRunGroup calls={LIVE} /></div></HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...box, maxWidth: "none", background: "var(--color-hz-canvas)" }}>
      <div style={{ maxWidth: 528 }}><ToolRunGroup calls={LIVE} /></div>
    </div>
  </HorizonProvider>
);
