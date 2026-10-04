import {
  AppFrame, Badge, Breadcrumbs, ChatMessage, CodeEditor, DockPanel, EditorTabs, HorizonProvider, Icons, PathBar, ProblemsList, StatusBar, StatusBarItem, StatusDot, Terminal, TitleBar, Tree, highlight,
} from "@horizonloop/ui";

const frame = { height: 740 } as const;

const SOURCE = [
  "package billing.service",
  "",
  "class InvoiceService(private val rateTable: RateTable) {",
  "    fun post(invoice: Invoice): Receipt {",
  "        val rate = rateTable.lookup(invoice.currency)",
  "            ",
  "        val total = invoice.lines.sumOf { it.minor } * rate",
  "        return ledger.record(invoice.id, total)",
  "    }",
  "",
  "    fun refund(receipt: Receipt) = ledger.reverse(receipt)",
  "}",
].join("\n");

const LINES = highlight(SOURCE, "kotlin").map((line, i) => {
  if (i === 4) return { ...line, marker: "modified" as const };
  if (i === 5) return { ...line, ghost: "?: throw MissingRateException()", marker: "added" as const };
  return line;
});

const TERMINAL = [
  { text: "./build test --only InvoiceServiceTest", prompt: true },
  { text: "Compiling 14 sources", tone: "muted" as const },
  { text: "✓ InvoiceServiceTest › posts a converted line item  (42 ms)", tone: "success" as const },
  { text: "✓ InvoiceServiceTest › rounds half up  (18 ms)", tone: "success" as const },
  { text: "✗ InvoiceServiceTest › missing rate throws MissingRateException", tone: "danger" as const },
  { text: "    expected MissingRateException, but nothing was thrown", tone: "danger" as const },
  { text: "3 checks · 2 ok · 1 failed", tone: "info" as const },
];

const TABS = [
  { id: "invoice", label: "InvoiceService.kt", kind: "kotlin" as const, dirty: true },
  { id: "rates", label: "RateTable.kt", kind: "kotlin" as const },
  { id: "json", label: "rates.json", kind: "json" as const, preview: true },
];

const ApolloPanel = () => (
  <DockPanel title="Apollo">
    <div className="flex h-full flex-col gap-4 p-3.5">
      <ChatMessage assistantName="Apollo" message={{ id: "u", role: "user", content: "Refactor post() to use RateTable.lookup and fail fast on a missing rate." }} />
      <ChatMessage assistantName="Apollo" message={{ id: "a", role: "assistant", content: "Moved the lookup into RateTable; waiting on the test run before I touch the ledger." }} />
    </div>
  </DockPanel>
);

const IdeWithApollo = () => (
  <AppFrame
    height="100%" leftWidth={240} rightWidth={360} bottomHeight={200}
    titleBar={<TitleBar project="kotlin-service" branch="feature/rate-table" />}
    left={<DockPanel title="Files"><Tree /></DockPanel>}
    right={<ApolloPanel />} defaultRightOpen
    bottom={<DockPanel title="Run" tabs={[{ id: "console", label: "Console" }, { id: "issues", label: "Issues", count: 3 }]} defaultActiveTab="console"><Terminal className="h-full" lines={TERMINAL} cwd="~/kotlin-service" /></DockPanel>}
    defaultBottomOpen
    statusBar={
      <StatusBar
        left={<Breadcrumbs maxItems={5} size="sm" items={[{ label: "kotlin-service" }, { label: "billing" }, { label: "InvoiceService.kt" }]} />}
        right={
          <>
            <StatusBarItem className="font-hz-mono">6:13</StatusBarItem>
            <StatusBarItem>UTF-8</StatusBarItem>
            <StatusBarItem icon={<Icons.GitBranch />}>feature/rate-table</StatusBarItem>
            <StatusBarItem icon={<StatusDot status="ai" pulse={false} />} tone="ai">Apollo · working</StatusBarItem>
          </>
        }
      />
    }
  >
    <EditorTabs tabs={TABS} defaultActive="invoice" />
    <PathBar />
    <CodeEditor className="min-h-0 flex-1" lines={LINES} caretLine={6} inlineHints={{ 6: <Badge tone="ai" size="sm" icon={<Icons.Sparkles />}>Apollo</Badge> }} />
  </AppFrame>
);

export const ApolloSession = () => (
  <div style={frame}><IdeWithApollo /></div>
);

export const Defaults = () => (
  <div style={frame}><AppFrame /></div>
);

export const IssuesDocked = () => (
  <div style={frame}>
    <AppFrame
      height="100%" bottomHeight={240}
      titleBar={<TitleBar project="kotlin-service" branch="feature/rate-table" />}
      left={null}
      bottom={<DockPanel title="Issues"><ProblemsList className="h-full" /></DockPanel>}
      defaultBottomOpen bottomTool="issues"
      statusBar={<StatusBar left={<StatusBarItem icon={<Icons.Error />} tone="danger">3 errors</StatusBarItem>} right={<><StatusBarItem className="font-hz-mono">9:28</StatusBarItem><StatusBarItem icon={<Icons.GitBranch />}>feature/rate-table</StatusBarItem></>} />}
    >
      <EditorTabs tabs={TABS} defaultActive="invoice" />
      <PathBar />
      <CodeEditor className="min-h-0 flex-1" lines={LINES} />
    </AppFrame>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...frame, background: "var(--color-hz-canvas)" }}><IdeWithApollo /></div>
  </HorizonProvider>
);
