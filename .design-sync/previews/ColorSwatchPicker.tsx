import { ColorSwatchPicker, FormField, HorizonProvider } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 16, padding: 16, width: 340 } as const;

export const Default = () => (
  <div style={col}>
    <ColorSwatchPicker aria-label="Label colour" defaultValue="cat-3" />
  </div>
);

export const States = () => (
  <div style={col}>
    <ColorSwatchPicker aria-label="Colour focused" defaultValue="cat-5" state="focused" />
    <ColorSwatchPicker aria-label="Colour hover" defaultValue="cat-6" state="hover" />
    <ColorSwatchPicker aria-label="Colour disabled" defaultValue="cat-1" disabled />
  </div>
);

export const InFormField = () => (
  <div style={col}>
    <FormField label="Project colour" hint="Used for the window accent and run configurations">
      <ColorSwatchPicker aria-label="Project colour" defaultValue="cat-1" />
    </FormField>
    <FormField label="Limited palette">
      <ColorSwatchPicker aria-label="Limited palette" colors={["cat-1", "cat-4", "cat-6", "cat-8"]} defaultValue="cat-4" />
    </FormField>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <ColorSwatchPicker aria-label="Label colour" defaultValue="cat-3" />
      <ColorSwatchPicker aria-label="Colour focused" defaultValue="cat-5" state="focused" />
      <ColorSwatchPicker aria-label="Colour disabled" defaultValue="cat-1" disabled />
    </div>
  </HorizonProvider>
);
