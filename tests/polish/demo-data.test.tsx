import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import * as HZ from "../../src";

/* Decision 1: demo content only with zero props. Each row renders the component with no props (the demo marker must
 * appear) and with its data or content prop passed as undefined (the marker must be gone, nothing may throw). */
type Case = { name: string; zero: ReactElement; marker: string | RegExp; empty: ReactElement[] };
const wrap = (ui: ReactElement) => <HZ.HorizonProvider>{ui}</HZ.HorizonProvider>;

const html = (ui: ReactElement) => {
  const { unmount } = render(wrap(ui));
  const out = `${document.body.innerHTML}\n${document.body.textContent}`; // markup for attributes, text for words split by spans
  unmount();
  return out;
};
const has = (out: string, marker: string | RegExp) => (typeof marker === "string" ? out.includes(marker) : marker.test(out));

function suite(group: string, cases: Case[]) {
  describe(`demo data only with zero props: ${group}`, () => {
    test.each(cases.map((c) => [c.name, c] as const))("%s", (_n, c) => {
      expect(has(html(c.zero), c.marker), `zero-prop render of ${c.name} shows its demo`).toBe(true);
      for (const e of c.empty) expect(has(html(e), c.marker), `${c.name} with undefined data must not show "${String(c.marker)}"`).toBe(false);
    });
  });
}

suite("actions and foundations", [
  { name: "Button", zero: <HZ.Button />, marker: ">Button<", empty: [<HZ.Button children={undefined} />] },
  { name: "IconButton", zero: <HZ.IconButton />, marker: 'aria-label="Settings"', empty: [<HZ.IconButton icon={undefined} label={undefined} />] },
  { name: "Key", zero: <HZ.Key />, marker: 'aria-label="Select"', empty: [<HZ.Key label={undefined} icon={undefined} />] },
  { name: "Link", zero: <HZ.Link />, marker: "Open documentation", empty: [<HZ.Link children={undefined} />] },
  { name: "SegmentedControl", zero: <HZ.SegmentedControl />, marker: "Preview", empty: [<HZ.SegmentedControl options={undefined} />] },
  { name: "SplitButton", zero: <HZ.SplitButton />, marker: "Run tests", empty: [<HZ.SplitButton children={undefined} menu={undefined} />] },
  { name: "ToggleButton", zero: <HZ.ToggleButton />, marker: "Wrap lines", empty: [<HZ.ToggleButton children={undefined} />] },
  { name: "ToolbarSearch", zero: <HZ.ToolbarSearch />, marker: "<kbd", empty: [<HZ.ToolbarSearch shortcut={undefined} />] },
  { name: "Kbd", zero: <HZ.Kbd />, marker: "<kbd", empty: [<HZ.Kbd keys={undefined} />] },
  { name: "SplitPane", zero: <HZ.SplitPane />, marker: "Explorer", empty: [<HZ.SplitPane first={undefined} second={undefined} />] },
  { name: "VisuallyHidden", zero: <HZ.VisuallyHidden />, marker: "Hidden label", empty: [<HZ.VisuallyHidden children={undefined} />] },
]);

