import type { ReactNode } from "react";
import { AgentLiveView, AgentStatus, Blueprint, ChatMessage, ChatThread, CodeBlock, ContextMeter, ContextTray, DecisionCard, DiffReview, HorizonProvider, InlineSuggestion, InsightCarousel, Markdown, ModelPicker, ParameterPanel, PermissionPrompt, PlanChecklist, PromptComposer, Question, ReviewFinding, SelectionToolbar, SessionList, StreamedAnswer, ThoughtTrace, TokenUsage, ToolRun, ToolRunGroup, WorkflowGraph } from "@horizonloop/ui";
import type { ChatMessageData, DiffFile, Finding, FlowEdge, FlowNode, PlanItem, ToolRunData } from "@horizonloop/ui";
import { DEMO_COMMANDS, DEMO_DECISIONS, DEMO_INSIGHTS, DEMO_LIVE_LOG, DEMO_MENTIONS, DEMO_REASONING, DEMO_SESSIONS, DEMO_SOURCES, DEMO_SUGGESTIONS, DEMO_THOUGHT_CODE, DEMO_THOUGHT_STEPS, DEMO_TOKEN_HISTORY, MODELS, MockBrowser } from "../demo";
import { Specimen } from "../Section";
import type { SectionDef } from "./registry";

const both = (node: (theme: "light" | "dark") => ReactNode) => (
  <>
    {(["light", "dark"] as const).map((theme) => (
      <Specimen key={theme} label={theme === "light" ? "Light" : "Dark"} wide>
        <HorizonProvider theme={theme} className="rounded-hz-card bg-hz-surface p-4">{node(theme)}</HorizonProvider>
      </Specimen>
    ))}
  </>
);

const Caption = ({ children }: { children: ReactNode }) => <div className="text-hz-xs text-hz-fg-subtle">{children}</div>;

const STEPS_DONE = [
  { id: "read", label: "Reading InvoiceService.kt", detail: "214 lines, one hard-coded rate map", status: "done" as const },
  { id: "find", label: "Finding RateTable usages", detail: "3 call sites in billing/", status: "done" as const },
  { id: "plan", label: "Planning the edit", status: "done" as const },
];

function ThinkingDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <Caption>steps, in progress</Caption>
      <ThoughtTrace simulate={false} steps={DEMO_THOUGHT_STEPS} />
      <Caption>steps, settled</Caption>
      <ThoughtTrace simulate={false} steps={STEPS_DONE} elapsedMs={8000} />
      <Caption>steps, collapsed</Caption>
      <ThoughtTrace simulate={false} steps={STEPS_DONE} elapsedMs={8000} defaultCollapsed />
      <Caption>reasoning, streaming</Caption>
      <ThoughtTrace simulate={false} variant="reasoning" reasoning="InvoiceService.post() builds the rate map inline on every call. RateTable already caches lookups per currency pair, so the map can" />
      <Caption>reasoning, settled and collapsed (4 line preview)</Caption>
      <ThoughtTrace simulate={false} variant="reasoning" reasoning={DEMO_REASONING} elapsedMs={12000} defaultCollapsed />
      <Caption>search</Caption>
      <ThoughtTrace simulate={false} variant="search" sources={DEMO_SOURCES} elapsedMs={5000} />
      <Caption>coding</Caption>
      <ThoughtTrace simulate={false} variant="coding" code={DEMO_THOUGHT_CODE} elapsedMs={3000} />
    </div>
  );
}

const PARTIAL = "I moved the rate handling in **InvoiceService.kt** onto `RateTable`. `post()` now fails fast when a rate is missing instead of falling back to";

function StreamingDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <Caption>streaming (caret solid, tail fade)</Caption>
      <StreamedAnswer simulate={false} streaming content={PARTIAL} />
      <Caption>done: Markdown blocks, citations, follow-ups</Caption>
      <StreamedAnswer simulate={false} sources={[{ id: "1", title: "RateTable.kt", url: "https://docs.example.com/billing/rate-table" }, { id: "2", title: "InvoiceServiceTest.kt" }]} followUps={["Run InvoiceServiceTest", "Show the diff"]} />
      <Caption>Markdown on its own: ordered list, copy button</Caption>
      <Markdown onCopyCode={() => {}} source={"1. Extract the rate lookup\n2. Delete the fallback\n3. Run the billing tests\n\n```bash\n./build test billing\n```"} />
    </div>
  );
}

