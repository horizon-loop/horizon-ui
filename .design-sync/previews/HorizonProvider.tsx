import { Badge, Button, Card, Groove, HorizonProvider, Icons, Key, Tray } from "@horizonloop/ui";

const BuildCard = ({ caption }: { caption: string }) => (
  <Card
    title="Build #1284"
    description="main · 2m 14s"
    actions={<Badge tone="success" variant="soft">Passed</Badge>}
    footer={
      <div style={{ display: "flex", gap: 8 }}>
        <Button variant="primary" leading={<Icons.Rocket />}>Deploy</Button>
        <Button variant="secondary">View logs</Button>
      </div>
    }
    style={{ width: 300 }}
  >
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <Tray>
        <Key icon={<Icons.Play />} label="Run" />
        <Key icon={<Icons.Debug />} label="Debug" />
        <Groove />
        <Key icon={<Icons.Test />} label="Tests" pressed />
      </Tray>
      <span className="font-hz-mono text-hz-xs text-hz-fg-subtle">{caption}</span>
    </div>
  </Card>
);

const surface = { background: "var(--color-hz-canvas)", padding: 16 } as const;

export const Comfortable = () => (
  <HorizonProvider theme="light" density="comfortable">
    <div style={surface}><BuildCard caption='theme="light" density="comfortable"' /></div>
  </HorizonProvider>
);

export const Compact = () => (
  <HorizonProvider theme="light" density="compact">
    <div style={surface}><BuildCard caption='theme="light" density="compact"' /></div>
  </HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" density="comfortable">
    <div style={surface}><BuildCard caption='theme="dark" density="comfortable"' /></div>
  </HorizonProvider>
);

export const DarkCompact = () => (
  <HorizonProvider theme="dark" density="compact">
    <div style={surface}><BuildCard caption='theme="dark" density="compact"' /></div>
  </HorizonProvider>
);
