import { Breadcrumbs, HorizonProvider } from "@horizonloop/ui";

const pad = { padding: 16, display: "flex", flexDirection: "column", gap: 12 } as const;

export const Default = () => (
  <div style={pad}>
    <Breadcrumbs />
  </div>
);

export const AllItems = () => (
  <div style={pad}>
    <Breadcrumbs maxItems={10} />
  </div>
);

export const OverflowMenuOpen = () => (
  <div style={{ ...pad, paddingBottom: 190 }}>
    <Breadcrumbs maxItems={3} defaultOverflowOpen />
  </div>
);

export const Sizes = () => (
  <div style={pad}>
    <Breadcrumbs maxItems={10} size="md" />
    <Breadcrumbs maxItems={10} size="sm" />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <Breadcrumbs />
      <Breadcrumbs maxItems={10} size="sm" />
    </div>
  </HorizonProvider>
);