const STATES = ["idle", "thinking", "acting", "waiting", "error", "done"] as const;

function StatusDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-3">
      {STATES.map((state, i) => (
        <AgentStatus key={state} name="Apollo" model="apollo-deep" state={state} elapsedMs={(i + 1) * 13000} detail={state === "waiting" ? "Approve the edit to InvoiceService.kt" : state === "error" ? "Test run failed: MissingRateException" : state === "done" ? "Edited 2 files" : state === "thinking" || state === "acting" ? "Editing InvoiceService.kt" : undefined} />
      ))}
      <Caption>compact</Caption>
      {STATES.map((state, i) => <AgentStatus key={state} name="Apollo" compact state={state} elapsedMs={(i + 1) * 13000} detail={state === "thinking" || state === "acting" || state === "waiting" ? "Editing InvoiceService.kt" : undefined} />)}
    </div>
  );
}

const STATE_MESSAGES: ChatMessageData[] = [
  { id: "u1", role: "user", content: "Add a test for the missing-rate path in InvoiceService.", attachments: [{ id: "a1", name: "InvoiceServiceTest.kt", kind: "kotlin", tokens: 920 }, { id: "a2", name: "RateTable.kt", kind: "kotlin", tokens: 1850 }], createdAt: "10:42" },
  { id: "s1", role: "system", content: "Apollo Balanced joined the session" },
  {
    id: "a1", role: "assistant", model: "Apollo Balanced", createdAt: "10:42",
    thinking: { variant: "steps", simulate: false, elapsedMs: 5000, steps: [{ id: "r", label: "Reading InvoiceServiceTest.kt", status: "done" }, { id: "p", label: "Planning the test", status: "done" }] },
    toolCalls: [
      { id: "t1", tool: "read_file", title: "Read InvoiceServiceTest.kt", status: "success" },
      { id: "t2", tool: "edit_file", title: "Edit InvoiceServiceTest.kt", status: "running" },
      { id: "t3", tool: "bash", title: "./build test --only InvoiceServiceTest", status: "pending" },
    ],
    content: "I added `missing rate throws MissingRateException` next to the other `post()` tests. It builds an invoice in a currency the rate table does not know and asserts the typed error. Running it now to",
    streaming: true,
  },
  { id: "u2", role: "user", content: "Also cover the zero-amount case." },
  { id: "a2", role: "assistant", model: "Apollo Balanced", error: "The model service did not respond. Nothing was changed." },
];

function ChatDemo() {
  return (
    <div className="flex flex-col gap-4">
      <Caption>default conversation, then the composer (thread kept at the top)</Caption>
      <div style={{ height: 640 }} className="flex flex-col overflow-hidden rounded-hz-card bg-hz-surface shadow-hz-1">
        <ChatThread autoScroll={false} />
        <div className="px-4 pb-4"><PromptComposer /></div>
      </div>
      <Caption>user bubble with attachments, system pill, live tool calls, streaming answer, error with retry, typing</Caption>
      <div style={{ height: 640 }} className="flex flex-col overflow-hidden rounded-hz-card bg-hz-surface shadow-hz-1">
        <ChatThread autoScroll={false} assistantName="Apollo" messages={STATE_MESSAGES} typing />
      </div>
      <Caption>empty state</Caption>
      <div style={{ height: 360 }} className="flex flex-col overflow-hidden rounded-hz-card bg-hz-surface shadow-hz-1">
        <ChatThread assistantName="Apollo" messages={[]} suggestions={DEMO_SUGGESTIONS} />
      </div>
      <Caption>assistant message alone (hover for the action row)</Caption>
      <ChatMessage />
    </div>
  );
}

const ATTACHED = [
  { id: "1", name: "InvoiceService.kt", kind: "kotlin" as const, tokens: 1850 },
  { id: "2", name: "RateTable.kt", kind: "kotlin" as const, tokens: 640 },
  { id: "3", name: "ledger-export.png", size: "48 KB" },
];

function ComposerDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <Caption>model picker (open) and compact trigger</Caption>
      <div style={{ minHeight: 260 }} className="flex items-start gap-4">
        <ModelPicker defaultOpen />
        <ModelPicker compact />
      </div>
      <Caption>focused, with attachments, slash menu open</Caption>
      <div style={{ paddingTop: 240 }}>
        <PromptComposer state="focused" defaultValue="/te" commands={DEMO_COMMANDS} mentions={DEMO_MENTIONS} models={MODELS} model="apollo-deep" attachments={ATTACHED} />
      </div>
      <Caption>mention menu open</Caption>
      <div style={{ paddingTop: 208 }}>
        <PromptComposer state="focused" defaultValue="Check @Inv" />
      </div>
      <Caption>busy: Stop, AI border, status text</Caption>
      <PromptComposer busy defaultValue="Run the billing tests and fix what breaks" />
      <Caption>resting, empty</Caption>
      <PromptComposer />
      <Caption>pill variant, with attachment</Caption>
      <PromptComposer variant="pill" commands={DEMO_COMMANDS} mentions={DEMO_MENTIONS} models={MODELS} model="apollo-deep" attachments={ATTACHED.slice(0, 1)} />
      <Caption>pill, busy</Caption>
      <PromptComposer variant="pill" busy />
      <Caption>disabled</Caption>
      <PromptComposer disabled />
    </div>
  );
}

const EDIT_DIFF = "@@ InvoiceService.kt\n-    val rate = rates[invoice.currency] ?: defaultRate\n+    val rate = rateTable.lookup(invoice.currency)\n+        ?: throw MissingRateException(invoice.currency)";
const TOOL_STATES: ToolRunData[] = [
  { id: "p", tool: "search", title: "Search for defaultRate", status: "pending" },
  { id: "r", tool: "web", title: "Fetch the rate table notes", status: "running" },
  { id: "s", tool: "read_file", title: "Read RateTable.kt", status: "success", durationMs: 90 },
  { id: "e", tool: "bash", title: "./build test --only InvoiceServiceTest", status: "error", durationMs: 5100 },
  { id: "d", tool: "edit_file", title: "Edit LedgerExport.kt", status: "denied" },
];
const EXPANDED: ToolRunData = {
  id: "x", tool: "edit_file", title: "Edit InvoiceService.kt", status: "success", durationMs: 340,
  args: { path: "billing/InvoiceService.kt", replacements: 1 }, result: EDIT_DIFF, resultKind: "diff",
};
const FAILED: ToolRunData = {
  id: "f", tool: "bash", title: "./build test --only InvoiceServiceTest", status: "error", durationMs: 5100,
  args: { command: "./build test --only InvoiceServiceTest", cwd: "billing/" }, error: "1 test failed: missing rate throws MissingRateException",
  result: "InvoiceServiceTest\n  posts a ledger entry ........ ok\n  missing rate throws ......... FAILED",
};

function ToolsDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <Caption>every status: queued, running, done, failed, denied</Caption>
      <div className="flex flex-col gap-1.5">{TOOL_STATES.map((c) => <ToolRun key={c.id} call={c} />)}</div>
      <Caption>expanded: args and a diff result</Caption>
      <ToolRun defaultOpen call={EXPANDED} />
      <Caption>expanded: failed run with the error and output</Caption>
      <ToolRun defaultOpen call={FAILED} />
      <Caption>group, collapsed (default: all calls finished)</Caption>
      <ToolRunGroup />
      <Caption>group, open, one call in progress and one failed</Caption>
      <ToolRunGroup calls={[TOOL_STATES[1], TOOL_STATES[2], TOOL_STATES[3]]} />
    </div>
  );
}

const PLAN_STATES: PlanItem[] = [
  { id: "a", label: "Read InvoiceService.kt", status: "done" },
  { id: "b", label: "Drop the defaultRate fallback", status: "skipped", detail: "Still used by the export job" },
  { id: "c", label: "Update the call sites", status: "active", children: [
    { id: "c1", label: "billing/InvoiceService.kt", status: "done" },
    { id: "c2", label: "billing/LedgerExport.kt", status: "active" },
  ] },
  { id: "d", label: "Run InvoiceServiceTest", status: "failed", detail: "1 failing" },
  { id: "e", label: "Summarise the change", status: "pending" },
];

function PlanDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <Caption>list, default plan</Caption>
      <PlanChecklist />
      <Caption>list, every status with a nested step, rows are buttons (onToggle)</Caption>
      <PlanChecklist title="Refactor plan" items={PLAN_STATES} onToggle={() => {}} />
      <Caption>capsules</Caption>
      <PlanChecklist variant="capsules" />
      <Caption>capsules, every status</Caption>
      <PlanChecklist variant="capsules" title="Refactor plan" items={PLAN_STATES.filter((i) => !i.children)} />
    </div>
  );
}

function ApprovalDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <Caption>pending (AI border; Esc / Enter / Cmd+Enter while focus is inside)</Caption>
      <PermissionPrompt />
      <Caption>pending, denial note open</Caption>
      <PermissionPrompt defaultNoteOpen />
      <Caption>high risk, files listed</Caption>
      <PermissionPrompt title="Apollo wants to reset the working tree" description="Uncommitted changes in billing/ will be discarded." action={{ tool: "bash", summary: "Discard local edits", command: "git reset --hard HEAD", files: ["billing/InvoiceService.kt", "billing/RateTable.kt"], risk: "high" }} />
      <Caption>decided: allowed once, always allowed, denied with a note</Caption>
      <PermissionPrompt decided="allow-once" />
      <PermissionPrompt decided="allow-always" />
      <PermissionPrompt decided="deny" decidedNote="Run only the unit tests" />
    </div>
  );
}

function SessionsDemo() {
  return (
    <div className="flex max-w-sm flex-col gap-4">
      <Caption>default sessions, one selected (a waiting row, an unread row, an error)</Caption>
      <div className="rounded-hz-card bg-hz-panel p-2"><SessionList sessions={DEMO_SESSIONS} defaultValue="s1" /></div>
      <Caption>sparse rows: no branch, no changes</Caption>
      <div className="rounded-hz-card bg-hz-panel p-2">
        <SessionList sessions={[{ id: "a", title: "Explain the billing module", status: "idle", updated: "now" }, { id: "b", title: "Rename MissingRateException", status: "thinking", updated: "1m", unread: true }]} defaultValue="a" />
      </div>
    </div>
  );
}

const SNIPPET = `fun post(invoice: Invoice): Receipt {
    val rate = rateTable.lookup(invoice.currency)
        ?: throw MissingRateException(invoice.currency)
    return ledger.record(invoice, rate)
}`;
const PATCH = "@@ -41,3 +41,4 @@ fun post\n-    val rate = rates[invoice.currency] ?: defaultRate\n+    val rate = rateTable.lookup(invoice.currency)\n+        ?: throw MissingRateException(invoice.currency)\n     val amount = invoice.total.convert(rate)";
const LONG_LOG = Array.from({ length: 24 }, (_, i) => `[${String(i + 1).padStart(2, "0")}] billing.InvoiceServiceTest > case ${i + 1} ........ ok`).join("\n");

function CodeDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <Caption>default: header, language, Copy</Caption>
      <CodeBlock />
      <Caption>Apply and Insert, line numbers</Caption>
      <CodeBlock code={SNIPPET} language="kotlin" filename="InvoiceService.kt" showLineNumbers onApply={() => {}} onInsert={() => {}} />
      <Caption>applied</Caption>
      <CodeBlock code={SNIPPET} language="kotlin" filename="InvoiceService.kt" onApply={() => {}} applied />
      <Caption>diff variant</Caption>
      <CodeBlock code={PATCH} language="diff" variant="diff" filename="InvoiceService.kt" showLineNumbers />
      <Caption>max height scrolls, no file name</Caption>
      <CodeBlock code={LONG_LOG} language="plain" maxHeight={120} />
      <Caption>wrapped lines</Caption>
      <CodeBlock wrap code={"./build test --only InvoiceServiceTest --retries 2 --report-dir build/reports/tests --fail-fast --parallel"} language="bash" />
    </div>
  );
}

const line = (text: string, diff?: "add" | "remove") => ({ tokens: text ? [{ text }] : [], ...(diff ? { diff } : {}) });
const REVIEWED: DiffFile[] = [
  { path: "billing/InvoiceService.kt", kind: "kotlin", added: 2, removed: 1, hunks: [
    { id: "a", header: "@@ -41,3 +41,4 @@ fun post", status: "accepted", lines: [line("val rate = rates[invoice.currency]", "remove"), line("val rate = rateTable.lookup(invoice.currency)", "add")] },
    { id: "b", header: "@@ -58,2 +59,3 @@ fun refund", status: "rejected", lines: [line("return ledger.reverse(receipt)", "add")] },
    { id: "c", header: "@@ -70,2 +72,3 @@ fun export", lines: [line("val rows = ledger.rows()"), line("log.info(\"exporting\")", "add"), line("return rows")] },
  ] },
];

