import { Button, FormField, HorizonProvider, Sheet, Switch, TextField } from "@horizonloop/ui";

const stage = { padding: 24, minHeight: 600, background: "var(--color-hz-canvas)" } as const;
const behind = <span className="text-hz-sm text-hz-fg-muted">Workspace content behind the sheet</span>;

export const Right = () => (
  <div style={stage}>
    {behind}
    <Sheet defaultOpen trigger={null} />
  </div>
);

export const Left = () => (
  <div style={stage}>
    {behind}
    <Sheet defaultOpen trigger={null} side="left" width={320} />
  </div>
);

export const Bottom = () => (
  <div style={stage}>
    {behind}
    <Sheet
      defaultOpen
      trigger={null}
      side="bottom"
      title="Run details"
      description="billing-service · rate-table-refactor"
      footer={<><Button variant="ghost">Close</Button><Button variant="primary">Rerun</Button></>}
    >
      <div style={{ display: "flex", gap: 16 }}>
        <FormField label="Branch"><TextField defaultValue="rate-table-refactor" /></FormField>
        <FormField label="Agent"><TextField defaultValue="Apollo Balanced" /></FormField>
      </div>
    </Sheet>
  </div>
);

export const CustomContent = () => (
  <div style={stage}>
    {behind}
    <Sheet
      defaultOpen
      trigger={null}
      width={380}
      title="Notifications"
      description="Choose what Apollo tells you about."
      footer={<Button variant="primary">Done</Button>}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <Switch defaultChecked>Run finished</Switch>
        <Switch defaultChecked>Checks failed</Switch>
        <Switch>Review requested</Switch>
      </div>
    </Sheet>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={stage}>
      {behind}
      <Sheet defaultOpen trigger={null} />
    </div>
  </HorizonProvider>
);
