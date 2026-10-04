import { HorizonProvider, Icons, Key, Toolbar } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: 16 } as const;

export const Tones = () => (
  <div style={row}>
    <Toolbar aria-label="Run controls" className="gap-1.5">
      <Key label="Ask Apollo" icon={<Icons.Sparkles />} tone="ai" live="ai" defaultPressed />
      <Key label="Run" icon={<Icons.Play />} />
      <Key label="Debug" icon={<Icons.Debug />} />
      <Key label="Stop" icon={<Icons.Stop />} tone="danger" />
    </Toolbar>
  </div>
);

export const PressedAndLive = () => (
  <div style={row}>
    <Toolbar aria-label="Canvas tools">
      <Key label="Select" icon={<Icons.Pointer />} />
      <Key label="Note" icon={<Icons.StickyNote />} defaultPressed live />
      <Key label="Draw" icon={<Icons.PenLine />} defaultPressed />
    </Toolbar>
  </div>
);

export const SizesAndShapes = () => (
  <div style={row}>
    <Toolbar aria-label="Medium keys">
      <Key label="Text" icon={<Icons.Type />} />
      <Key label="Text round" icon={<Icons.Type />} shape="round" />
    </Toolbar>
    <Toolbar size="sm" aria-label="Small keys">
      <Key label="Text" icon={<Icons.Type />} size="sm" />
      <Key label="Text round" icon={<Icons.Type />} size="sm" shape="round" />
    </Toolbar>
  </div>
);

export const States = () => (
  <div style={row}>
    <Toolbar aria-label="Key states">
      <Key label="Zoom in" icon={<Icons.ZoomIn />} state="hover" />
      <Key label="Zoom out" icon={<Icons.ZoomOut />} state="pressed" />
      <Key label="Fit" icon={<Icons.Scan />} state="focused" />
      <Key label="Grid" icon={<Icons.Grid />} disabled />
    </Toolbar>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)", paddingBottom: 40 }}>
      <Toolbar aria-label="Run controls" className="gap-1.5">
        <Key label="Ask Apollo" icon={<Icons.Sparkles />} tone="ai" live="ai" defaultPressed />
        <Key label="Run" icon={<Icons.Play />} />
        <Key label="Note" icon={<Icons.StickyNote />} defaultPressed live />
        <Key label="Stop" icon={<Icons.Stop />} tone="danger" />
      </Toolbar>
    </div>
  </HorizonProvider>
);
