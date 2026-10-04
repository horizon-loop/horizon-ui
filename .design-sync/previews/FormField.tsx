import { FormField, HorizonProvider, Select, Switch, TextArea, TextField } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 16, padding: 16, width: 380 } as const;

export const Validation = () => (
  <div style={col}>
    <FormField label="Branch name" message="Used as the git branch name">
      <TextField defaultValue="feature/rate-table" />
    </FormField>
    <FormField label="Branch name" message="A branch with this name already exists" validation="error" required>
      <TextField defaultValue="main" />
    </FormField>
    <FormField label="Branch name" message="Branch names are usually lowercase" validation="warning">
      <TextField defaultValue="Feature/Rate-Table" />
    </FormField>
    <FormField label="Branch name" message="Name is available" validation="success">
      <TextField defaultValue="feature/rates" />
    </FormField>
  </div>
);

export const Horizontal = () => (
  <div style={col}>
    <FormField label="Display name" hint="Shown in the sidebar" orientation="horizontal">
      <TextField defaultValue="Billing service" />
    </FormField>
    <FormField label="Runtime" orientation="horizontal">
      <Select
        aria-label="Runtime"
        options={[
          { value: "runtime-21", label: "Runtime 21 · LTS" },
          { value: "runtime-17", label: "Runtime 17 · LTS" },
        ]}
        defaultValue="runtime-21"
      />
    </FormField>
  </div>
);

export const WithOtherControls = () => (
  <div style={col}>
    <FormField label="Commit message" hint="First line becomes the summary" required>
      <TextArea defaultValue={"Refactor InvoiceService to use RateTable\n\nMoves rate lookup out of the service layer."} />
    </FormField>
    <FormField label="Notifications">
      <Switch defaultChecked>Notify when the build finishes</Switch>
    </FormField>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <FormField label="Branch name" message="A branch with this name already exists" validation="error" required>
        <TextField defaultValue="main" />
      </FormField>
      <FormField label="Branch name" message="Name is available" validation="success">
        <TextField defaultValue="feature/rates" />
      </FormField>
      <FormField label="Display name" hint="Shown in the sidebar" orientation="horizontal">
        <TextField defaultValue="Billing service" />
      </FormField>
    </div>
  </HorizonProvider>
);
