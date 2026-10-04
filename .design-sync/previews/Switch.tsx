import { HorizonProvider, Switch } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 12, padding: 16, width: 300 } as const;

export const Default = () => (
  <div style={col}>
    <Switch>Auto-save</Switch>
    <Switch defaultChecked>Power save mode</Switch>
  </div>
);

export const Sizes = () => (
  <div style={col}>
    <Switch size="md" defaultChecked>Medium</Switch>
    <Switch size="sm" defaultChecked>Compact</Switch>
    <Switch size="sm">Compact off</Switch>
  </div>
);

export const States = () => (
  <div style={col}>
    <Switch state="hover">Hover</Switch>
    <Switch state="focused" defaultChecked>Focused</Switch>
    <Switch disabled>Disabled</Switch>
    <Switch disabled defaultChecked>Disabled on</Switch>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <Switch>Auto-save</Switch>
      <Switch defaultChecked>Power save mode</Switch>
      <Switch size="sm" defaultChecked>Compact</Switch>
      <Switch disabled defaultChecked>Disabled on</Switch>
    </div>
  </HorizonProvider>
);
