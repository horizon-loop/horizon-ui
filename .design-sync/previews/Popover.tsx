import { Button, FormField, HorizonProvider, Icons, Popover, Switch, TextField } from "@horizonloop/ui";

const stage = { padding: 24, minHeight: 480, background: "var(--color-hz-canvas)" } as const;

export const Default = () => (
  <div style={stage}>
    <Popover defaultOpen side="right" />
  </div>
);

export const ArrowCentered = () => (
  <div style={{ ...stage, paddingTop: 120 }}>
    <Popover
      defaultOpen
      side="right"
      align="center"
      arrow
      aria-label="Search scope"
      trigger={<Button variant="secondary" leading={<Icons.Filter />}>Filter</Button>}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <FormField label="Search in"><TextField defaultValue="src/billing" /></FormField>
        <Switch defaultChecked>Include tests</Switch>
      </div>
    </Popover>
  </div>
);

export const BelowTrigger = () => (
  <div style={stage}>
    <Popover
      defaultOpen
      side="bottom"
      width={240}
      aria-label="Branch"
      trigger={<Button variant="secondary" leading={<Icons.GitBranch />}>rate-table-refactor</Button>}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "flex-start" }}>
        <span className="text-hz-sm text-hz-fg-muted">3 commits ahead of main. Checks passed 4 minutes ago.</span>
        <Button size="sm" variant="secondary">Compare with main</Button>
      </div>
    </Popover>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={stage}>
      <Popover defaultOpen side="right" />
    </div>
  </HorizonProvider>
);
