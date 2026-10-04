import { HorizonProvider, Radio, RadioGroup } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 16, padding: 16, width: 380 } as const;

const STRATEGIES = [
  { value: "merge", label: "Merge", description: "Keep every commit and add a merge commit" },
  { value: "rebase", label: "Rebase", description: "Replay commits on top of the target branch" },
  { value: "squash", label: "Squash and merge", description: "Combine all commits into one" },
];

export const Vertical = () => (
  <div style={col}>
    <RadioGroup aria-label="Merge strategy" options={STRATEGIES} defaultValue="rebase" />
  </div>
);

export const Horizontal = () => (
  <div style={col}>
    <RadioGroup aria-label="Layout" orientation="horizontal" defaultValue="b">
      <Radio value="a">Tabs</Radio>
      <Radio value="b">Split</Radio>
      <Radio value="c" disabled>Stacked</Radio>
    </RadioGroup>
  </div>
);

export const Disabled = () => (
  <div style={col}>
    <RadioGroup aria-label="Disabled" disabled defaultValue="merge" options={[{ value: "merge", label: "Merge" }, { value: "rebase", label: "Rebase" }]} />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <RadioGroup aria-label="Merge strategy" options={STRATEGIES} defaultValue="rebase" />
    </div>
  </HorizonProvider>
);
