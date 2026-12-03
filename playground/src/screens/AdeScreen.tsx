import { useState } from "react";
import type { ReactNode } from "react";
import {
  AgentStatus, AppFrame, Badge, Breadcrumbs, Button, ChatThread, CodeEditor, ContextMeter, DiffReview, DockPanel, EditorTabs, IconButton, Icons, PathBar,
  PermissionPrompt, ProblemsList, PromptComposer, Sheet, StatusBar, StatusBarItem, StatusDot, Terminal, Tree, TitleBar, highlight,
} from "@horizonloop/ui";
import type { Attachment, ChatMessageData, CodeLine, DiffFile, MentionItem, ModelOption, Problem, SlashCommand, TerminalLine } from "@horizonloop/ui";

/* One story runs through the screen: Apollo (Balanced) moves the rate lookup in post() onto RateTable and is about to
 * make a missing rate throw MissingRateException; the test for that case fails until the throw exists. */

const MODEL = "apollo-balanced";
const MODELS: ModelOption[] = [
  { id: "apollo-deep", name: "Apollo Deep", description: "Hardest refactors and long investigations", context: "200K", badge: "Most capable", speed: 1, intelligence: 3 },
  { id: "apollo-balanced", name: "Apollo Balanced", description: "Everyday edits, reviews and tests", context: "200K", speed: 2, intelligence: 2 },
  { id: "apollo-fast", name: "Apollo Fast", description: "Quick questions and small fixes", context: "128K", badge: "Fastest", speed: 3, intelligence: 1 },
];
const COMMANDS: SlashCommand[] = [
  { name: "explain", description: "Explain the selected code" },
  { name: "fix", description: "Fix the failing test or error" },
  { name: "test", description: "Write tests for this file" },
  { name: "refactor", description: "Restructure without changing behaviour" },
];
const MENTIONS: MentionItem[] = [
  { id: "m-invoice", label: "InvoiceService.kt", kind: "kotlin", detail: "billing/" },
  { id: "m-rate", label: "RateTable.kt", kind: "kotlin", detail: "billing/" },
  { id: "m-readme", label: "README.md", kind: "md" },
];

/* The file in the editor. Line 6 is the caret line, mid-edit under the lookup: it carries the ghost suggestion and the inline hint. */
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

const LINES: CodeLine[] = highlight(SOURCE, "kotlin").map((line, i) => {
  if (i === 4) return { ...line, marker: "modified" as const };
  if (i === 5) return { ...line, ghost: "?: throw MissingRateException()", marker: "added" as const };
  return line;
});

const ATTACHMENTS: Attachment[] = [
  { id: "f1", name: "InvoiceService.kt", kind: "kotlin", tokens: 1240 },
  { id: "f2", name: "RateTable.kt", kind: "kotlin", tokens: 1850 },
];

const MESSAGES: ChatMessageData[] = [
  { id: "u1", role: "user", content: "Use RateTable in post(); fail on a missing rate.", createdAt: "10:42" },
  {
    id: "a1", role: "assistant", model: "Apollo Balanced", createdAt: "10:42", streaming: true,
    thinking: {
      variant: "steps", simulate: false, defaultCollapsed: true, elapsedMs: 6000,
      steps: [
        { id: "read", label: "Reading InvoiceService.kt", status: "done" },
        { id: "usages", label: "Finding RateTable usages", status: "done" },
        { id: "plan", label: "Planning the edit", status: "done" },
      ],
    },
    toolCalls: [
      { id: "t2", tool: "edit_file", title: "Edit InvoiceService.kt", status: "running" },
    ],
    content: "```kotlin\nval rate = rateTable.lookup(invoice.currency)\n```\n\nNext: throw `MissingRateException`, then run",
  },
];

