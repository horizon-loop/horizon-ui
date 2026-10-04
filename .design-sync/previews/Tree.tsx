import { HorizonProvider, Tree } from "@horizonloop/ui";

const pad = { padding: 16, maxWidth: 340 } as const;
const P = "billing/src/main/kotlin";

const PROJECT = [
  { id: "billing", label: "billing-service", kind: "module" as const, children: [
    { id: "billing/src", label: "src", kind: "folder" as const, children: [
      { id: "billing/src/main", label: "main", kind: "folder" as const, children: [
        { id: P, label: "kotlin", kind: "source-folder" as const, children: [
          { id: `${P}/Application.kt`, label: "Application.kt", kind: "kotlin" as const },
          { id: `${P}/InvoiceService.kt`, label: "InvoiceService.kt", kind: "kotlin" as const },
          { id: `${P}/RateTable.kt`, label: "RateTable.kt", kind: "kotlin" as const },
        ] },
        { id: "billing/src/main/resources", label: "resources", kind: "resources" as const, children: [
          { id: "billing/src/main/resources/application.yaml", label: "application.yaml", kind: "yaml" as const },
        ] },
      ] },
      { id: "billing/src/test", label: "test", kind: "test-folder" as const, children: [
        { id: "billing/src/test/InvoiceServiceTest.kt", label: "InvoiceServiceTest.kt", kind: "kotlin" as const },
      ] },
    ] },
    { id: "billing/README.md", label: "README.md", kind: "md" as const },
  ] },
];
const EXPANDED = ["billing", "billing/src", "billing/src/main", P, "billing/src/main/resources"];

const VCS = [
  { id: "app", label: "app", kind: "module" as const, children: [
    { id: "app/src", label: "src", kind: "folder" as const, children: [
      { id: "app/src/InvoiceService.kt", label: "InvoiceService.kt", kind: "kotlin" as const, status: "modified" as const, meta: "M" },
      { id: "app/src/RateTable.kt", label: "RateTable.kt", kind: "kotlin" as const, status: "added" as const, meta: "A" },
      { id: "app/src/LegacyClient.kt", label: "LegacyClient.kt", kind: "kotlin" as const, status: "deleted" as const, meta: "D" },
      { id: "app/src/Ledger.kt", label: "Ledger.kt", kind: "kotlin" as const, status: "conflict" as const, meta: "C" },
      { id: "app/src/Locked.kt", label: "Locked.kt", kind: "kotlin" as const, disabled: true },
    ] },
    { id: "app/dist", label: "dist", kind: "folder" as const, status: "ignored" as const, children: [] },
    { id: "app/README.md", label: "README.md", kind: "md" as const },
  ] },
];

export const ProjectTree = () => (
  <div style={pad}>
    <Tree aria-label="Project" nodes={PROJECT} defaultExpanded={EXPANDED} defaultSelected={`${P}/InvoiceService.kt`} />
  </div>
);

export const VcsStatus = () => (
  <div style={pad}>
    <Tree aria-label="Changes" nodes={VCS} defaultExpanded={["app", "app/src"]} defaultSelected="app/src/InvoiceService.kt" />
  </div>
);

export const UnfocusedSelection = () => (
  <div style={pad}>
    <Tree aria-label="Changes" nodes={VCS} defaultExpanded={["app", "app/src"]} defaultSelected="app/src/RateTable.kt" focused={false} />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, maxWidth: "none", background: "var(--color-hz-canvas)" }}>
      <Tree aria-label="Changes" nodes={VCS} defaultExpanded={["app", "app/src"]} defaultSelected="app/src/InvoiceService.kt" />
    </div>
  </HorizonProvider>
);
