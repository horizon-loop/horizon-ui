import { ErrorCard, HorizonProvider } from "@horizonloop/ui";

const pad = { padding: 16 } as const;
const noop = () => {};

export const Default = () => (
  <div style={pad}>
    <ErrorCard />
  </div>
);

export const StackExpanded = () => (
  <div style={pad}>
    <ErrorCard defaultOpen />
  </div>
);

export const WithActions = () => (
  <div style={pad}>
    <ErrorCard title="Sync failed" message="The remote rejected the push." onRetry={noop} onReport={noop} />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <ErrorCard />
    </div>
  </HorizonProvider>
);