/** A hunk built from its lines, so the header counts and the file totals always match what is shown. */
function hunk(id: string, oldStart: number, newStart: number, scope: string, lines: [("add" | "remove" | undefined), string][]) {
  const old = lines.filter(([d]) => d !== "add").length;
  const now = lines.filter(([d]) => d !== "remove").length;
  const highlighted = lines.map(([diff, text]) => ({ ...highlight(text, "kotlin")[0], ...(diff ? { diff } : {}) }));
  return { id, header: `@@ -${oldStart},${old} +${newStart},${now} @@ ${scope}`, lines: highlighted };
}
const file = (path: string, hunks: ReturnType<typeof hunk>[]): DiffFile => ({
  path, kind: "kotlin", hunks,
  added: hunks.reduce((n, h) => n + h.lines.filter((l) => l.diff === "add").length, 0),
  removed: hunks.reduce((n, h) => n + h.lines.filter((l) => l.diff === "remove").length, 0),
});

const DIFF: DiffFile[] = [
  file("billing/service/InvoiceService.kt", [
    hunk("h1", 4, 4, "class InvoiceService", [
      [undefined, "    fun post(invoice: Invoice): Receipt {"],
      ["remove", "        val rate = rates[invoice.currency]"],
      ["add", "        val rate = rateTable.lookup(invoice.currency)"],
      [undefined, "        val total = invoice.lines.sumOf { it.minor } * rate"],
    ]),
  ]),
  file("billing/service/InvoiceServiceTest.kt", [
    hunk("h2", 31, 31, "class InvoiceServiceTest", [
      [undefined, "    @Test fun `rounds half up`() { /* ... */ }"],
      ["add", "    @Test fun `missing rate throws MissingRateException`() {"],
      ["add", "        assertFailsWith<MissingRateException> { service.post(invoiceIn(\"XTS\")) }"],
      ["add", "    }"],
    ]),
  ]),
];

const TERMINAL: TerminalLine[] = [
  { text: "./build test --only InvoiceServiceTest", prompt: true },
  { text: "Compiling 14 sources", tone: "muted" },
  { text: "✓ InvoiceServiceTest › posts a converted line item  (42 ms)", tone: "success" },
  { text: "✓ InvoiceServiceTest › rounds half up  (18 ms)", tone: "success" },
  { text: "✗ InvoiceServiceTest › missing rate throws MissingRateException", tone: "danger" },
  { text: "    expected MissingRateException, but nothing was thrown", tone: "danger" },
  { text: "    at InvoiceService.post (InvoiceService.kt:5)", tone: "muted" },
  { text: "3 checks · 2 ok · 1 failed", tone: "info" },
];

const PROBLEMS: Problem[] = [
  { id: "p1", severity: "error", message: "Expected MissingRateException, but nothing was thrown", file: "InvoiceServiceTest.kt", line: 34, source: "test" },
  { id: "p2", severity: "warning", message: "Result of rateTable.lookup() may be null", file: "InvoiceService.kt", line: 5, source: "compiler", quickFix: "Throw MissingRateException" },
  { id: "p3", severity: "info", message: "Parameter 'receipt' could be a value class", file: "InvoiceService.kt", line: 11, source: "lint" },
];

const TABS = [
  { id: "invoice", label: "InvoiceService.kt", kind: "kotlin" as const, dirty: true },
  { id: "rates", label: "RateTable.kt", kind: "kotlin" as const },
  { id: "json", label: "rates.json", kind: "json" as const, preview: true },
  { id: "readme", label: "README.md", kind: "md" as const, pinned: true },
];

type Tool = "console" | "issues";

/** A live agent for the Apollo panel, supplied by the host (horizonui.dev's hero): its status line, its thread, and
 * the text it is typing into the composer. */
export interface AdeLiveAgent { status: ReactNode; thread: ReactNode; composerText: string }

/** The IDE with an Apollo chat docked on the right. Everything is prop-driven; nothing is fetched or simulated.
 * `container` keeps the Review changes sheet inside a mock (a transformed element) and leaves the page around it usable;
 * `onSettings` is the title bar's Settings key; `live` replaces the panel's demo status, thread and composer text. */
