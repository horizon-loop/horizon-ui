import { HorizonProvider, Loader } from "@horizonloop/ui";

const grid = { padding: 16, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 } as const;
const VARIANTS = ["wave", "dots", "orbit", "arc"] as const;

export const Variants = () => (
  <div style={grid}>
    <Loader variant="wave" label="Loading files" />
    <Loader variant="dots" label="Connecting" />
    <Loader variant="orbit" label="Indexing" />
    <Loader variant="arc" label="Building" />
  </div>
);

export const ApolloTone = () => (
  <div style={grid}>
    {VARIANTS.map((v) => <Loader key={v} variant={v} tone="ai" label="Apollo is thinking" />)}
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...grid, background: "var(--color-hz-canvas)" }}>
      <Loader variant="wave" label="Loading files" />
      <Loader variant="dots" label="Connecting" />
      <Loader variant="orbit" tone="ai" label="Apollo is thinking" />
      <Loader variant="arc" tone="ai" label="Apollo is thinking" />
    </div>
  </HorizonProvider>
);
