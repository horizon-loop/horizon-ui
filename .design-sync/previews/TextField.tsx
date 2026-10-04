import { FormField, HorizonProvider, Icons, TextField } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 12, padding: 16, width: 360 } as const;

export const Default = () => (
  <div style={col}>
    <TextField defaultValue="feature/rate-table" aria-label="Branch name" />
    <TextField placeholder="Search files" leading={<Icons.Search />} aria-label="Search files" />
    <TextField mono defaultValue="src/billing/RateTable.kt" aria-label="Path" />
    <TextField clearable defaultValue="rate table" aria-label="Filter" />
  </div>
);

export const States = () => (
  <div style={col}>
    <TextField state="hover" defaultValue="Hover" aria-label="Hover" />
    <TextField state="focused" defaultValue="Focused" aria-label="Focused" />
    <TextField disabled defaultValue="Disabled" aria-label="Disabled" />
  </div>
);

export const Sizes = () => (
  <div style={col}>
    <TextField size="sm" defaultValue="Small" aria-label="Small" />
    <TextField size="md" defaultValue="Medium" aria-label="Medium" />
    <TextField size="lg" defaultValue="Large" aria-label="Large" />
  </div>
);

export const InFormField = () => (
  <div style={col}>
    <FormField label="Branch name" message="A branch with this name already exists" validation="error" required>
      <TextField defaultValue="feature/rate-table" />
    </FormField>
    <FormField label="Display name" hint="Shown in the sidebar">
      <TextField defaultValue="Billing service" />
    </FormField>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <TextField defaultValue="feature/rate-table" aria-label="Branch name" />
      <TextField state="focused" defaultValue="Focused" aria-label="Focused" />
      <FormField label="Branch name" message="Name is available" validation="success">
        <TextField defaultValue="feature/rates" />
      </FormField>
    </div>
  </HorizonProvider>
);