suite("inputs", [
  { name: "Checkbox", zero: <HZ.Checkbox />, marker: "Optimize imports on the fly", empty: [<HZ.Checkbox children={undefined} />] },
  { name: "Combobox placeholder", zero: <HZ.Combobox />, marker: "Checkout branch…", empty: [<HZ.Combobox placeholder={undefined} />] },
  { name: "Combobox options", zero: <HZ.Combobox defaultOpen />, marker: "hotfix/login-timeout", empty: [<HZ.Combobox defaultOpen options={undefined} />] },
  { name: "FileDrop", zero: <HZ.FileDrop />, marker: "Drop files to add context", empty: [<HZ.FileDrop title={undefined} hint={undefined} />] },
  { name: "FormField", zero: <HZ.FormField />, marker: "Branch name", empty: [<HZ.FormField label={undefined} />] },
  { name: "FormField input", zero: <HZ.FormField />, marker: 'placeholder="feature/rate-table"', empty: [<HZ.FormField children={undefined} />] },
  { name: "InlineEdit", zero: <HZ.InlineEdit />, marker: "feature/rate-table", empty: [<HZ.InlineEdit defaultValue={undefined} />] },
  { name: "NumberField", zero: <HZ.NumberField />, marker: 'value="4"', empty: [<HZ.NumberField defaultValue={undefined} />] },
  { name: "Radio", zero: <HZ.Radio />, marker: "Merge", empty: [<HZ.Radio value={undefined} children={undefined} />] },
  { name: "RadioGroup", zero: <HZ.RadioGroup aria-label="g" />, marker: "Squash and merge", empty: [<HZ.RadioGroup aria-label="g" options={undefined} />] },
  { name: "Select value", zero: <HZ.Select />, marker: "Runtime 21", empty: [<HZ.Select options={undefined} />] },
  { name: "ShortcutInput", zero: <HZ.ShortcutInput />, marker: "⇧", empty: [<HZ.ShortcutInput defaultValue={undefined} />] },
  { name: "Slider", zero: <HZ.Slider aria-label="s" />, marker: "0.7", empty: [<HZ.Slider aria-label="s" defaultValue={undefined} />] },
  { name: "Switch", zero: <HZ.Switch />, marker: "Auto-save", empty: [<HZ.Switch children={undefined} />] },
  { name: "TagInput", zero: <HZ.TagInput />, marker: "frontend", empty: [<HZ.TagInput defaultValue={undefined} />] },
  { name: "TextArea", zero: <HZ.TextArea />, marker: "Describe the change…", empty: [<HZ.TextArea placeholder={undefined} />] },
  { name: "TextField", zero: <HZ.TextField />, marker: 'placeholder="Project name"', empty: [<HZ.TextField placeholder={undefined} />] },
]);

test("Select shows no invented placeholder once any prop is passed (demo hides it behind the selected value)", () => {
  expect(html(<HZ.Select options={[]} />)).not.toContain("Select SDK");
  expect(html(<HZ.Select options={[{ value: "a", label: "A" }]} placeholder="Pick one" />)).toContain("Pick one");
});

