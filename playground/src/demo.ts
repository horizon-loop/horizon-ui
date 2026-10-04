/* Demo datasets for specimens that pass props. A component shows its built-in demo only when it is rendered with no
 * props at all (decision 1), so a specimen that sets, say, `defaultValue` or `defaultSort` passes its data too. */
export { DEFAULT_RUNS as RUNS, DEFAULT_COLUMNS as RUN_COLUMNS } from "../../src/components/data/DataGrid";
export { DEFAULT_OPTIONS as SDK_OPTIONS } from "../../src/components/inputs/Select";
export { DEFAULT_OPTIONS as BRANCH_OPTIONS } from "../../src/components/inputs/Combobox";
export { DEFAULT_ITEMS as TRACKS } from "../../src/components/data/TrackList";
export { DEFAULT_ITEMS as TIMELINE_ITEMS } from "../../src/components/data/Timeline";
export { DEFAULT_RESOURCES as RESOURCES } from "../../src/components/data/ResourceTable";
export { DEFAULT_ROWS as PROPERTY_ROWS } from "../../src/components/data/PropertyGrid";
export { DEFAULT_NODES as PROJECT_TREE, DEFAULT_EXPANDED as PROJECT_EXPANDED, DEFAULT_SELECTED as PROJECT_SELECTED } from "../../src/components/data/Tree";
export { DEFAULT_ITEMS as TAB_ITEMS } from "../../src/components/overlays/Tabs";
export { DEFAULT_ITEMS as ACCORDION_ITEMS } from "../../src/components/overlays/Accordion";
export { DEFAULT_SECTIONS as SIDEBAR_SECTIONS } from "../../src/components/overlays/Sidebar";
export { DEFAULT_STEPS as STEPS } from "../../src/components/overlays/Stepper";
export { DEFAULT_ITEMS as BREADCRUMBS } from "../../src/components/overlays/Breadcrumbs";
export { DEFAULT_ACTIONS as ACTION_BAR_ACTIONS } from "../../src/components/overlays/ActionBar";
export { DEFAULT_ITEMS as COMMAND_ITEMS, DEFAULT_TABS as COMMAND_TABS } from "../../src/components/overlays/CommandPalette";
export { DEFAULT_TREE as SETTINGS_TREE } from "../../src/components/shell/SettingsLayout";
export { DEMO_CODE_LINES, DEMO_TABS, DEMO_PROBLEMS, DEMO_TERMINAL, DEMO_STRIPE_LEFT as STRIPE_LEFT } from "../../src/components/shell/fixtures";
export {
  DEMO_THOUGHT_STEPS, DEMO_REASONING, DEMO_SOURCES, DEMO_THOUGHT_CODE, DEMO_SUGGESTIONS, DEMO_COMMANDS, DEMO_MENTIONS,
  DEMO_SESSIONS, DEMO_INSIGHTS, DEMO_DECISIONS, DEMO_LIVE_LOG, DEMO_TOKEN_HISTORY,
} from "../../src/components/ai/fixtures";
export { DEFAULT_MODELS as MODELS } from "../../src/components/ai/ModelPicker";
export { MockBrowser } from "../../src/components/ai/AgentLiveView";
