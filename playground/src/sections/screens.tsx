import { AdeScreen } from "../screens/AdeScreen";
import { AgentDashboard } from "../screens/AgentDashboard";
import { SettingsScreen } from "../screens/SettingsScreen";
import type { SectionDef } from "./registry";

const viewport = { width: 1440, height: 900 };

export const screensSections: SectionDef[] = [
  { id: "screens-ade", group: "Screens", title: "ADE with Apollo", viewport, bare: true, render: () => <AdeScreen /> },
  { id: "screens-agent-dashboard", group: "Screens", title: "Agent dashboard", viewport, bare: true, render: () => <AgentDashboard /> },
  { id: "screens-settings", group: "Screens", title: "Settings, Apollo › Models", viewport, bare: true, render: () => <SettingsScreen /> },
];