suite("data", [
  { name: "Avatar", zero: <HZ.Avatar />, marker: 'aria-label="Ada Lovelace"', empty: [<HZ.Avatar name={undefined} />] },
  { name: "AvatarStack", zero: <HZ.AvatarStack />, marker: "Grace Hopper", empty: [<HZ.AvatarStack people={undefined} />] },
  { name: "Badge", zero: <HZ.Badge />, marker: ">New<", empty: [<HZ.Badge children={undefined} />] },
  { name: "Card", zero: <HZ.Card />, marker: "Build #1284", empty: [<HZ.Card title={undefined} description={undefined} children={undefined} />] },
  { name: "ChangeTable", zero: <HZ.ChangeTable />, marker: "retry.backoff", empty: [<HZ.ChangeTable rows={undefined} />] },
  { name: "Counter", zero: <HZ.Counter />, marker: ">3<", empty: [<HZ.Counter count={undefined} />] },
  { name: "DataGrid", zero: <HZ.DataGrid />, marker: "InvoiceServiceTest", empty: [<HZ.DataGrid rows={undefined} columns={undefined} />] },
  { name: "DeltaPill value", zero: <HZ.DeltaPill />, marker: "1.2k", empty: [<HZ.DeltaPill value={undefined} />] },
  { name: "DeltaPill delta", zero: <HZ.DeltaPill />, marker: "12.4%", empty: [<HZ.DeltaPill delta={undefined} />] },
  { name: "FilteredTable", zero: <HZ.FilteredTable />, marker: "PaymentGatewayTest", empty: [<HZ.FilteredTable rows={undefined} columns={undefined} />] },
  { name: "PropertyGrid", zero: <HZ.PropertyGrid />, marker: "billing-service", empty: [<HZ.PropertyGrid rows={undefined} />] },
  { name: "ResourceChip", zero: <HZ.ResourceChip />, marker: "payments-service", empty: [<HZ.ResourceChip name={undefined} />] },
  { name: "ResourceTable", zero: <HZ.ResourceTable />, marker: "ledger-db", empty: [<HZ.ResourceTable rows={undefined} />] },
  { name: "Sparkline", zero: <HZ.Sparkline />, marker: /<path[^>]* d="M\d/, empty: [<HZ.Sparkline data={undefined} />] },
  { name: "Stat label", zero: <HZ.Stat />, marker: "Tokens today", empty: [<HZ.Stat label={undefined} />] },
  { name: "Stat value", zero: <HZ.Stat />, marker: "184,203", empty: [<HZ.Stat value={undefined} />] },
  { name: "Stat delta", zero: <HZ.Stat />, marker: "8.1%", empty: [<HZ.Stat delta={undefined} />] },
  { name: "StatusPill", zero: <HZ.StatusPill />, marker: "Synced", empty: [<HZ.StatusPill label={undefined} />] },
  { name: "Tag", zero: <HZ.Tag />, marker: "frontend", empty: [<HZ.Tag children={undefined} />] },
  { name: "Timeline", zero: <HZ.Timeline />, marker: "Rolling out to 3 of 8 regions", empty: [<HZ.Timeline items={undefined} />] },
  { name: "TrackList", zero: <HZ.TrackList />, marker: "web-console", empty: [<HZ.TrackList items={undefined} />] },
  { name: "Tree", zero: <HZ.Tree />, marker: "InvoiceService.kt", empty: [<HZ.Tree nodes={undefined} />] },
]);

test("data components keep their structure when emptied (no throw, no invented rows)", () => {
  const out = html(<><HZ.DataGrid rows={[]} columns={undefined} /><HZ.Tree nodes={[]} /><HZ.TrackList items={[]} /></>);
  expect(out).not.toMatch(/InvoiceService|web-console/);
});

suite("feedback", [
  { name: "Banner title", zero: <HZ.Banner />, marker: "Sync paused", empty: [<HZ.Banner title={undefined} />] },
  { name: "Banner body", zero: <HZ.Banner />, marker: "Updating project dependencies", empty: [<HZ.Banner children={undefined} />] },
  { name: "ConfirmPopover trigger", zero: <HZ.ConfirmPopover />, marker: "Delete branch", empty: [<HZ.ConfirmPopover children={undefined} />] },
  { name: "ConfirmPopover content", zero: <HZ.ConfirmPopover defaultOpen />, marker: "feature/rate-table?", empty: [<HZ.ConfirmPopover defaultOpen title={undefined} description={undefined} children={<button>t</button>} />] },
  { name: "EmptyState title", zero: <HZ.EmptyState />, marker: "No problems found", empty: [<HZ.EmptyState title={undefined} />] },
  { name: "EmptyState actions", zero: <HZ.EmptyState />, marker: "Run checks", empty: [<HZ.EmptyState actions={undefined} description={undefined} />] },
  { name: "ErrorCard", zero: <HZ.ErrorCard />, marker: "Build failed", empty: [<HZ.ErrorCard title={undefined} message={undefined} stack={undefined} />] },
  { name: "ErrorCard stack", zero: <HZ.ErrorCard />, marker: "Stack trace", empty: [<HZ.ErrorCard title={undefined} message={undefined} stack={undefined} />] },
  { name: "InlineAlert", zero: <HZ.InlineAlert />, marker: "Unsaved changes", empty: [<HZ.InlineAlert title={undefined} children={undefined} />] },
  { name: "Loader", zero: <HZ.Loader />, marker: "Loading workspace", empty: [<HZ.Loader label={undefined} />] },
  { name: "ProgressBar label", zero: <HZ.ProgressBar />, marker: "Analyzing…", empty: [<HZ.ProgressBar label={undefined} />] },
  { name: "ProgressBar value", zero: <HZ.ProgressBar />, marker: "62%", empty: [<HZ.ProgressBar value={undefined} />] },
  { name: "ProgressRing", zero: <HZ.ProgressRing />, marker: "72%", empty: [<HZ.ProgressRing value={undefined} />] },
  { name: "ProgressSteps", zero: <HZ.ProgressSteps />, marker: "Resolve dependencies", empty: [<HZ.ProgressSteps steps={undefined} />] },
]);

test("Toaster keeps its explicit demo flag: mounted with no props it shows nothing (a Toaster lives in real apps)", () => {
  expect(html(<HZ.Toaster />)).not.toContain("Apollo finished the refactor");
  expect(html(<HZ.Toaster demo />)).toContain("Apollo finished the refactor");
});

suite("overlays", [
  { name: "Accordion", zero: <HZ.Accordion />, marker: "Shortcuts", empty: [<HZ.Accordion items={undefined} />] },
  { name: "Accordion open", zero: <HZ.Accordion />, marker: "Font size 13 px", empty: [<HZ.Accordion items={[{ value: "a", title: "A", content: "c" }]} />] },
  { name: "ActionBar title", zero: <HZ.ActionBar />, marker: "InvoiceService.kt", empty: [<HZ.ActionBar title={undefined} />] },
  { name: "ActionBar count", zero: <HZ.ActionBar />, marker: "3 hunks", empty: [<HZ.ActionBar count={undefined} />] },
  { name: "ActionBar actions", zero: <HZ.ActionBar />, marker: 'aria-label="Share"', empty: [<HZ.ActionBar actions={undefined} />] },
  { name: "Breadcrumbs", zero: <HZ.Breadcrumbs />, marker: "InvoiceService.kt", empty: [<HZ.Breadcrumbs items={undefined} />] },
  { name: "Collapsible title", zero: <HZ.Collapsible />, marker: "Advanced options", empty: [<HZ.Collapsible title={undefined} />] },
  { name: "Collapsible body", zero: <HZ.Collapsible defaultOpen />, marker: "Retries 3", empty: [<HZ.Collapsible defaultOpen children={undefined} />] },
  { name: "CommandPalette items", zero: <HZ.CommandPalette inline />, marker: "computeRate", empty: [<HZ.CommandPalette inline items={undefined} />] },
  { name: "CommandPalette placeholder", zero: <HZ.CommandPalette inline />, marker: "Search files, symbols and actions", empty: [<HZ.CommandPalette inline placeholder={undefined} />] },
  { name: "CommandPalette tabs", zero: <HZ.CommandPalette inline />, marker: 'role="tab"', empty: [<HZ.CommandPalette inline items={[]} tabs={undefined} />] },
  { name: "ContextMenu target", zero: <HZ.ContextMenu />, marker: "Right-click here", empty: [<HZ.ContextMenu children={undefined} />] },
  { name: "Dialog title", zero: <HZ.Dialog defaultOpen />, marker: "Rename file", empty: [<HZ.Dialog defaultOpen title={undefined} description={undefined} children={undefined} footer={undefined} />] },
  { name: "Dialog body", zero: <HZ.Dialog defaultOpen />, marker: "invoice-service.ts", empty: [<HZ.Dialog defaultOpen title="T" children={undefined} footer={undefined} />] },
  { name: "Dialog footer", zero: <HZ.Dialog defaultOpen />, marker: ">Rename<", empty: [<HZ.Dialog defaultOpen title="T" footer={undefined} />] },
  { name: "DropdownMenu", zero: <HZ.DropdownMenu defaultOpen />, marker: "Copy path", empty: [<HZ.DropdownMenu defaultOpen items={undefined} />] },
  { name: "HoverCard", zero: <HZ.HoverCard defaultOpen />, marker: "Handles invoices, refunds and ledger sync.", empty: [<HZ.HoverCard defaultOpen trigger={<button>t</button>} children={undefined} />] },
  { name: "HoverCard trigger", zero: <HZ.HoverCard />, marker: "payments-service", empty: [<HZ.HoverCard trigger={undefined} children={undefined} />] },
  { name: "Pagination", zero: <HZ.Pagination />, marker: 'aria-label="Page 12"', empty: [<HZ.Pagination pageCount={undefined} defaultPage={undefined} />] },
  { name: "Popover body", zero: <HZ.Popover defaultOpen />, marker: "Assigned to me", empty: [<HZ.Popover defaultOpen trigger={<button>t</button>} children={undefined} />] },
  { name: "Popover trigger", zero: <HZ.Popover />, marker: 'aria-label="Filter"', empty: [<HZ.Popover trigger={undefined} children={undefined} />] },
  { name: "Sheet", zero: <HZ.Sheet defaultOpen />, marker: "Workspace name", empty: [<HZ.Sheet defaultOpen title={undefined} description={undefined} children={undefined} footer={undefined} />] },
  { name: "Sheet title", zero: <HZ.Sheet defaultOpen />, marker: "Changes apply to this workspace.", empty: [<HZ.Sheet defaultOpen title="T" description={undefined} />] },
  { name: "Sidebar", zero: <HZ.Sidebar />, marker: "Fix flaky checkout test", empty: [<HZ.Sidebar sections={undefined} />] },
  { name: "Stepper", zero: <HZ.Stepper />, marker: "Configure agent", empty: [<HZ.Stepper steps={undefined} />] },
  { name: "Tabs", zero: <HZ.Tabs />, marker: "Checks", empty: [<HZ.Tabs items={undefined} />] },
  { name: "TabPanel", zero: <HZ.TabPanel />, marker: "Overview of the current run.", empty: [<HZ.TabPanel children={undefined} />] },
  { name: "Tooltip", zero: <HZ.Tooltip />, marker: 'aria-label="Run tests"', empty: [<HZ.Tooltip children={undefined} content="x" />] },
]);

suite("shell", [
  { name: "CodeEditor", zero: <HZ.CodeEditor />, marker: "InvoiceService", empty: [<HZ.CodeEditor lines={undefined} code={undefined} />] },
  { name: "DockBar", zero: <HZ.DockBar />, marker: 'aria-label="History"', empty: [<HZ.DockBar top={undefined} bottom={undefined} />] },
  { name: "DockPanel title", zero: <HZ.DockPanel />, marker: ">Files<", empty: [<HZ.DockPanel title={undefined} />] },
  { name: "DockPanel body", zero: <HZ.DockPanel />, marker: "InvoiceService.kt", empty: [<HZ.DockPanel children={undefined} />] },
  { name: "DockPanel header actions", zero: <HZ.DockPanel />, marker: 'aria-label="Reveal"', empty: [<HZ.DockPanel title="T" />] },
  { name: "EditorTabs", zero: <HZ.EditorTabs />, marker: "RateTable.kt", empty: [<HZ.EditorTabs tabs={undefined} />] },
  { name: "Minimap rows", zero: <HZ.Minimap />, marker: "data-minimap-row", empty: [<HZ.Minimap lines={undefined} />] },
  { name: "Minimap viewport", zero: <HZ.Minimap />, marker: "data-minimap-viewport", empty: [<HZ.Minimap lines={[]} />] },
  { name: "PathBar", zero: <HZ.PathBar />, marker: "InvoiceService", empty: [<HZ.PathBar segments={undefined} />] },
  { name: "ProblemsList", zero: <HZ.ProblemsList />, marker: "Cannot find", empty: [<HZ.ProblemsList problems={undefined} />] },
  { name: "RunControl", zero: <HZ.RunControl />, marker: "InvoiceServiceTest", empty: [<HZ.RunControl configuration={undefined} configurations={undefined} />] },
  { name: "SettingsLayout tree", zero: <HZ.SettingsLayout />, marker: "Source control", empty: [<HZ.SettingsLayout tree={undefined} />] },
  { name: "SettingsLayout page", zero: <HZ.SettingsLayout />, marker: "Temperature", empty: [<HZ.SettingsLayout tree={undefined} />] },
  { name: "StatusBar right", zero: <HZ.StatusBar />, marker: "UTF-8", empty: [<HZ.StatusBar right={undefined} left={undefined} />] },
  { name: "StatusBar left", zero: <HZ.StatusBar />, marker: "billing", empty: [<HZ.StatusBar right={undefined} left={undefined} />] },
  { name: "StatusBarItem", zero: <HZ.StatusBarItem />, marker: "UTF-8", empty: [<HZ.StatusBarItem children={undefined} />] },
  { name: "Terminal", zero: <HZ.Terminal />, marker: "6 checks · 5 ok · 1 failed", empty: [<HZ.Terminal lines={undefined} />] },
  { name: "Terminal cwd", zero: <HZ.Terminal />, marker: "~/kotlin-service", empty: [<HZ.Terminal lines={[{ text: "x", prompt: true }]} cwd={undefined} />] },
  { name: "TitleBar project", zero: <HZ.TitleBar />, marker: "kotlin-service", empty: [<HZ.TitleBar project={undefined} branch={undefined} runWidget={null} />] },
  { name: "TitleBar branch", zero: <HZ.TitleBar />, marker: "feature/rate-table", empty: [<HZ.TitleBar project={undefined} branch={undefined} runWidget={null} />] },
  { name: "TitleBar run widget", zero: <HZ.TitleBar />, marker: 'aria-label="InvoiceServiceTest, configuration"', empty: [<HZ.TitleBar project={undefined} branch={undefined} runWidget={undefined} />] },
]);

suite("ai", [
  { name: "AgentStatus detail", zero: <HZ.AgentStatus />, marker: "Editing InvoiceService.kt", empty: [<HZ.AgentStatus name={undefined} model={undefined} />] },
  { name: "AgentStatus name", zero: <HZ.AgentStatus />, marker: ">Apollo<", empty: [<HZ.AgentStatus name={undefined} model={undefined} />] },
  { name: "AgentStatus model", zero: <HZ.AgentStatus />, marker: "apollo-deep", empty: [<HZ.AgentStatus name={undefined} model={undefined} />] },
  { name: "ChatMessage", zero: <HZ.ChatMessage />, marker: "I moved the rate handling", empty: [<HZ.ChatMessage message={undefined} />] },
  { name: "ChatThread", zero: <HZ.ChatThread />, marker: "Refactor InvoiceService to use RateTable", empty: [<HZ.ChatThread messages={undefined} />] },
  { name: "ContextMeter", zero: <HZ.ContextMeter />, marker: "84.2k", empty: [<HZ.ContextMeter used={undefined} />] },
  { name: "ContextMeter limit", zero: <HZ.ContextMeter />, marker: "200k", empty: [<HZ.ContextMeter used={5000} />] },
  { name: "ContextTray", zero: <HZ.ContextTray />, marker: "RateTable.kt", empty: [<HZ.ContextTray items={undefined} />] },
  { name: "DecisionCard title", zero: <HZ.DecisionCard />, marker: "How should I fix the flaky test?", empty: [<HZ.DecisionCard title={undefined} options={undefined} />] },
  { name: "DecisionCard options", zero: <HZ.DecisionCard />, marker: "Inject a fake clock", empty: [<HZ.DecisionCard title={undefined} options={undefined} />] },
  { name: "DiffReview", zero: <HZ.DiffReview />, marker: "InvoiceService.kt", empty: [<HZ.DiffReview files={undefined} />] },
  { name: "InlineSuggestion", zero: <HZ.InlineSuggestion />, marker: "MissingRateException", empty: [<HZ.InlineSuggestion before={undefined} suggestion={undefined} />] },
  { name: "InsightCarousel", zero: <HZ.InsightCarousel />, marker: "Test flakiness", empty: [<HZ.InsightCarousel insights={undefined} />] },
  { name: "Markdown", zero: <HZ.Markdown />, marker: "I moved the rate handling", empty: [<HZ.Markdown source={undefined} />] },
  { name: "ModelPicker", zero: <HZ.ModelPicker />, marker: "Apollo Deep", empty: [<HZ.ModelPicker models={undefined} />] },
  { name: "ParameterPanel", zero: <HZ.ParameterPanel />, marker: "Top-p", empty: [<HZ.ParameterPanel fields={undefined} options={undefined} />] },
  { name: "ParameterPanel title", zero: <HZ.ParameterPanel />, marker: "Generation", empty: [<HZ.ParameterPanel fields={undefined} options={undefined} title={undefined} />] },
  { name: "PermissionPrompt", zero: <HZ.PermissionPrompt />, marker: "Run the InvoiceService tests", empty: [<HZ.PermissionPrompt action={undefined} />] },
  { name: "PlanChecklist", zero: <HZ.PlanChecklist />, marker: "Replace the inline rate map", empty: [<HZ.PlanChecklist items={undefined} />] },
  { name: "PlanChecklist title", zero: <HZ.PlanChecklist />, marker: ">Plan<", empty: [<HZ.PlanChecklist items={undefined} title={undefined} />] },
  { name: "PromptComposer model", zero: <HZ.PromptComposer />, marker: "Apollo Deep", empty: [<HZ.PromptComposer model={undefined} models={undefined} />] },
  { name: "SelectionToolbar text", zero: <HZ.SelectionToolbar />, marker: "rates.lookup(currency)", empty: [<HZ.SelectionToolbar text={undefined} actions={undefined} />] },
  { name: "SelectionToolbar actions", zero: <HZ.SelectionToolbar />, marker: "Explain", empty: [<HZ.SelectionToolbar text={undefined} actions={undefined} />] },
  { name: "SessionList", zero: <HZ.SessionList />, marker: "Move InvoiceService onto RateTable", empty: [<HZ.SessionList sessions={undefined} />] },
  { name: "ThoughtTrace steps", zero: <HZ.ThoughtTrace />, marker: "Reading InvoiceService.kt", empty: [<HZ.ThoughtTrace steps={undefined} />] },
  { name: "ThoughtTrace reasoning", zero: <HZ.HorizonProvider reducedMotion><HZ.ThoughtTrace variant="reasoning" /></HZ.HorizonProvider>, marker: "InvoiceService.post() builds the rate map", empty: [<HZ.HorizonProvider reducedMotion><HZ.ThoughtTrace variant="reasoning" reasoning={undefined} /></HZ.HorizonProvider>] },
  { name: "TokenUsage cost", zero: <HZ.TokenUsage />, marker: "$18.42", empty: [<HZ.TokenUsage cost={undefined} />] },
  { name: "TokenUsage tokens", zero: <HZ.TokenUsage />, marker: "1.24M", empty: [<HZ.TokenUsage input={undefined} />] },
  { name: "TokenUsage budget", zero: <HZ.TokenUsage />, marker: "Budget", empty: [<HZ.TokenUsage budget={undefined} />] },
  { name: "TokenUsage period", zero: <HZ.TokenUsage />, marker: "Today", empty: [<HZ.TokenUsage period={undefined} />] },
  { name: "ToolRun", zero: <HZ.ToolRun />, marker: "Read InvoiceService.kt", empty: [<HZ.ToolRun call={undefined} />] },
  { name: "ToolRunGroup", zero: <HZ.ToolRunGroup />, marker: "Used 3 tools", empty: [<HZ.ToolRunGroup calls={undefined} />] },
  { name: "WorkflowGraph", zero: <HZ.WorkflowGraph />, marker: "Trigger: PR opened", empty: [<HZ.WorkflowGraph nodes={undefined} edges={undefined} />] },
  { name: "Blueprint", zero: <HZ.Blueprint />, marker: "How a reply reaches the screen", empty: [<HZ.Blueprint nodes={undefined} edges={undefined} />] },
  { name: "Blueprint keeps its demo for state props", zero: <HZ.Blueprint defaultLevel="client" />, marker: "Processor", empty: [<HZ.Blueprint title={undefined} defaultLevel="client" />] },
  { name: "Question", zero: <HZ.Question />, marker: "Which retry policy should the payment client use?", empty: [<HZ.Question options={undefined} />] },
  { name: "ReviewFinding", zero: <HZ.ReviewFinding />, marker: "A retry can charge the card twice", empty: [<HZ.ReviewFinding findings={undefined} />] },
  { name: "AgentLiveView task", zero: <HZ.AgentLiveView />, marker: "Updating billing dashboard", empty: [<HZ.AgentLiveView task={undefined} log={undefined} />] },
  { name: "AgentLiveView log", zero: <HZ.AgentLiveView />, marker: "Opened Billing, then Plans", empty: [<HZ.AgentLiveView task={undefined} log={undefined} />] },
  { name: "AgentLiveView name", zero: <HZ.AgentLiveView />, marker: "Apollo", empty: [<HZ.AgentLiveView agentName={undefined} task={undefined} log={undefined} />] },
  { name: "CodeBlock", zero: <HZ.CodeBlock />, marker: "package com.example.billing", empty: [<HZ.CodeBlock code={undefined} />] },
]);

test("ChatThread empty state shows suggested prompts only from the suggestions prop or the zero-prop demo", () => {
  expect(html(<HZ.ChatThread messages={[]} />)).not.toContain("Add a test for the missing-rate path");
  const out = html(<HZ.ChatThread messages={[]} suggestions={["Review my branch"]} />);
  expect(out).toContain("Review my branch");
  expect(out).not.toContain("Add a test for the missing-rate path");
});

test("PromptComposer commands and mentions are demo only", async () => {
  const { default: userEvent } = await import("@testing-library/user-event");
  const { screen } = await import("@testing-library/react");
  const { unmount } = render(wrap(<HZ.PromptComposer />));
  await userEvent.type(screen.getByRole("textbox"), "/");
  expect(screen.queryAllByRole("option").length).toBeGreaterThan(0);
  unmount();
  render(wrap(<HZ.PromptComposer commands={undefined} mentions={undefined} />));
  await userEvent.type(screen.getByRole("textbox"), "/");
  expect(screen.queryAllByRole("option")).toHaveLength(0);
});
