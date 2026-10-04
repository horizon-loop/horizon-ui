import { Button, HorizonProvider, Icons, Kbd } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: 16 } as const;

export const Variants = () => (
  <div style={row}>
    <Button variant="primary">Run tests</Button>
    <Button variant="accent">Accept</Button>
    <Button variant="secondary">Cancel</Button>
    <Button variant="soft">Skip</Button>
    <Button variant="ghost">Search</Button>
    <Button variant="danger">Delete</Button>
    <Button variant="ai" leading={<Icons.Sparkles />}>Ask Apollo</Button>
  </div>
);

export const Sizes = () => (
  <div style={row}>
    <Button variant="primary" size="sm">Small</Button>
    <Button variant="primary" size="md">Medium</Button>
    <Button variant="primary" size="lg">Large</Button>
  </div>
);

export const States = () => (
  <div style={row}>
    <Button variant="secondary" state="hover">Hover</Button>
    <Button variant="secondary" state="pressed">Pressed</Button>
    <Button variant="secondary" state="focused">Focused</Button>
    <Button variant="secondary" disabled>Disabled</Button>
    <Button variant="primary" loading>Deploying</Button>
  </div>
);

export const WithIcons = () => (
  <div style={row}>
    <Button variant="primary" leading={<Icons.Play />}>Run</Button>
    <Button variant="secondary" leading={<Icons.Plus />}>New file</Button>
    <Button variant="ghost" trailing={<Kbd keys={["⌘", "K"]} />}>Search</Button>
    <Button variant="accent" trailing={<Icons.ArrowRight />}>Continue</Button>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)" }}>
      <Button variant="primary">Run tests</Button>
      <Button variant="accent">Accept</Button>
      <Button variant="secondary">Cancel</Button>
      <Button variant="danger">Delete</Button>
      <Button variant="ai" leading={<Icons.Sparkles />}>Ask Apollo</Button>
    </div>
  </HorizonProvider>
);
