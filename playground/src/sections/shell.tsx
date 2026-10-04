import { useState } from "react";
import type { ReactNode } from "react";
import { STRIPE_LEFT } from "../demo";
import { AppFrame, ChatMessage, CodeEditor, DockBar, DockPanel, EditorTabs, HorizonProvider, Icons, IconButton, Minimap, PathBar, ProblemsList, RunControl, SettingsLayout, StatusBar, StatusBarItem, Terminal, TitleBar, highlight } from "@horizonloop/ui";
import { Specimen } from "../Section";
import type { SectionDef } from "./registry";

const both = (node: (theme: "light" | "dark") => ReactNode) => (
  <>
    {(["light", "dark"] as const).map((theme) => (
      <Specimen key={theme} label={theme === "light" ? "Light" : "Dark"} wide>
        <HorizonProvider theme={theme} className="rounded-hz-card bg-hz-canvas p-4">{node(theme)}</HorizonProvider>
      </Specimen>
    ))}
  </>
);

const STATUSES = ["idle", "running", "debugging", "building"] as const;

function TitleBarDemo() {
  const [config, setConfig] = useState("InvoiceServiceTest");
  return (
    <div className="flex flex-col gap-3">
      <div className="text-hz-xs text-hz-fg-subtle">mac, idle</div>
      <TitleBar />
      <div className="text-hz-xs text-hz-fg-subtle">mac, Apollo working</div>
      <TitleBar project="kotlin-service" branch="feature/rate-table" aiActive onStop={() => {}} runWidget={<RunControl status="running" />} />
      <div className="text-hz-xs text-hz-fg-subtle">windows, building</div>
      <TitleBar project="kotlin-service" branch="feature/rate-table" platform="windows" runWidget={<RunControl status="building" configuration={config} onConfigurationChange={setConfig} />} />
      <div className="text-hz-xs text-hz-fg-subtle">Run control in every status</div>
      <div className="flex flex-wrap items-center gap-6">
        {STATUSES.map((s) => <RunControl key={s} status={s} />)}
      </div>
    </div>
  );
}

function ToolWindowDemo() {
  const [active, setActive] = useState<string | null>("files");
  return (
    <div className="flex h-96 gap-1.5">
      <DockBar top={STRIPE_LEFT.top} bottom={STRIPE_LEFT.bottom} active={active} onActiveChange={setActive} />
      {active ? (
        <DockPanel className="w-64" onHide={() => setActive(null)} />
      ) : (
        <div className="grid w-64 place-items-center text-hz-sm text-hz-fg-subtle">Tool window closed</div>
      )}
      <DockPanel
        className="w-72" title="Issues" defaultActiveTab="file"
        tabs={[{ id: "file", label: "This file", count: 3 }, { id: "project", label: "All files" }]}
      >
        <p className="p-4 text-hz-sm text-hz-fg-muted">3 warnings in InvoiceService.kt</p>
      </DockPanel>
      <DockBar side="right" top={[{ id: "apollo", label: "Apollo", icon: <Icons.Sparkles /> }, { id: "db", label: "Database", icon: <Icons.Database /> }]} bottom={[]} defaultActive="apollo" />
    </div>
  );
}

function StatusBarDemo() {
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-hz-card"><StatusBar /></div>
      <div className="overflow-hidden rounded-hz-card"><StatusBar progress={{ label: "Running tests" }} /></div>
      <div className="overflow-hidden rounded-hz-card"><StatusBar progress={{ label: "Indexing 62%", value: 62 }} /></div>
      <div className="overflow-hidden rounded-hz-card">
        <StatusBar
          left={<StatusBarItem icon={<Icons.Warning />} tone="warning" tooltip="Open problems">2 warnings</StatusBarItem>}
          right={(["accent", "success", "danger", "info", "ai"] as const).map((tone) => (
            <StatusBarItem key={tone} tone={tone} onClick={() => {}}>{tone}</StatusBarItem>
          ))}
        />
      </div>
    </div>
  );
}

