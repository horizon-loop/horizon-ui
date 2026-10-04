import { Button, ConfirmPopover, HorizonProvider } from "@horizonloop/ui";

const pad = { padding: 16, minHeight: 200 } as const;

export const Danger = () => (
  <div style={pad}>
    <ConfirmPopover defaultOpen />
  </div>
);

export const Accent = () => (
  <div style={pad}>
    <ConfirmPopover
      defaultOpen
      tone="accent"
      title="Merge rate-table into main?"
      description="3 commits will be merged. Checks passed."
      confirmLabel="Merge"
    >
      <Button variant="secondary">Merge branch</Button>
    </ConfirmPopover>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <ConfirmPopover defaultOpen />
    </div>
  </HorizonProvider>
);
