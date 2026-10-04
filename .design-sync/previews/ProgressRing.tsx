import { HorizonProvider, Icons, ProgressRing } from "@horizonloop/ui";

const row = { padding: 16, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 24 } as const;

export const Default = () => (
  <div style={row}>
    <ProgressRing />
  </div>
);

export const Tones = () => (
  <div style={row}>
    <ProgressRing size={56} stroke={5} value={35} tone="success" label="Tests" />
    <ProgressRing size={56} stroke={5} value={72} tone="accent" label="Upload" />
    <ProgressRing size={56} stroke={5} value={88} tone="warning" label="Disk" />
    <ProgressRing size={56} stroke={5} value={64} tone="danger" label="Errors" />
    <ProgressRing size={56} stroke={5} value={50} tone="ai" label="Apollo" />
  </div>
);

export const SizesAndContent = () => (
  <div style={row}>
    <ProgressRing size={32} stroke={3} value={40} />
    <ProgressRing size={48} stroke={4} value={60} />
    <ProgressRing size={72} stroke={6} value={88} tone="warning" />
    <ProgressRing size={56} stroke={5} value={64} tone="danger"><Icons.Error className="size-4" /></ProgressRing>
    <ProgressRing size={40} indeterminate />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)" }}>
      <ProgressRing size={56} stroke={5} value={35} tone="success" />
      <ProgressRing size={56} stroke={5} value={72} tone="accent" />
      <ProgressRing size={72} stroke={6} value={88} tone="warning" />
      <ProgressRing size={56} stroke={5} value={50} tone="ai" />
      <ProgressRing size={56} stroke={5} value={64} tone="danger"><Icons.Error className="size-4" /></ProgressRing>
    </div>
  </HorizonProvider>
);
