import { FormField, HorizonProvider, TextArea } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 12, padding: 16, width: 380 } as const;

export const Default = () => (
  <div style={col}>
    <TextArea placeholder="Describe the change…" aria-label="Description" />
    <TextArea defaultValue={"Refactor InvoiceService to use RateTable.\nRate lookup moves out of the service layer."} aria-label="Commit message" />
  </div>
);

export const States = () => (
  <div style={col}>
    <TextArea state="focused" mono defaultValue={"val rate = table.lookup(plan)\nval total = rate * units"} aria-label="Snippet" />
    <TextArea disabled defaultValue="Locked while the review is open" aria-label="Disabled" />
  </div>
);

export const InFormField = () => (
  <div style={col}>
    <FormField label="Commit message" message="Summary line is over 72 characters" validation="error" required>
      <TextArea defaultValue={"Refactor InvoiceService so that every rate lookup goes through the new RateTable\n\nKeeps old behaviour."} />
    </FormField>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <TextArea placeholder="Describe the change…" aria-label="Description" />
      <TextArea state="focused" mono defaultValue={"val rate = table.lookup(plan)\nval total = rate * units"} aria-label="Snippet" />
    </div>
  </HorizonProvider>
);
