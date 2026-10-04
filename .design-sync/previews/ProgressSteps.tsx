import { HorizonProvider, ProgressSteps } from "@horizonloop/ui";

const pad = { padding: 16 } as const;
const BUILD = [
  { id: "a", label: "Resolve dependencies", description: "42 packages", status: "done" as const },
  { id: "b", label: "Compile", description: "1 error", status: "error" as const },
  { id: "c", label: "Run tests", status: "active" as const },
  { id: "d", label: "Package", status: "pending" as const },
];

export const Horizontal = () => (
  <div style={pad}>
    <ProgressSteps />
  </div>
);

export const Vertical = () => (
  <div style={pad}>
    <ProgressSteps orientation="vertical" steps={BUILD} />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)", display: "flex", flexDirection: "column", gap: 24 }}>
      <ProgressSteps />
      <ProgressSteps orientation="vertical" steps={BUILD} />
    </div>
  </HorizonProvider>
);
