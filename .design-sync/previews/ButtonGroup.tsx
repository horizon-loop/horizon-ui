import { Button, ButtonGroup, HorizonProvider, Icons } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16, padding: 16 } as const;

export const Attached = () => (
  <div style={row}>
    <ButtonGroup attached>
      <Button>Day</Button>
      <Button>Week</Button>
      <Button>Month</Button>
    </ButtonGroup>
    <ButtonGroup attached>
      <Button size="sm" leading={<Icons.Undo />}>Undo</Button>
      <Button size="sm" leading={<Icons.Redo />}>Redo</Button>
    </ButtonGroup>
  </div>
);

export const Spaced = () => (
  <div style={row}>
    <ButtonGroup>
      <Button variant="ghost">Cancel</Button>
      <Button variant="primary">Save</Button>
    </ButtonGroup>
    <ButtonGroup>
      <Button variant="secondary">Discard changes</Button>
      <Button variant="accent" leading={<Icons.Check />}>Apply refactor</Button>
    </ButtonGroup>
  </div>
);

export const DialogFooter = () => (
  <div style={{ padding: 16 }}>
    <div className="bg-hz-surface rounded-hz-card p-4" style={{ display: "flex", flexDirection: "column", gap: 12, width: 360 }}>
      <div className="text-hz-sm text-hz-fg-muted">Rename RateTable to TariffTable in 14 files?</div>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <ButtonGroup>
          <Button variant="ghost">Cancel</Button>
          <Button variant="secondary">Preview</Button>
          <Button variant="primary">Rename</Button>
        </ButtonGroup>
      </div>
    </div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)" }}>
      <ButtonGroup attached>
        <Button>Day</Button>
        <Button>Week</Button>
        <Button>Month</Button>
      </ButtonGroup>
      <ButtonGroup>
        <Button variant="ghost">Cancel</Button>
        <Button variant="primary">Save</Button>
      </ButtonGroup>
    </div>
  </HorizonProvider>
);