function DiffDemo() {
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <Caption>unified (hover or focus a hunk for Accept / Reject)</Caption>
      <DiffReview onAcceptAll={() => {}} onRejectAll={() => {}} />
      <Caption>split</Caption>
      <DiffReview defaultView="split" />
      <Caption>controlled statuses: accepted, rejected, pending</Caption>
      <DiffReview files={REVIEWED} />
    </div>
  );
}

const BREAKDOWN = [
  { label: "System", tokens: 6000, tone: "cat-1" as const }, { label: "Files", tokens: 98000, tone: "cat-2" as const }, { label: "Chat", tokens: 52000, tone: "cat-3" as const },
  { label: "Tools", tokens: 14000, tone: "cat-4" as const }, { label: "Memory", tokens: 12000, tone: "cat-5" as const }, { label: "Images", tokens: 8000, tone: "cat-6" as const },
];

function ContextDemo() {
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <Caption>tray, row (first item pinned)</Caption>
      <ContextTray onRemove={() => {}} onPinChange={() => {}} />
      <Caption>tray, grid, every kind</Caption>
      <ContextTray layout="grid" items={[
        { id: "1", kind: "file", label: "RateTable.kt", detail: "billing/", tokens: 1200, pinned: true },
        { id: "2", kind: "selection", label: "InvoiceService.kt:41-52", detail: "12 lines", tokens: 340 },
        { id: "3", kind: "symbol", label: "RateTable.lookup", detail: "function", tokens: 90 },
        { id: "4", kind: "url", label: "Rate table notes", detail: "docs.example.com", tokens: 2100 },
        { id: "5", kind: "doc", label: "Ledger drift postmortem", detail: "docs", tokens: 3800 },
        { id: "6", kind: "terminal", label: "Last test run", detail: "1 failed", tokens: 620 },
        { id: "7", kind: "image", label: "rate-flow.png", detail: "48 KB", tokens: 480 },
        { id: "8", kind: "file", label: "InvoiceServiceIntegrationTest.kt", detail: "billing/test/", tokens: 5400, pinned: true },
      ]} />
      <Caption>meter, 42%</Caption>
      <ContextMeter />
      <Caption>meter, 85% (warning) and 97% (danger)</Caption>
      <ContextMeter limit={200_000} used={170_000} breakdown={BREAKDOWN.map((b) => ({ ...b, tokens: Math.round(b.tokens * 0.85 * 200_000 / 190_000) }))} />
      <ContextMeter limit={200_000} used={194_000} breakdown={BREAKDOWN} />
      <Caption>meter, compact (hover or focus for the breakdown)</Caption>
      <div className="flex items-center gap-4"><ContextMeter compact /><ContextMeter compact limit={200_000} used={170_000} /><ContextMeter compact limit={200_000} used={194_000} /></div>
      <Caption>token usage</Caption>
      <div className="flex flex-wrap gap-4"><TokenUsage /><TokenUsage cost={42.5} budget={50} history={DEMO_TOKEN_HISTORY} period="This week" input={4_800_000} output={610_000} cached={2_200_000} /></div>
    </div>
  );
}

function InlineDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <Caption>suggestion pending: focus it, Tab accepts, Esc dismisses, Option+Down moves to the next</Caption>
      <InlineSuggestion onAccept={() => {}} onReject={() => {}} onNext={() => {}} />
      <Caption>a single suggestion has no next hint</Caption>
      <InlineSuggestion total={1} />
      <Caption>selection toolbar, above the text</Caption>
      <div className="flex justify-center py-2"><SelectionToolbar onAction={() => {}} /></div>
      <Caption>below, with shortcuts</Caption>
      <div className="flex justify-center py-2"><SelectionToolbar anchor="below" text="rates.lookup(currency)" actions={[{ id: "ask", label: "Ask", ai: true, shortcut: "⌘L" }, { id: "explain", label: "Explain", ai: true }, { id: "copy", label: "Copy", shortcut: "⌘C" }]} /></div>
    </div>
  );
}

/* Insight and flow (Task 28). Motion is frozen (reducedMotion) so screenshots are deterministic. */
const still = (node: (theme: "light" | "dark") => ReactNode) => (
  <>
    {(["light", "dark"] as const).map((theme) => (
      <Specimen key={theme} label={theme === "light" ? "Light" : "Dark"} wide>
        <HorizonProvider theme={theme} reducedMotion className="rounded-hz-card bg-hz-surface p-4">{node(theme)}</HorizonProvider>
      </Specimen>
    ))}
  </>
);

