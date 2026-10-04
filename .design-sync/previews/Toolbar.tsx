import { HorizonProvider, Icons, Key, Toolbar, ToolbarSearch, ToolbarSeparator } from "@horizonloop/ui";

const pad = { display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12, padding: 16 } as const;

export const CanvasTools = () => (
  <div style={pad}>
    <Toolbar aria-label="Canvas tools" />
  </div>
);

export const RunControls = () => (
  <div style={pad}>
    <Toolbar aria-label="Run controls" className="gap-1.5">
      <Key label="Ask Apollo" icon={<Icons.Sparkles />} tone="ai" live="ai" defaultPressed />
      <Key label="Run" icon={<Icons.Play />} />
      <Key label="Debug" icon={<Icons.Debug />} />
      <Key label="Stop" icon={<Icons.Stop />} tone="danger" />
    </Toolbar>
  </div>
);

export const Compact = () => (
  <div style={pad}>
    <Toolbar size="sm" aria-label="Compact">
      <Key icon={<Icons.Pointer />} label="Select" />
      <Key label="Text" icon={<Icons.Type />} shape="round" />
      <ToolbarSeparator />
      <Key label="Zoom in" icon={<Icons.ZoomIn />} state="hover" />
      <Key label="Zoom out" icon={<Icons.ZoomOut />} state="pressed" />
      <Key label="Fit" icon={<Icons.Scan />} state="focused" />
      <Key label="Grid" icon={<Icons.Grid />} disabled />
      <ToolbarSeparator />
      <ToolbarSearch width={160} />
    </Toolbar>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)", paddingBottom: 40 }}>
      <Toolbar aria-label="Canvas tools" />
    </div>
  </HorizonProvider>
);
