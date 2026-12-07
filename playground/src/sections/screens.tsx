import { AdeScreen } from "../screens/AdeScreen";
import { AgentDashboard } from "../screens/AgentDashboard";
import { ProjectSettingsBench } from "../screens/ProjectSettingsBench";
import { SettingsScreen } from "../screens/SettingsScreen";
import type { SectionDef } from "./registry";

const viewport = { width: 1440, height: 900 };

export const screensSections: SectionDef[] = [
  { id: "screens-ade", group: "Screens", title: "ADE with Apollo", viewport, bare: true, render: () => <AdeScreen /> },
  { id: "screens-agent-dashboard", group: "Screens", title: "Agent dashboard", viewport, bare: true, render: () => <AgentDashboard /> },
  { id: "screens-settings", group: "Screens", title: "Settings, Apollo › Models", viewport, bare: true, render: () => <SettingsScreen /> },
  /* The agent bench's task screen (scripts/agent-bench), at the 480 px window UI SDK's harness uses. */
  { id: "screens-agent-bench", group: "Screens", title: "Agent bench: project settings", viewport: { width: 480, height: 900 }, bare: true, render: () => <ProjectSettingsBench /> },
];
