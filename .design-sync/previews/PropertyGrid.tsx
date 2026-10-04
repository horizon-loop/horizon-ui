import { HorizonProvider, PropertyGrid } from "@horizonloop/ui";

const pad = { padding: 16, maxWidth: 420 } as const;

const SERVICE = [
  { key: "Name", value: "billing-service", group: "General", editable: true },
  { key: "Type", value: "Web service", group: "General" },
  { key: "Visibility", value: "Internal", group: "General" },
  { key: "Heap", value: "2.4 GB", mono: true, group: "Runtime" },
  { key: "Threads", value: "128", mono: true, group: "Runtime" },
  { key: "GC", value: "Concurrent", group: "Runtime" },
];

export const Grouped = () => <div style={pad}><PropertyGrid rows={SERVICE} /></div>;

export const CollapsibleGroups = () => (
  <div style={pad}>
    <PropertyGrid rows={SERVICE} collapsibleGroups defaultOpenGroups={["General"]} />
  </div>
);

export const FlatEditable = () => (
  <div style={pad}>
    <PropertyGrid
      rows={[
        { key: "Branch", value: "main", mono: true },
        { key: "Commit", value: "9f3c2a1", mono: true, editable: true },
        { key: "Author", value: "Ada Lovelace" },
        { key: "Changed files", value: "6", mono: true },
        { key: "Reviewer", value: "Apollo" },
      ]}
    />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, maxWidth: "none", background: "var(--color-hz-canvas)" }}>
      <PropertyGrid rows={SERVICE} collapsibleGroups />
    </div>
  </HorizonProvider>
);
