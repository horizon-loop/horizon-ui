import { HorizonProvider, Icons, TabPanel, Tabs } from "@horizonloop/ui";

const pad = { padding: 16, display: "flex", flexDirection: "column", gap: 12 } as const;
const ITEMS = [
  { value: "overview", label: "Overview" },
  { value: "changes", label: "Changes", count: 12 },
  { value: "checks", label: "Checks" },
  { value: "files", label: "Files" },
];

export const Pill = () => (
  <div style={pad}>
    <Tabs aria-label="Run" items={ITEMS} defaultValue="changes">
      <TabPanel value="overview">Overview of the current run.</TabPanel>
      <TabPanel value="changes">12 files changed across 3 modules.</TabPanel>
      <TabPanel value="checks">All checks passed.</TabPanel>
      <TabPanel value="files">48 files in the working tree.</TabPanel>
    </Tabs>
  </div>
);

export const Underline = () => (
  <div style={pad}>
    <Tabs aria-label="Run" items={ITEMS} variant="underline" defaultValue="checks">
      <TabPanel value="overview">Overview of the current run.</TabPanel>
      <TabPanel value="changes">12 files changed across 3 modules.</TabPanel>
      <TabPanel value="checks">All checks passed.</TabPanel>
      <TabPanel value="files">48 files in the working tree.</TabPanel>
    </Tabs>
  </div>
);

export const ClosableEditorTabs = () => (
  <div style={pad}>
    <Tabs
      aria-label="Open files"
      variant="underline"
      size="sm"
      defaultValue="invoice"
      items={[
        { value: "invoice", label: "InvoiceService.kt", icon: <Icons.FileCode />, closable: true },
        { value: "rates", label: "RateTable.kt", icon: <Icons.FileCode />, closable: true },
        { value: "config", label: "build.config", icon: <Icons.File />, disabled: true },
      ]}
    />
  </div>
);

export const WithIconsAndCounts = () => (
  <div style={pad}>
    <Tabs
      aria-label="Workspace"
      defaultValue="runs"
      items={[
        { value: "agents", label: "Agents", icon: <Icons.Bot /> },
        { value: "runs", label: "Runs", icon: <Icons.Play />, count: 4 },
        { value: "evals", label: "Evals", icon: <Icons.Test /> },
      ]}
    />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <Tabs aria-label="Run" items={ITEMS} defaultValue="changes" />
      <Tabs aria-label="Run" items={ITEMS} variant="underline" defaultValue="checks" />
    </div>
  </HorizonProvider>
);
