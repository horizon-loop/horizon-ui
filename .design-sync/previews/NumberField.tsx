import { FormField, HorizonProvider, NumberField } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 12, padding: 16, width: 280 } as const;

export const Default = () => (
  <div style={col}>
    <NumberField defaultValue={12} unit="px" aria-label="Font size" />
    <NumberField defaultValue={4} aria-label="Indent" />
    <NumberField defaultValue={120} unit="ms" aria-label="Debounce" />
  </div>
);

export const Sizes = () => (
  <div style={col}>
    <NumberField size="sm" defaultValue={4} aria-label="Small" />
    <NumberField size="md" defaultValue={8} aria-label="Medium" />
    <NumberField size="lg" defaultValue={16} aria-label="Large" />
  </div>
);

export const States = () => (
  <div style={col}>
    <FormField label="Max parallel tests" message="Must be 32 or lower" validation="error">
      <NumberField defaultValue={48} />
    </FormField>
    <NumberField disabled defaultValue={8} aria-label="Disabled" />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <NumberField defaultValue={12} unit="px" aria-label="Font size" />
      <NumberField size="sm" defaultValue={4} aria-label="Indent" />
      <NumberField disabled defaultValue={8} aria-label="Disabled" />
    </div>
  </HorizonProvider>
);
