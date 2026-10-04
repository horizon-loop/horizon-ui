import { DockPanel, HorizonProvider, IconButton, Icons, ProblemsList, Terminal } from "@horizonloop/ui";

const row = { display: "flex", gap: 16, padding: 16, paddingBottom: 24, height: 360 } as const;

export const ProjectTree = () => (
  <div style={row}>
    <DockPanel className="w-72" />
    <DockPanel className="flex-1" title="Issues" defaultActiveTab="file" tabs={[{ id: "file", label: "This file", count: 3 }, { id: "project", label: "All files", count: 7 }]}>
      <ProblemsList className="h-full" />
    </DockPanel>
  </div>
);

export const ConsoleWithTabs = () => (
  <div style={{ ...row, height: 300 }}>
    <DockPanel
      className="flex-1" title="Run" defaultActiveTab="console"
      tabs={[{ id: "console", label: "Console" }, { id: "issues", label: "Issues", count: 3 }]}
      actions={<><IconButton size="sm" icon={<Icons.Play />} label="Rerun" /><IconButton size="sm" icon={<Icons.Minus />} label="Hide" /></>}
    >
      <Terminal className="h-full" />
    </DockPanel>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, paddingBottom: 32, background: "var(--color-hz-canvas)" }}>
      <DockPanel className="w-72" />
      <DockPanel className="flex-1" title="Run" defaultActiveTab="console" tabs={[{ id: "console", label: "Console" }, { id: "issues", label: "Issues", count: 3 }]}>
        <Terminal className="h-full" />
      </DockPanel>
    </div>
  </HorizonProvider>
);
