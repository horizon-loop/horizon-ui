import { Badge, FormField, HorizonProvider, SegmentedControl, SettingsLayout, Switch } from "@horizonloop/ui";

const frame = { height: 640, display: "flex" } as const;

const TREE = [
  { id: "workspace", label: "Workspace", children: [{ id: "workspace-appearance", label: "Appearance" }, { id: "workspace-shortcuts", label: "Shortcuts" }] },
  { id: "editor", label: "Editor", children: [{ id: "editor-general", label: "General" }, { id: "editor-font", label: "Font" }, { id: "editor-theme", label: "Theme" }, { id: "editor-formatting", label: "Formatting" }] },
  { id: "extensions", label: "Extensions", badge: <Badge size="sm" tone="neutral">12</Badge> },
  { id: "source", label: "Source control", children: [{ id: "source-git", label: "Git" }, { id: "source-remotes", label: "Remotes" }] },
  { id: "build", label: "Build" },
  { id: "apollo", label: "Apollo", children: [{ id: "apollo-models", label: "Models" }, { id: "apollo-context", label: "Context" }, { id: "apollo-permissions", label: "Permissions" }] },
];

export const ApolloModels = () => (
  <div style={frame}><SettingsLayout className="flex-1" /></div>
);

export const SearchModified = () => (
  <div style={frame}><SettingsLayout className="flex-1" search="mo" modified /></div>
);

export const EditorGeneral = () => (
  <div style={frame}>
    <SettingsLayout className="flex-1" tree={TREE} defaultSelected="editor-general" modified>
      <div className="flex max-w-xl flex-col gap-6">
        <FormField label="Indent" hint="Applied to new files">
          <SegmentedControl aria-label="Indent" options={[{ value: "2", label: "2 spaces" }, { value: "4", label: "4 spaces" }, { value: "tab", label: "Tabs" }]} defaultValue="4" />
        </FormField>
        <div className="flex flex-col gap-3">
          <Switch size="sm" defaultChecked>Show line numbers</Switch>
          <Switch size="sm" defaultChecked>Show minimap</Switch>
          <Switch size="sm">Wrap long lines</Switch>
          <Switch size="sm" defaultChecked>Format on save</Switch>
        </div>
      </div>
    </SettingsLayout>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...frame, background: "var(--color-hz-canvas)" }}>
      <SettingsLayout className="flex-1" modified />
    </div>
  </HorizonProvider>
);
