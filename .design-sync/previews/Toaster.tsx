import { HorizonProvider, Toaster } from "@horizonloop/ui";

const pad = { padding: "16px 16px 32px" } as const;

export const Stack = () => (
  <div style={pad}>
    <Toaster demo />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <Toaster demo />
    </div>
  </HorizonProvider>
);
