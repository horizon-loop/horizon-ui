import { DeltaPill, HorizonProvider } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: 16 } as const;

export const BySign = () => (
  <div style={row}>
    <DeltaPill value="1.2M" delta={12.4} />
    <DeltaPill value="342ms" delta={-8.1} />
    <DeltaPill value="4" delta={0} />
  </div>
);

export const Tones = () => (
  <div style={row}>
    <DeltaPill value="98%" delta={0.4} tone="ai" />
    <DeltaPill value="37" delta={-18} tone="success" />
    <DeltaPill value="512" delta={22.5} tone="accent" />
    <DeltaPill value="14" delta={3.2} tone="warning" />
    <DeltaPill value="61" delta={1.1} tone="info" />
  </div>
);

export const DeltaOnly = () => (
  <div style={row}>
    <DeltaPill delta={4.2} />
    <DeltaPill delta={-2.7} />
    <DeltaPill delta={0} />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)" }}>
      <DeltaPill value="1.2M" delta={12.4} />
      <DeltaPill value="342ms" delta={-8.1} />
      <DeltaPill value="98%" delta={0.4} tone="ai" />
      <DeltaPill value="4" delta={0} />
    </div>
  </HorizonProvider>
);
