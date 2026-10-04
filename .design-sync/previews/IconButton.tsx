import { HorizonProvider, IconButton, Icons } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: 16 } as const;

export const Variants = () => (
  <div style={row}>
    <IconButton icon={<Icons.Settings />} label="Settings" />
    <IconButton icon={<Icons.Play />} label="Run" variant="secondary" />
    <IconButton icon={<Icons.Sparkles />} label="Ask Apollo" variant="ai" />
  </div>
);

export const Selected = () => (
  <div style={row}>
    <IconButton icon={<Icons.Filter />} label="Filter" selected />
    <IconButton icon={<Icons.Filter />} label="Filter" variant="secondary" selected />
    <IconButton icon={<Icons.Pin />} label="Pin tab" selected />
  </div>
);

export const Sizes = () => (
  <div style={row}>
    <IconButton icon={<Icons.Refresh />} size="sm" label="Refresh" variant="secondary" />
    <IconButton icon={<Icons.Refresh />} size="md" label="Refresh" variant="secondary" />
    <IconButton icon={<Icons.Refresh />} size="lg" label="Refresh" variant="secondary" />
  </div>
);

export const States = () => (
  <div style={row}>
    <IconButton icon={<Icons.Settings />} label="Hover" state="hover" variant="secondary" />
    <IconButton icon={<Icons.Settings />} label="Pressed" state="pressed" variant="secondary" />
    <IconButton icon={<Icons.Settings />} label="Focused" state="focused" />
    <IconButton icon={<Icons.Settings />} label="Disabled" disabled />
    <IconButton icon={<Icons.Settings />} label="Loading" loading />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)" }}>
      <IconButton icon={<Icons.Settings />} label="Settings" />
      <IconButton icon={<Icons.Filter />} label="Filter" selected />
      <IconButton icon={<Icons.Play />} label="Run" variant="secondary" />
      <IconButton icon={<Icons.Sparkles />} label="Ask Apollo" variant="ai" />
      <IconButton icon={<Icons.Settings />} label="Disabled" disabled />
    </div>
  </HorizonProvider>
);