const PANEL = "flex flex-col overflow-hidden rounded-hz-tray bg-hz-surface shadow-hz-2";
const LABEL = "text-hz-xs text-hz-fg-subtle";

const DIFF_SAMPLE = `fun post(item: LineItem, currency: String): Receipt {
    val rate = rates.lookup(currency)
        ?: return Receipt.empty()
        ?: error("no rate for $currency")
    val amount = item.minor * rate.factor`;

function EditorDemo() {
  const [active, setActive] = useState("invoice");
  const [tabs, setTabs] = useState<Array<{ id: string; label: string; dirty?: boolean; pinned?: boolean; preview?: boolean }>>([
    { id: "invoice", label: "InvoiceService.kt", dirty: true },
    { id: "rates", label: "RateTable.kt" },
    { id: "json", label: "rates.json", preview: true },
    { id: "readme", label: "README.md", pinned: true },
  ]);
  const close = (id: string) => {
    const i = tabs.findIndex((x) => x.id === id);
    if (id === active) setActive((tabs[i + 1] ?? tabs[i - 1])?.id ?? "");
    setTabs((t) => t.filter((x) => x.id !== id));
  };
  return (
    <div className="flex flex-col gap-4">
      <div className={LABEL}>Tabs, path bar, editor with caret row, breakpoint, VCS markers and a ghost suggestion</div>
      <div className={PANEL} style={{ height: 480 }}>
        <EditorTabs tabs={tabs} active={active} onActiveChange={setActive} onClose={close} actions={<IconButton size="sm" icon={<Icons.MoreHorizontal />} label="Tab actions" />} />
        <PathBar />
        <CodeEditor className="flex-1" showMinimap />
      </div>
      <div className={LABEL}>Diff lines with VCS markers and an error lens hint, 12px</div>
      <div className={`${PANEL} h-40`}>
        <CodeEditor
          fontSize={12}
          lines={highlight(DIFF_SAMPLE, "kotlin").map((l, i) => ({ ...l, diff: i === 2 ? "remove" : i === 3 ? "add" : undefined, marker: i === 3 ? "added" : i === 2 ? "deleted" : undefined }))}
          firstLine={9} inlineHints={{ 12: <span className="rounded-full bg-hz-danger-tint px-2 py-0.5 text-hz-danger-fg">cannot find error</span> }}
        />
      </div>
      <div className={LABEL}>Wrap with a diff sign, ghost suggestion and inline hint on long lines (360px)</div>
      <div className={`${PANEL} h-56`} style={{ width: 360 }}>
        <CodeEditor
          wrap fontSize={12}
          lines={[
            { ...highlight("val message = \"a long string literal that has to wrap inside this narrow panel\"", "kotlin")[0], diff: "add", marker: "added" },
            { ...highlight("return ledger.record(amount, currency, reference, correlationId, tenantId)", "kotlin")[0], ghost: ".also { audit(it) }" },
            { ...highlight("val total = items.sumOf { it.minor * rates.factorFor(it.currency, date) }", "kotlin")[0] },
          ]}
          inlineHints={{ 3: <span className="rounded-full bg-hz-danger-tint px-2 py-0.5 text-hz-danger-fg">Overflow</span> }}
        />
      </div>
      <div className="flex gap-4">
        <div className="flex flex-col gap-2">
          <div className={LABEL}>Wrapped in a 340px panel, 14px, selection, no gutter</div>
          <div className={`${PANEL} h-40`} style={{ width: 340 }}>
            <CodeEditor fontSize={14} wrap showGutter={false} selection={{ from: 2, to: 2 }} language="json" code={'{\n  "currency": "EUR", "factor": 1.0842, "refreshed": "2026-09-30T02:00:00Z", "source": "nightly rate table export"\n}'} />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <div className={LABEL}>Minimap</div>
          <div className={`${PANEL} h-32`}><Minimap viewport={{ from: 3, to: 10 }} /></div>
        </div>
      </div>
    </div>
  );
}