export function AdeScreen({ container, onSettings, live }: { container?: HTMLElement | null; onSettings?: () => void; live?: AdeLiveAgent } = {}) {
  const [tool, setTool] = useState<Tool>("console");
  const [tab, setTab] = useState("invoice");
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>(ATTACHMENTS);
  const [rightOpen, setRightOpen] = useState(true);
  const [bottomOpen, setBottomOpen] = useState(true);

  const hide = (onHide: () => void) => <IconButton size="sm" icon={<Icons.Minus />} label="Hide" onClick={onHide} />;

  const bottom = (
    <DockPanel
      title="Run"
      tabs={[{ id: "console", label: "Console" }, { id: "issues", label: "Issues", count: PROBLEMS.length }]}
      activeTab={tool} onActiveTabChange={(id) => setTool(id as Tool)}
      actions={hide(() => setBottomOpen(false))}
    >
      {tool === "console" ? <Terminal className="h-full" lines={TERMINAL} cwd="~/kotlin-service" /> : <ProblemsList className="h-full" problems={PROBLEMS} />}
    </DockPanel>
  );

  const review = (
    <Sheet
      side="right" width={640} title="Review changes" description="2 files changed by Apollo"
      container={container} modal={container == null}
      trigger={<Button variant="secondary" size="sm" leading={<Icons.Diff />}>Review changes (2)</Button>}
    >
      <DiffReview files={DIFF} />
    </Sheet>
  );

  const right = (
    <DockPanel title="Apollo" actions={<>{review}{hide(() => setRightOpen(false))}</>}>
      <div className="flex h-full min-h-0 flex-col">
        {live ? live.status : <AgentStatus name="Apollo" detail="Editing InvoiceService.kt" state="acting" model={MODEL} elapsedMs={42000} className="shrink-0 px-3.5 pb-2" />}
        {live ? live.thread : <ChatThread assistantName="Apollo" messages={MESSAGES} footer={<PermissionPrompt assistantName="Apollo" description={null} action={{ tool: "bash", summary: "Run the InvoiceService tests", command: "./build test --only InvoiceServiceTest", risk: "medium" }} />} className="min-h-0 flex-1" />}
        <div className="shrink-0 p-3">
          <PromptComposer
            value={live ? live.composerText : text} onValueChange={setText} assistantName="Apollo" commands={COMMANDS} mentions={MENTIONS} models={MODELS} model={MODEL}
            attachments={attachments} onAttachmentsChange={setAttachments}
            contextMeter={<ContextMeter compact />}
            placeholder="Ask Apollo, or type / for commands"
          />
        </div>
      </div>
    </DockPanel>
  );

  return (
    <AppFrame
      height="100%" leftWidth={220} rightWidth={460}
      titleBar={<TitleBar aiActive onStop={() => {}} onSettings={onSettings} />}
      left={<DockPanel title="Files"><Tree /></DockPanel>}
      right={right} rightOpen={rightOpen} onRightOpenChange={setRightOpen}
      bottom={bottom} bottomOpen={bottomOpen} onBottomOpenChange={setBottomOpen}
      bottomTool={tool} onBottomToolChange={setTool}
      statusBar={
        <StatusBar
          left={<Breadcrumbs maxItems={5} size="sm" items={[{ label: "kotlin-service" }, { label: "billing" }, { label: "InvoiceService.kt" }]} />}
          right={
            <>
              <StatusBarItem className="font-hz-mono">6:13</StatusBarItem>
              <StatusBarItem>UTF-8</StatusBarItem>
              <StatusBarItem icon={<Icons.GitBranch />}>feature/rate-table</StatusBarItem>
              <StatusBarItem icon={<StatusDot status="ai" />}><span className="hz-ai-shimmer">Apollo · working</span></StatusBarItem>
            </>
          }
        />
      }
    >
      <EditorTabs tabs={TABS} active={tab} onActiveChange={setTab} />
      <PathBar />
      <CodeEditor
        className="min-h-0 flex-1" lines={LINES} caretLine={6} fontSize={13}
        inlineHints={{ 6: <Badge tone="ai" size="sm" icon={<Icons.Sparkles />}>Apollo</Badge> }}
      />
    </AppFrame>
  );
}