const KIND_NODES: FlowNode[] = [
  { id: "t", label: "Nightly schedule", kind: "trigger", status: "done", detail: "02:00 UTC" },
  { id: "a", label: "Triage agent", kind: "agent", status: "done", detail: "Grouped 14 failures" },
  { id: "x", label: "Run test suite", kind: "tool", status: "running", detail: "./build test" },
  { id: "c", label: "Any failures?", kind: "condition" },
  { id: "e", label: "Open issue", kind: "output", status: "error", detail: "Tracker unreachable" },
  { id: "o", label: "Post summary", kind: "output" },
];
const KIND_EDGES: FlowEdge[] = [{ from: "t", to: "a" }, { from: "a", to: "x" }, { from: "x", to: "c" }, { from: "c", to: "e", label: "yes" }, { from: "c", to: "o", label: "no" }];
const LONG_NODES: FlowNode[] = [
  { id: "a", label: "Fetch changes", kind: "tool", status: "done" },
  { id: "b", label: "Review agent", kind: "agent", status: "done" },
  { id: "c", label: "Apply fixes", kind: "agent", status: "running", detail: "2 of 5 files" },
  { id: "d", label: "Publish", kind: "output" },
];
const LONG_EDGES: FlowEdge[] = [{ from: "a", to: "b" }, { from: "b", to: "c" }, { from: "c", to: "d" }, { from: "a", to: "d", label: "no changes" }];

function FlowDemo() {
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <Caption>default flow: the running node carries the AI ring, its incoming edge flows</Caption>
      <WorkflowGraph />
      <Caption>horizontal</Caption>
      <WorkflowGraph direction="horizontal" />
      <Caption>every node kind and status</Caption>
      <WorkflowGraph nodes={KIND_NODES} edges={KIND_EDGES} onNodeClick={() => {}} />
      <Caption>an edge that skips ranks travels in a lane beside the nodes</Caption>
      <WorkflowGraph nodes={LONG_NODES} edges={LONG_EDGES} />
    </div>
  );
}

function InsightsDemo() {
  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <Caption>insight carousel, page 1</Caption>
      <InsightCarousel />
      <Caption>page 2</Caption>
      <InsightCarousel insights={DEMO_INSIGHTS} defaultPage={1} />
      <Caption>parameter panel</Caption>
      <div className="max-w-md"><ParameterPanel /></div>
      <Caption>decision card: recommended option preselected</Caption>
      <DecisionCard />
      <Caption>another option selected</Caption>
      <DecisionCard options={DEMO_DECISIONS} title="How should I fix the flaky test?" defaultValue="integration" />
    </div>
  );
}

const DONE_LOG = [
  { time: "10:42:07", text: "Opened Billing, then Plans" },
  { time: "10:42:11", text: "Read the current plan table" },
  { time: "10:42:19", text: "Selected the Pro plan row" },
  { time: "10:42:26", text: "Changed the seat limit to 25" },
  { time: "10:42:31", text: "Saving the draft" },
];

function AgentScreenDemo() {
  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <Caption>acting</Caption>
      <AgentLiveView onPause={() => {}} onStop={() => {}} onTakeOver={() => {}} />
      <Caption>waiting for the user</Caption>
      <AgentLiveView agentName="Apollo" state="waiting" task="Confirm the plan price change" progress={70} log={DEMO_LIVE_LOG} frame={<MockBrowser reduced={false} active={false} />} />
      <Caption>done</Caption>
      <AgentLiveView agentName="Apollo" state="done" task="Updated billing dashboard" progress={100} log={DONE_LOG} frame={<MockBrowser reduced={false} active={false} />} />
    </div>
  );
}

const PLATFORMS = [
  { id: "web", label: "Web", recommended: true },
  { id: "android", label: "Android", recommended: true },
  { id: "ios", label: "iOS" },
  { id: "desktop", label: "Desktop" },
];
const FLAG = [
  { id: "flag", label: "Behind a flag", description: "Roll out to 5 % first." },
  { id: "ship", label: "No flag, ship it", description: "One change, no cleanup later." },
];
const SETTLED_FINDINGS: Finding[] = [
  { id: "a", severity: "major", title: "Backoff ignores the gateway's Retry-After header", file: "src/payments/retry.ts", line: 52, status: "dismissed" },
  { id: "b", severity: "minor", title: "catch swallows errors that are not Error objects", file: "src/payments/retry.ts", line: 46, status: "resolved", resolution: "Fixed in 3f2c1a9" },
];