function TerminalDemo() {
  return (
    <div className="flex flex-col gap-4">
      <div className={LABEL}>Default run with sessions strip and live input</div>
      <div className={`${PANEL} h-72`}><Terminal className="flex-1" tabs={["Local", "Tests"]} input /></div>
      <div className={LABEL}>ANSI output (SGR colours, bold, dim)</div>
      <div className={`${PANEL} h-40`}>
        <Terminal className="flex-1" ansi={"\u001b[1;32mPASS\u001b[0m InvoiceServiceTest\n\u001b[1;31mFAIL\u001b[0m RateTableTest \u001b[2m(12 ms)\u001b[0m\n\u001b[33mwarn\u001b[0m 1 test skipped\n\u001b[94minfo\u001b[0m watching for changes\n\u001b[90mdim: bright black\u001b[0m"} />
      </div>
    </div>
  );
}

function ProblemsDemo() {
  return (
    <div className="flex gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className={LABEL}>Grouped by file</div>
        <div className={`${PANEL} h-96`}><ProblemsList className="flex-1" /></div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className={LABEL}>Flat list, every severity</div>
        <div className={`${PANEL} h-96`}>
          <ProblemsList
            className="flex-1" groupByFile={false}
            problems={[
              { id: "e", severity: "error", message: "Cannot find 'lookup' in RateTable", file: "InvoiceService.kt", line: 9, column: 28, source: "compiler", quickFix: "Import RateTable.lookup" },
              { id: "w", severity: "warning", message: "Variable is never reassigned", file: "InvoiceService.kt", line: 9, column: 13, source: "lint" },
              { id: "i", severity: "info", message: "Consider extracting a constant", file: "RateTable.kt", line: 31 },
              { id: "h", severity: "hint", message: "Redundant qualifier name", file: "RateTable.kt", line: 44, column: 9 },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

function AppFrameDemo() {
  return (
    <div style={{ height: 640 }}>
      <AppFrame
        titleBar={<TitleBar />}
        statusBar={<StatusBar />}
        left={<DockPanel />}
        right={
          <DockPanel title="Apollo">
            <div className="flex h-full flex-col gap-4 p-3.5">
              <ChatMessage assistantName="Apollo" message={{ id: "u", role: "user", content: "Refactor post() to use RateTable.lookup and fail fast on a missing rate." }} />
              <ChatMessage assistantName="Apollo" message={{ id: "a", role: "assistant", content: "Moved the lookup into RateTable; waiting on the test run before I touch the ledger." }} />
            </div>
          </DockPanel>
        }
        bottom={
          <DockPanel title="Console">
            <Terminal className="h-full" />
          </DockPanel>
        }
      >
        <EditorTabs />
        <PathBar />
        <CodeEditor className="min-h-0 flex-1" />
      </AppFrame>
    </div>
  );
}

function SettingsDemo({ dark }: { dark: boolean }) {
  const [search, setSearch] = useState(dark ? "mo" : "");
  return <div style={{ height: 520 }} className="flex"><SettingsLayout className="flex-1" modified={dark} search={search} onSearchChange={setSearch} /></div>;
}

export const shellSections: SectionDef[] = [
  { id: "shell-titlebar", group: "Shell", title: "Title bar and run control", render: () => both(() => <TitleBarDemo />) },
  { id: "shell-toolwindow", group: "Shell", title: "Dock bar and dock panel", render: () => both(() => <ToolWindowDemo />) },
  { id: "shell-statusbar", group: "Shell", title: "Status bar", render: () => both(() => <StatusBarDemo />) },
  { id: "shell-editor", group: "Shell", title: "Editor tabs, path bar, code editor, minimap", render: () => both(() => <EditorDemo />) },
  { id: "shell-terminal", group: "Shell", title: "Terminal", render: () => both(() => <TerminalDemo />) },
  { id: "shell-app-frame", group: "Shell", title: "App frame", render: () => both(() => <AppFrameDemo />) },
  { id: "shell-settings", group: "Shell", title: "Settings layout", render: () => both((theme) => <SettingsDemo dark={theme === "dark"} />) },
  { id: "shell-problems", group: "Shell", title: "Problems list", render: () => both(() => <ProblemsDemo />) },
];
