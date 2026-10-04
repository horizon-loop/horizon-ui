import { Button, Dialog, FormField, HorizonProvider, Switch, TextField } from "@horizonloop/ui";

const stage = { padding: 24, minHeight: 600, background: "var(--color-hz-canvas)" } as const;
const behind = <span className="text-hz-sm text-hz-fg-muted">Workspace content behind the dialog</span>;

export const RenameFile = () => (
  <div style={stage}>
    {behind}
    <Dialog defaultOpen trigger={null} />
  </div>
);

export const DestructiveNotDismissible = () => (
  <div style={stage}>
    {behind}
    <Dialog
      defaultOpen
      trigger={null}
      size="sm"
      dismissible={false}
      title="Delete 12 files?"
      description="This removes them from the working tree."
      footer={<><Button variant="ghost">Cancel</Button><Button variant="danger">Delete</Button></>}
    >
      <span className="text-hz-base text-hz-fg-muted">Not dismissible: no close button; Escape and outside clicks are ignored.</span>
    </Dialog>
  </div>
);

export const LargeForm = () => (
  <div style={stage}>
    {behind}
    <Dialog
      defaultOpen
      trigger={null}
      size="lg"
      title="New billing run"
      description="Apollo prepares invoices from the current rate table."
      footer={<><Button variant="ghost">Cancel</Button><Button variant="primary">Start run</Button></>}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <FormField label="Run name"><TextField defaultValue="October invoices · EU" /></FormField>
        <FormField label="Rate table version"><TextField defaultValue="rate-table-2026.10" /></FormField>
        <Switch defaultChecked>Email customers when invoices are ready</Switch>
      </div>
    </Dialog>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={stage}>
      {behind}
      <Dialog defaultOpen trigger={null} />
    </div>
  </HorizonProvider>
);
