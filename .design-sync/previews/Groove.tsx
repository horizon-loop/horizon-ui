import { Groove, HorizonProvider, Icons, Kbd, Key, Stack, Tray } from "@horizonloop/ui";

const pad = { padding: 16 } as const;

export const VerticalInTray = () => (
  <div style={pad}>
    <Tray>
      <Key icon={<Icons.PanelLeft />} label="Toggle sidebar" />
      <Key icon={<Icons.Search />} label="Search" />
      <Groove />
      <Key icon={<Icons.Play />} label="Run" />
      <Key icon={<Icons.Debug />} label="Debug" />
      <Groove />
      <Key icon={<Icons.Settings />} label="Settings" />
    </Tray>
  </div>
);

export const SmallTray = () => (
  <div style={pad}>
    <Tray padding="sm" radius="key">
      <Key size="sm" icon={<Icons.Undo />} label="Undo" />
      <Key size="sm" icon={<Icons.Redo />} label="Redo" />
      <Groove />
      <Key size="sm" icon={<Icons.Copy />} label="Copy" />
    </Tray>
  </div>
);

export const Horizontal = () => (
  <div style={{ ...pad, width: 320 }}>
    <Stack gap={3}>
      <span className="text-hz-sm text-hz-fg">Run configuration</span>
      <Groove orientation="horizontal" />
      <span className="text-hz-sm text-hz-fg-muted">InvoiceServiceTest · 42 tests</span>
    </Stack>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <Tray>
        <Key icon={<Icons.Search />} label="Search" />
        <Groove />
        <Key icon={<Icons.Play />} label="Run" />
        <Key icon={<Icons.Build />} label="Build" pressed />
        <Groove />
        <Kbd keys={["⌘", "K"]} size="md" />
      </Tray>
    </div>
  </HorizonProvider>
);
