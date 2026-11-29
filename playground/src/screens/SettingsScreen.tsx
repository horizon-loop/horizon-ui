import { useState } from "react";
import type { ModelOption } from "@horizonloop/ui";
import {
  AppFrame, Badge, CodeEditor, Dialog, DockPanel, EditorTabs, FormField, ModelPicker, ParameterPanel, SegmentedControl, PathBar, SettingsLayout, StatusBar, Switch, TitleBar,
} from "@horizonloop/ui";

/** Open on first render only when one screen is shown alone (screenshots). In the gallery the dialog starts closed and the Settings key opens it. */
const SINGLE = typeof location === "undefined" || new URLSearchParams(location.search).has("section");

const TREE = [
  { id: "workspace", label: "Workspace", children: [{ id: "workspace-appearance", label: "Appearance" }, { id: "workspace-shortcuts", label: "Shortcuts" }] },
  { id: "editor", label: "Editor", children: [{ id: "editor-general", label: "General" }, { id: "editor-font", label: "Font" }, { id: "editor-theme", label: "Theme" }, { id: "editor-formatting", label: "Formatting" }] },
  { id: "extensions", label: "Extensions", badge: <Badge size="sm" tone="neutral">12</Badge> },
  { id: "source", label: "Source control", children: [{ id: "source-git", label: "Git" }, { id: "source-remotes", label: "Remotes" }] },
  { id: "build", label: "Build" },
  { id: "apollo", label: "Apollo", children: [{ id: "apollo-models", label: "Models" }, { id: "apollo-context", label: "Context" }, { id: "apollo-permissions", label: "Permissions" }] },
];

const MODEL_TIERS: ModelOption[] = [
  { id: "apollo-deep", name: "Apollo Deep", description: "Hardest refactors and long investigations", context: "200K", badge: "Most capable", speed: 1, intelligence: 3 },
  { id: "apollo-balanced", name: "Apollo Balanced", description: "Everyday edits, reviews and tests", context: "200K", speed: 2, intelligence: 2 },
  { id: "apollo-fast", name: "Apollo Fast", description: "Quick questions and small fixes", context: "128K", badge: "Fastest", speed: 3, intelligence: 1 },
];

const APPROVAL = [
  { value: "ask", label: "Ask every time" },
  { value: "edits", label: "Allow edits" },
  { value: "all", label: "Allow all" },
];

const FIELDS = [
  { id: "temperature", label: "Temperature", min: 0, max: 2, step: 0.1, value: 0.7, hint: "Lower is more precise" },
  { id: "maxOutput", label: "Maximum output", min: 1, max: 64, step: 1, value: 16, format: (v: number) => `${v}K tokens`, hint: "Longest single answer" },
];
const OPTIONS = [
  { id: "stream", label: "Stream responses", checked: true },
  { id: "sources", label: "Show sources", checked: false },
];

function ModelsPage() {
  const [model, setModel] = useState("apollo-balanced");
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <FormField label="Default model" hint="Used for new conversations">
        <ModelPicker models={MODEL_TIERS} value={model} onValueChange={setModel} />
      </FormField>
      <FormField label="Approval mode" hint="When Apollo may run commands and change files">
        <SegmentedControl aria-label="Approval mode" options={APPROVAL} defaultValue="ask" />
      </FormField>
      <ParameterPanel fields={FIELDS} options={OPTIONS} title="Generation" />
      <div className="flex flex-col gap-3">
        <Switch size="sm" defaultChecked>Include open files as context</Switch>
        <Switch size="sm" defaultChecked>Suggest edits inline while typing</Switch>
        <Switch size="sm">Run in the background when the window closes</Switch>
      </div>
    </div>
  );
}

/** The Apollo › Models settings page in a dialog. `container` keeps it inside a mock (non-modal, the page stays usable);
 * `height` is the settings layout's height (the dialog adds its header). */
export function SettingsDialog({ open, onOpenChange, container, height = 660 }: {
  open: boolean; onOpenChange: (open: boolean) => void; container?: HTMLElement | null; height?: number;
}) {
  return (
    <Dialog
      open={open} onOpenChange={onOpenChange} trigger={null} size="xl" title="Settings" description={null} footer={null}
      container={container} modal={container == null}
    >
      <div style={{ height }}>
        <SettingsLayout tree={TREE} defaultSelected="apollo-models" modified className="h-full">
          <ModelsPage />
        </SettingsLayout>
      </div>
    </Dialog>
  );
}

/** The IDE with the settings dialog over it. `defaultOpen` starts with the dialog showing (default: only when the screen
 * is shown alone). `container` keeps the dialog inside a mock and leaves the page around it usable. */
export function SettingsScreen({ defaultOpen = SINGLE, container }: { defaultOpen?: boolean; container?: HTMLElement | null }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <>
      <AppFrame height="100%" titleBar={<TitleBar onSettings={() => setOpen(true)} />} statusBar={<StatusBar />} left={<DockPanel />}>
        <EditorTabs />
        <PathBar />
        <CodeEditor className="min-h-0 flex-1" />
      </AppFrame>
      <SettingsDialog open={open} onOpenChange={setOpen} container={container} />
    </>
  );
}
