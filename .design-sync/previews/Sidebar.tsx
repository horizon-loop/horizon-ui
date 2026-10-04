import { Avatar, HorizonProvider, Icons, Kbd, Sidebar } from "@horizonloop/ui";

const frame = "flex overflow-hidden rounded-hz-card bg-hz-canvas";
const pad = { padding: 16 } as const;

const HEADER = (
  <span className="flex items-center gap-2 text-hz-base font-medium text-hz-fg">
    <span aria-hidden="true" className="grid size-6 place-items-center rounded-hz-chip bg-hz-ink-fill text-hz-xs font-semibold text-hz-on-ink">H</span>
    Horizon Loop
  </span>
);
const HEADER_RAIL = <span aria-label="Horizon Loop" className="grid size-6 place-items-center rounded-hz-chip bg-hz-ink-fill text-hz-xs font-semibold text-hz-on-ink">H</span>;
const FOOTER = <span className="flex items-center gap-2"><Avatar name="Ada Lovelace" size={24} status="online" /><span className="text-hz-base text-hz-fg">Ada Lovelace</span></span>;
const FOOTER_RAIL = <Avatar name="Ada Lovelace" size={24} status="online" />;

const SECTIONS = [
  { id: "top", items: [
    { id: "new-chat", label: "New chat", icon: <Icons.Plus /> },
    { id: "search", label: "Search", icon: <Icons.Search />, badge: <Kbd keys={["⌘", "K"]} />, shortcut: ["⌘", "K"] },
  ] },
  { id: "workspace", title: "Workspace", items: [
    { id: "agents", label: "Agents", icon: <Icons.Bot /> },
    { id: "runs", label: "Runs", icon: <Icons.Play />, badge: "4" },
    { id: "datasets", label: "Datasets", icon: <Icons.Database /> },
    { id: "evals", label: "Evals", icon: <Icons.Test /> },
  ] },
  { id: "recents", title: "Recents", items: [
    { id: "r1", label: "Refactor InvoiceService rates" },
    { id: "r2", label: "Explain retry backoff" },
    { id: "r3", label: "Draft schema migration plan" },
  ] },
];

export const Default = () => (
  <div style={pad}>
    <div className={frame} style={{ height: 640 }}><Sidebar /></div>
  </div>
);

export const NestedProjects = () => (
  <div style={pad}>
    <div className={frame} style={{ height: 420 }}>
      <Sidebar
        header={HEADER}
        footer={FOOTER}
        defaultValue="billing-service"
        sections={[{ id: "p", title: "Projects", items: [
          { id: "projects", label: "Projects", icon: <Icons.Folder />, defaultOpen: true, children: [
            { id: "billing-service", label: "billing-service" },
            { id: "web-console", label: "web-console" },
            { id: "rate-engine", label: "rate-engine" },
          ] },
          { id: "pulls", label: "Pull requests", icon: <Icons.GitPullRequest />, badge: "3" },
          { id: "settings", label: "Settings", icon: <Icons.Settings />, badge: "2" },
        ] }]}
      />
    </div>
  </div>
);

export const CollapsedRail = () => (
  <div style={pad}>
    <div className={frame} style={{ height: 480 }}>
      <Sidebar sections={SECTIONS.slice(0, 2)} header={HEADER_RAIL} footer={FOOTER_RAIL} collapsed defaultValue="runs" />
    </div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)", display: "flex", gap: 16 }}>
      <div className={frame} style={{ height: 520 }}><Sidebar sections={SECTIONS} header={HEADER} footer={FOOTER} defaultValue="runs" /></div>
      <div className={frame} style={{ height: 520 }}><Sidebar sections={SECTIONS.slice(0, 2)} header={HEADER_RAIL} footer={FOOTER_RAIL} collapsed defaultValue="runs" /></div>
    </div>
  </HorizonProvider>
);
