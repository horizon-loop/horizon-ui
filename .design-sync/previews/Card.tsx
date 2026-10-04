import { Button, Card, HorizonProvider, Stat, Timeline } from "@horizonloop/ui";

const grid = { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 16, padding: 16 } as const;
const BODY = <p className="text-hz-md text-hz-fg-muted">All 42 checks passed. Ready to deploy.</p>;

export const Elevations = () => (
  <div style={grid}>
    {([0, 1, 2] as const).map((e) => (
      <Card key={e} elevation={e} title={`Elevation ${e}`} description={e === 0 ? "Hairline ring only" : "Soft shadow"}>{BODY}</Card>
    ))}
  </div>
);

export const Interactive = () => (
  <div style={grid}>
    <Card interactive title="billing-api" description="Hover lifts one level">{BODY}</Card>
    <Card interactive state="hover" title="Hovered" description="Static hover look">{BODY}</Card>
    <Card interactive disabled title="legacy-api" description="Archived, not focusable">{BODY}</Card>
  </div>
);

export const WithActionsAndFooter = () => (
  <div style={{ padding: 16, maxWidth: 380 }}>
    <Card
      title="Deploy billing-api"
      description="3 of 8 regions"
      actions={<Button size="sm" variant="ghost">Details</Button>}
      footer="Started 4m ago by Apollo"
    >
      <Timeline items={[
        { id: "a", title: "Build", status: "done" },
        { id: "b", title: "Deploy eu-west", status: "active" },
        { id: "c", title: "Smoke tests", status: "pending" },
      ]} />
    </Card>
  </div>
);

export const StatCards = () => (
  <div style={grid}>
    <Card padding="lg" title={null} description={null}>
      <Stat label="p95 latency" value="182" unit="ms" delta={-4.2} spark={[22, 21, 23, 20, 19, 21, 18, 17, 18, 16, 15, 14]} />
    </Card>
    <Card title={null} description={null}><Stat label="Requests" value="1.2M" delta={12.4} /></Card>
    <Card padding="sm" title={null} description={null}><Stat label="Errors" value="37" delta={-18} tone="danger" /></Card>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...grid, background: "var(--color-hz-canvas)" }}>
      <Card elevation={1} title="Elevation 1" description="Soft shadow">{BODY}</Card>
      <Card interactive title="billing-api" description="Hover lifts one level" actions={<Button size="sm" variant="ghost">Details</Button>}>{BODY}</Card>
      <Card title={null} description={null}><Stat label="Requests" value="1.2M" delta={12.4} /></Card>
    </div>
  </HorizonProvider>
);
