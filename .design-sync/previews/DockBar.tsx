import { DockBar, DockPanel, HorizonProvider, Icons } from "@horizonloop/ui";

const LEFT = {
  top: [
    { id: "files", label: "Files", icon: <Icons.FolderTree /> },
    { id: "history", label: "History", icon: <Icons.GitCommit /> },
    { id: "outline", label: "Outline", icon: <Icons.Tree /> },
  ],
  bottom: [
    { id: "console", label: "Console", icon: <Icons.Terminal /> },
    { id: "issues", label: "Issues", icon: <Icons.Warning />, badge: 3 },
  ],
};
const RIGHT = {
  top: [
    { id: "apollo", label: "Apollo", icon: <Icons.Sparkles /> },
    { id: "database", label: "Database", icon: <Icons.Database /> },
    { id: "build", label: "Build", icon: <Icons.Build /> },
  ],
  bottom: [{ id: "notifications", label: "Notifications", icon: <Icons.Bell />, badge: 2 }],
};

const row = { display: "flex", gap: 24, padding: 16, height: 340, alignItems: "stretch" } as const;
const cap = "text-hz-xs text-hz-fg-subtle";

export const LeftAndRight = () => (
  <div style={row}>
    <div className="flex flex-col gap-2"><span className={cap}>Left, Files open</span><div className="flex flex-1"><DockBar top={LEFT.top} bottom={LEFT.bottom} defaultActive="files" /></div></div>
    <div className="flex flex-col gap-2"><span className={cap}>Right, Apollo open</span><div className="flex flex-1"><DockBar side="right" top={RIGHT.top} bottom={RIGHT.bottom} defaultActive="apollo" /></div></div>
    <div className="flex flex-col gap-2"><span className={cap}>Nothing open</span><div className="flex flex-1"><DockBar top={LEFT.top} bottom={LEFT.bottom} defaultActive={null} /></div></div>
  </div>
);

export const MultiplePressed = () => (
  <div style={row}>
    <div className="flex flex-col gap-2"><span className={cap}>Files and Console open together</span><div className="flex flex-1"><DockBar top={LEFT.top} bottom={LEFT.bottom} pressed={["files", "console"]} /></div></div>
    <div className="flex flex-col gap-2"><span className={cap}>Disabled item</span><div className="flex flex-1"><DockBar side="right" top={[...RIGHT.top.slice(0, 2), { ...RIGHT.top[2], disabled: true }]} bottom={RIGHT.bottom} defaultActive="database" /></div></div>
  </div>
);

export const WithToolWindow = () => (
  <div style={{ ...row, gap: 6 }}>
    <DockBar top={LEFT.top} bottom={LEFT.bottom} defaultActive="files" />
    <DockPanel className="w-64" />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, gap: 6, background: "var(--color-hz-canvas)" }}>
      <DockBar top={LEFT.top} bottom={LEFT.bottom} defaultActive="files" />
      <DockPanel className="w-64" />
      <div className="flex-1" />
      <DockBar side="right" top={RIGHT.top} bottom={RIGHT.bottom} defaultActive="apollo" />
    </div>
  </HorizonProvider>
);
