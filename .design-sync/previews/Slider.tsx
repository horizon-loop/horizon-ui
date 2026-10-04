import { HorizonProvider, Slider } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 24, padding: 16, width: 340 } as const;
const int = (v: number) => String(v);

export const Default = () => (
  <div style={col}>
    <Slider aria-label="Temperature" defaultValue={[0.7]} />
    <Slider aria-label="Context budget" tone="ai" defaultValue={[1.2]} />
  </div>
);

export const RangeAndMarks = () => (
  <div style={col}>
    <Slider aria-label="Coverage range" defaultValue={[20, 80]} min={0} max={100} step={1} format={int} />
    <Slider aria-label="Steps" defaultValue={[50]} min={0} max={100} step={25} marks={[0, 25, 50, 75, 100]} format={int} />
  </div>
);

export const States = () => (
  <div style={col}>
    <div style={{ paddingTop: 24 }}><Slider aria-label="Pressed" state="pressed" defaultValue={[1.0]} /></div>
    <Slider aria-label="Disabled" disabled defaultValue={[0.4]} />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <Slider aria-label="Temperature" defaultValue={[0.7]} />
      <Slider aria-label="Context budget" tone="ai" defaultValue={[1.2]} />
      <Slider aria-label="Coverage range" defaultValue={[20, 80]} min={0} max={100} step={1} format={int} />
    </div>
  </HorizonProvider>
);
