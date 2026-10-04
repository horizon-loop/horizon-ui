import { CommandPalette, HorizonProvider } from "@horizonloop/ui";

const stage = { padding: 24, minHeight: 620, background: "var(--color-hz-canvas)" } as const;

export const DialogOpen = () => (
  <div style={stage}>
    <span className="text-hz-sm text-hz-fg-muted">Workspace content behind the palette</span>
    <CommandPalette defaultOpen defaultQuery="rate" hotkey={false} />
  </div>
);

export const QueryWithMatches = () => (
  <div style={stage}>
    <CommandPalette inline defaultQuery="rate" hotkey={false} />
  </div>
);

export const EmptyQueryGrouped = () => (
  <div style={stage}>
    <CommandPalette inline hotkey={false} />
  </div>
);

export const NoResults = () => (
  <div style={stage}>
    <CommandPalette inline defaultQuery="zzq" hotkey={false} />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={stage}>
      <CommandPalette inline defaultQuery="rate" hotkey={false} />
    </div>
  </HorizonProvider>
);
