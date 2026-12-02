/** Every exported component, once, under the kitchen-sink group that shows it. tests/site/catalog.test.ts keeps this in
 * step with the package exports, so the home page counts and the kitchen sink index can't silently drop a component. */
export interface CatalogGroup {
  /** Matches the playground SectionDef group, so the kitchen sink can anchor to it. */
  group: string;
  blurb: string;
  components: string[];
}

export const CATALOG: CatalogGroup[] = [
  { group: "Foundations", blurb: "Provider, layout, trays, grooves, scroll areas and split panes.",
    components: ["HorizonProvider", "Stack", "Inline", "Divider", "Groove", "Tray", "ScrollArea", "SplitPane", "Kbd", "VisuallyHidden", "Portal", "FileIcon"] },
  { group: "Actions", blurb: "Buttons, keycaps, toolbars and segmented controls.",
    components: ["Button", "IconButton", "Spinner", "Key", "SplitButton", "ButtonGroup", "ToggleButton", "SegmentedControl", "Toolbar", "ToolbarSeparator", "ToolbarSearch", "Link"] },
  { group: "Inputs", blurb: "Sunken fields, choices, pickers and a shortcut recorder.",
    components: ["FormField", "TextField", "TextArea", "SearchField", "NumberField", "InlineEdit", "ShortcutInput", "Checkbox", "RadioGroup", "Radio", "Switch", "Select", "Combobox", "TagInput", "Slider", "ColorSwatchPicker", "FileDrop"] },
  { group: "Data", blurb: "Badges, avatars, cards, stats, trees and four kinds of table.",
    components: ["Badge", "Tag", "ResourceChip", "Counter", "DeltaPill", "Avatar", "AvatarStack", "StatusDot", "StatusPill", "Tooltip", "Card", "Stat", "Sparkline", "PropertyGrid", "Timeline", "Tree", "TrackList", "DataGrid", "ResourceTable", "FilteredTable", "ChangeTable"] },
  { group: "Feedback", blurb: "Toasts, banners, progress, loaders, empty and error states.",
    components: ["Toaster", "Banner", "InlineAlert", "ProgressBar", "ProgressRing", "Skeleton", "EmptyState", "Loader", "ProgressSteps", "ConfirmPopover", "ErrorCard"] },
  { group: "Overlays", blurb: "Dialogs, sheets, popovers, menus and a command palette.",
    components: ["Dialog", "Sheet", "Popover", "HoverCard", "DropdownMenu", "ContextMenu", "CommandPalette"] },
  { group: "Navigation", blurb: "Tabs, accordions, sidebar, breadcrumbs, stepper, action bar.",
    components: ["Tabs", "TabPanel", "Accordion", "Collapsible", "Breadcrumbs", "Pagination", "Sidebar", "Stepper", "ActionBar"] },
  { group: "Shell", blurb: "Window chrome, dock panels, editor, terminal, status bar.",
    components: ["TitleBar", "RunControl", "DockBar", "DockPanel", "StatusBar", "StatusBarItem", "EditorTabs", "CodeEditor", "Minimap", "Terminal", "ProblemsList", "PathBar", "AppFrame", "SettingsLayout"] },
  { group: "AI", blurb: "Chat, streaming, thinking, tool runs, permissions, diffs, questions, reviews, blueprints and agents.",
    components: ["Markdown", "ThoughtTrace", "StreamedAnswer", "AgentStatus", "ChatMessage", "ChatThread", "PromptComposer", "ModelPicker", "ToolRun", "ToolRunGroup", "PlanChecklist", "PermissionPrompt", "SessionList", "CodeBlock", "DiffReview", "ContextTray", "ContextMeter", "InlineSuggestion", "SelectionToolbar", "TokenUsage", "WorkflowGraph", "InsightCarousel", "ParameterPanel", "DecisionCard", "AgentLiveView", "Blueprint", "Question", "ReviewFinding"] },
];

export const COMPONENT_COUNT = CATALOG.reduce((n, g) => n + g.components.length, 0);

/** Anchor id of a group on the kitchen sink page. */
export const groupAnchor = (group: string) => `group-${group.toLowerCase()}`;

/** A group's path segment in the docs app (docs/#/components/data). */
export const familySlug = (group: string) => group.toLowerCase();
