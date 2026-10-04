import { HorizonProvider, Radio, RadioGroup } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 16, padding: 16, width: 360 } as const;

export const Default = () => (
  <div style={col}>
    <RadioGroup aria-label="Line endings" defaultValue="lf">
      <Radio value="lf">LF (Unix and macOS)</Radio>
      <Radio value="crlf">CRLF (Windows)</Radio>
      <Radio value="cr" description="Rarely used; kept for legacy files">CR (Classic)</Radio>
    </RadioGroup>
  </div>
);

export const States = () => (
  <div style={col}>
    <RadioGroup aria-label="States" defaultValue="a">
      <Radio value="a" state="focused">Focused</Radio>
      <Radio value="b" state="hover">Hover</Radio>
      <Radio value="c" state="pressed">Pressed</Radio>
      <Radio value="d" disabled>Disabled</Radio>
    </RadioGroup>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <RadioGroup aria-label="Line endings" defaultValue="lf">
        <Radio value="lf">LF (Unix and macOS)</Radio>
        <Radio value="crlf">CRLF (Windows)</Radio>
        <Radio value="cr" disabled>CR (Classic)</Radio>
      </RadioGroup>
    </div>
  </HorizonProvider>
);
