import { ActionBar, HorizonProvider, Icons } from "@horizonloop/ui";

const pad = { padding: 16, paddingBottom: 32, width: 560 } as const;

export const Default = () => (
  <div style={pad}>
    <ActionBar />
  </div>
);

export const SelectionActions = () => (
  <div style={pad}>
    <ActionBar
      title="RateTable.kt"
      count="5 hunks"
      actions={[
        { id: "copy", label: "Copy", icon: <Icons.Copy /> },
        { id: "discard", label: "Discard", icon: <Icons.Trash /> },
        { id: "stage", label: "Stage", icon: <Icons.Check />, confirm: true },
      ]}
    />
  </div>
);

export const Floating = () => (
  <div style={{ padding: 16 }}>
    <div
      className="relative overflow-hidden rounded-hz-card bg-hz-canvas"
      style={{ height: 160, width: 600, transform: "translateZ(0)" }}
    >
      <div className="p-4 text-hz-sm text-hz-fg-muted">3 files selected in billing-service. The bar floats at the bottom centre.</div>
      <ActionBar
        floating
        className="w-max"
        title="3 files"
        count="billing-service"
        actions={[
          { id: "move", label: "Move", icon: <Icons.Folder /> },
          { id: "delete", label: "Delete", icon: <Icons.Trash /> },
          { id: "commit", label: "Commit", icon: <Icons.GitCommit />, confirm: true },
        ]}
      />
    </div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)", paddingBottom: 48 }}>
      <ActionBar />
    </div>
  </HorizonProvider>
);
