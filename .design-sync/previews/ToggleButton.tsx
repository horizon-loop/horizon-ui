import { HorizonProvider, Icons, ToggleButton } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: 16 } as const;

export const OffAndOn = () => (
  <div style={row}>
    <ToggleButton>Wrap</ToggleButton>
    <ToggleButton defaultPressed>Match case</ToggleButton>
  </div>
);

export const WithIcons = () => (
  <div style={row}>
    <ToggleButton leading={<Icons.Eye />} defaultPressed>Show whitespace</ToggleButton>
    <ToggleButton leading={<Icons.Pin />}>Pin output</ToggleButton>
    <ToggleButton leading={<Icons.Sparkles />}>Inline suggestions</ToggleButton>
  </div>
);

export const Sizes = () => (
  <div style={row}>
    <ToggleButton size="sm" defaultPressed>Regex</ToggleButton>
    <ToggleButton size="md" defaultPressed>Regex</ToggleButton>
    <ToggleButton size="lg" defaultPressed>Regex</ToggleButton>
  </div>
);

export const States = () => (
  <div style={row}>
    <ToggleButton state="hover">Hover</ToggleButton>
    <ToggleButton state="focused">Focused</ToggleButton>
    <ToggleButton disabled>Disabled</ToggleButton>
    <ToggleButton disabled defaultPressed>Disabled on</ToggleButton>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)" }}>
      <ToggleButton>Wrap</ToggleButton>
      <ToggleButton defaultPressed>Match case</ToggleButton>
      <ToggleButton leading={<Icons.Eye />} defaultPressed>Show whitespace</ToggleButton>
    </div>
  </HorizonProvider>
);