function BlueprintDemo() {
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <Caption>wide: groups as wells, the flow on step 3 of 5</Caption>
      <Blueprint onNodeClick={() => {}} />
      <Caption>a group opened: breadcrumb, ports for the edges that leave it</Caption>
      <Blueprint defaultLevel="client" />
      <Caption>narrow column: one level at a time, top to bottom, Back and Next</Caption>
      <div style={{ width: 358 }}><Blueprint defaultLevel="client" /></div>
    </div>
  );
}

function QuestionDemo() {
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <Caption>one answer: the open row shows its gains and costs; Other and Tell me more</Caption>
      <Question />
      <Caption>several answers</Caption>
      <Question multiple title="Which platforms get the fix first?" description="Recommend web and Android: 80 % of checkouts. Pick any." options={PLATFORMS} defaultValue={["web", "android"]} onSubmit={() => {}} />
      <Caption>sending, then answered (collapsed to its answer)</Caption>
      <Question title="Ship the fix behind a feature flag?" options={FLAG} value={["flag"]} status="sending" />
      <Question title="Ship the fix behind a feature flag?" options={FLAG} value={["ship"]} status="answered" thread={[{ author: "You", text: "Ship it." }]} />
      <Caption>narrow column</Caption>
      <div style={{ width: 358 }}><Question /></div>
    </div>
  );
}

function FindingDemo() {
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <Caption>a blocker with its excerpt, reasoning, fix and replies; the other findings below</Caption>
      <ReviewFinding onApplyFix={() => {}} onReply={() => {}} onDismiss={() => {}} onReopen={() => {}} />
      <Caption>dismissed and resolved findings collapse, struck through, with Reopen</Caption>
      <ReviewFinding findings={SETTLED_FINDINGS} />
      <Caption>narrow column</Caption>
      <div style={{ width: 358 }}><ReviewFinding /></div>
    </div>
  );
}

export const aiSections: SectionDef[] = [
  { id: "ai-thinking", group: "AI", title: "Thought trace", render: () => both(() => <ThinkingDemo />) },
  { id: "ai-streaming", group: "AI", title: "Streamed answer and Markdown", render: () => both(() => <StreamingDemo />) },
  { id: "ai-status", group: "AI", title: "Agent status", render: () => both(() => <StatusDemo />) },
  { id: "ai-chat", group: "AI", title: "Chat thread and messages", render: () => both(() => <ChatDemo />) },
  { id: "ai-tools", group: "AI", title: "Tool runs", render: () => both(() => <ToolsDemo />) },
  { id: "ai-plan", group: "AI", title: "Plan checklist", render: () => both(() => <PlanDemo />) },
  { id: "ai-approval", group: "AI", title: "Permission prompt", render: () => both(() => <ApprovalDemo />) },
  { id: "ai-sessions", group: "AI", title: "Session list", render: () => both(() => <SessionsDemo />) },
  { id: "ai-code", group: "AI", title: "Code block", render: () => both(() => <CodeDemo />) },
  { id: "ai-diff", group: "AI", title: "Diff review", render: () => both(() => <DiffDemo />) },
  { id: "ai-context", group: "AI", title: "Context tray, meter and token usage", render: () => both(() => <ContextDemo />) },
  { id: "ai-inline", group: "AI", title: "Inline suggestion and selection toolbar", render: () => both(() => <InlineDemo />) },
  { id: "ai-composer", group: "AI", title: "Prompt composer and model picker", render: () => both(() => <ComposerDemo />) },
  { id: "ai-flow", group: "AI", title: "Workflow graph", render: () => still(() => <FlowDemo />) },
  { id: "ai-insights", group: "AI", title: "Insights, parameters and decisions", render: () => still(() => <InsightsDemo />) },
  { id: "ai-agent-screen", group: "AI", title: "Agent live view", render: () => still(() => <AgentScreenDemo />) },
  { id: "ai-blueprint", group: "AI", title: "Blueprint", render: () => still(() => <BlueprintDemo />) },
  { id: "ai-question", group: "AI", title: "Question", render: () => still(() => <QuestionDemo />) },
  { id: "ai-review-finding", group: "AI", title: "Review finding", render: () => still(() => <FindingDemo />) },
];
