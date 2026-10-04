import { FormField, HorizonProvider, TagInput } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 12, padding: 16, width: 380 } as const;
const SUGGESTIONS = ["frontend", "backend", "billing", "urgent", "bug", "docs", "refactor"];

export const Default = () => (
  <div style={col}>
    <TagInput defaultValue={["billing", "refactor"]} suggestions={SUGGESTIONS} aria-label="Labels" />
    <TagInput defaultValue={[]} placeholder="Add a label" suggestions={SUGGESTIONS} aria-label="Empty labels" />
  </div>
);

export const AtLimit = () => (
  <div style={col}>
    <FormField label="Labels" hint="Up to 4 labels">
      <TagInput defaultValue={["frontend", "urgent", "bug", "docs"]} max={4} />
    </FormField>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <TagInput defaultValue={["billing", "refactor"]} suggestions={SUGGESTIONS} aria-label="Labels" />
      <TagInput defaultValue={["frontend", "urgent", "bug", "docs"]} max={4} aria-label="Full labels" />
    </div>
  </HorizonProvider>
);
