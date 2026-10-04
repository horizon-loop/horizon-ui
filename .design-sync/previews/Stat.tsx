import { Card, HorizonProvider, Icons, Stat } from "@horizonloop/ui";

const grid = { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 16, padding: 16 } as const;

export const WithSparkline = () => (
  <div style={grid}>
    <Card title={null} description={null}><Stat label="p95 latency" value="182" unit="ms" delta={-4.2} spark={[22, 21, 23, 20, 19, 21, 18, 17, 18, 16, 15, 14]} /></Card>
    <Card title={null} description={null}><Stat label="Apollo runs" value="512" delta={22.5} spark={[3, 5, 4, 8, 7, 11, 10, 14, 13, 17, 16, 21, 20, 24, 23, 28]} /></Card>
    <Card title={null} description={null}><Stat label="Error rate" value="0.8" unit="%" delta={3.1} tone="danger" spark={[2, 3, 2, 4, 3, 5, 4, 6, 5, 7]} /></Card>
  </div>
);

export const Tones = () => (
  <div style={grid}>
    <Card title={null} description={null}><Stat label="Requests" value="1.2M" delta={12.4} /></Card>
    <Card title={null} description={null}><Stat label="Errors" value="37" delta={-18} tone="danger" /></Card>
    <Card title={null} description={null}><Stat label="Queue" value="4" delta={0} tone="neutral" /></Card>
  </div>
);

export const WithIcon = () => (
  <div style={grid}>
    <Card title={null} description={null}><Stat icon={<Icons.Play />} label="Test runs" value="1,284" delta={6.3} /></Card>
    <Card title={null} description={null}><Stat icon={<Icons.GitBranch />} label="Open branches" value="17" /></Card>
    <Card title={null} description={null}><Stat icon={<Icons.Sparkles />} label="Apollo edits" value="96" tone="ai" delta={9.8} /></Card>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...grid, background: "var(--color-hz-canvas)" }}>
      <Card title={null} description={null}><Stat label="p95 latency" value="182" unit="ms" delta={-4.2} spark={[22, 21, 23, 20, 19, 21, 18, 17, 18, 16, 15, 14]} /></Card>
      <Card title={null} description={null}><Stat label="Requests" value="1.2M" delta={12.4} /></Card>
      <Card title={null} description={null}><Stat label="Errors" value="37" delta={-18} tone="danger" /></Card>
    </div>
  </HorizonProvider>
);
