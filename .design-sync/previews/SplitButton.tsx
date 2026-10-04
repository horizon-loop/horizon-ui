import { HorizonProvider, SplitButton } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: 16 } as const;
const DEPLOY = [
  { label: "Deploy to staging", shortcut: "⌘D" },
  { label: "Deploy to production" },
  { label: "Roll back last release" },
];

export const Variants = () => (
  <div style={row}>
    <SplitButton />
    <SplitButton variant="secondary" />
    <SplitButton variant="secondary" menu={DEPLOY}>Deploy</SplitButton>
  </div>
);

export const Sizes = () => (
  <div style={row}>
    <SplitButton size="sm" />
    <SplitButton size="md" />
    <SplitButton size="lg" />
  </div>
);

export const States = () => (
  <div style={row}>
    <SplitButton state="hover" />
    <SplitButton state="pressed" variant="secondary" />
    <SplitButton disabled />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)" }}>
      <SplitButton />
      <SplitButton variant="secondary" />
      <SplitButton disabled />
    </div>
  </HorizonProvider>
);
