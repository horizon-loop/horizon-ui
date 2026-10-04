import { Checkbox, HorizonProvider } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 12, padding: 16, width: 320 } as const;

export const Default = () => (
  <div style={col}>
    <Checkbox>Optimize imports on the fly</Checkbox>
    <Checkbox defaultChecked description="Runs the formatter before every commit">Format on save</Checkbox>
    <Checkbox defaultChecked="indeterminate">Select all modules</Checkbox>
  </div>
);

export const States = () => (
  <div style={col}>
    <Checkbox state="hover">Hover</Checkbox>
    <Checkbox state="focused" defaultChecked>Focused</Checkbox>
    <Checkbox state="pressed">Pressed</Checkbox>
    <Checkbox disabled>Disabled</Checkbox>
    <Checkbox disabled defaultChecked>Disabled checked</Checkbox>
  </div>
);

export const SettingsGroup = () => (
  <div style={col}>
    <div className="text-hz-sm font-medium text-hz-fg">Before commit</div>
    <Checkbox defaultChecked>Reformat code</Checkbox>
    <Checkbox defaultChecked>Run unit tests in billing-service</Checkbox>
    <Checkbox>Check TODO comments</Checkbox>
    <Checkbox description="Apollo summarizes the staged diff">Generate commit message</Checkbox>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <Checkbox>Optimize imports on the fly</Checkbox>
      <Checkbox defaultChecked description="Runs the formatter before every commit">Format on save</Checkbox>
      <Checkbox defaultChecked="indeterminate">Select all modules</Checkbox>
      <Checkbox disabled defaultChecked>Disabled checked</Checkbox>
    </div>
  </HorizonProvider>
);
