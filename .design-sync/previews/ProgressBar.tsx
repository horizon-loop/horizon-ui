import { HorizonProvider, ProgressBar } from "@horizonloop/ui";

const col = { padding: 16, display: "flex", flexDirection: "column", gap: 16 } as const;

export const Default = () => (
  <div style={col}>
    <ProgressBar />
    <ProgressBar indeterminate label="Resolving dependencies" />
  </div>
);

export const Tones = () => (
  <div style={col}>
    <ProgressBar tone="ink" value={20} label="Downloading index" showValue />
    <ProgressBar tone="accent" value={35} label="Uploading artifacts" showValue />
    <ProgressBar tone="success" value={100} label="Tests passed" showValue />
    <ProgressBar tone="warning" value={65} label="Disk usage" showValue />
    <ProgressBar tone="danger" value={92} label="Memory" showValue />
    <ProgressBar tone="ai" value={50} label="Apollo thinking" />
  </div>
);

export const Sizes = () => (
  <div style={col}>
    <ProgressBar size="xs" value={45} label="Extra small" />
    <ProgressBar size="sm" value={45} label="Small" />
    <ProgressBar size="md" value={45} label="Medium" />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <ProgressBar tone="accent" value={35} label="Uploading artifacts" showValue />
      <ProgressBar tone="success" value={100} label="Tests passed" showValue />
      <ProgressBar tone="ai" value={50} label="Apollo thinking" />
      <ProgressBar indeterminate label="Resolving dependencies" />
    </div>
  </HorizonProvider>
);
