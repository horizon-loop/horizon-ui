import { Groove, HorizonProvider, Icons, Kbd, Key, Tray } from "@horizonloop/ui";

const pad = { padding: 16 } as const;

export const ToolbarTray = () => (
  <div style={pad}>
    <Tray>
      <Key icon={<Icons.PanelLeft />} label="Toggle sidebar" />
      <Key icon={<Icons.Search />} label="Search" />
      <Groove />
      <Key icon={<Icons.Play />} label="Run" />
      <Key icon={<Icons.Build />} label="Build" pressed />
      <Groove />
      <Kbd keys={["⌘", "K"]} size="md" />
    </Tray>
  </div>
);

export const Compact = () => (
  <div style={pad}>
    <Tray padding="sm" radius="key">
      <Key size="sm" icon={<Icons.Undo />} label="Undo" />
      <Key size="sm" icon={<Icons.Redo />} label="Redo" />
      <Groove />
      <Key size="sm" icon={<Icons.Save />} label="Save" />
    </Tray>
  </div>
);

export const AiTray = () => (
  <div style={pad}>
    <Tray>
      <Key icon={<Icons.Sparkles />} label="Ask Apollo" tone="ai" live="ai" />
      <Key icon={<Icons.Context />} label="Context" />
      <Groove />
      <Key icon={<Icons.Stop />} label="Stop" tone="danger" />
    </Tray>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)", display: "flex", gap: 12, alignItems: "center" }}>
      <Tray>
        <Key icon={<Icons.Search />} label="Search" />
        <Groove />
        <Key icon={<Icons.Play />} label="Run" />
        <Key icon={<Icons.Build />} label="Build" pressed />
      </Tray>
      <Tray padding="sm" radius="key">
        <Key size="sm" icon={<Icons.Undo />} label="Undo" />
        <Key size="sm" icon={<Icons.Redo />} label="Redo" />
      </Tray>
    </div>
  </HorizonProvider>
);
