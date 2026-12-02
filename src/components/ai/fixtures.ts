/* Internal demo data for the AI components. Not exported from src/index.ts.
 * Types live in the component files; this file holds only data the AI components use as defaults. */
import type { FileKind } from "../../icons/fileTypes";
import { highlight } from "../../lib/highlight";
import type { CodeLine } from "../../lib/highlight";
import type { ChatMessageData } from "./ChatMessage";
import type { ContextItem } from "./ContextTray";
import type { AgentLiveViewProps } from "./AgentLiveView";
import type { DecisionOption } from "./DecisionCard";
import type { DiffFile, DiffHunk } from "./DiffReview";
import type { Insight } from "./InsightCarousel";
import type { ParameterField } from "./ParameterPanel";
import type { FlowEdge, FlowNode } from "./WorkflowGraph";
import type { ThoughtSource, ThoughtStep } from "./ThoughtTrace";
import type { PlanItem, SessionItem, ToolRunData } from "./types";
import type { BlueprintEdge, BlueprintFlow, BlueprintGroup, BlueprintNode } from "./Blueprint";
import type { QuestionOption } from "./Question";
import type { Finding } from "./ReviewFinding";
import type { ThreadReply } from "./thread";

/** Steps Apollo walks through before editing. */
export const DEMO_THOUGHT_STEPS: ThoughtStep[] = [
  { id: "read", label: "Reading InvoiceService.kt", detail: "214 lines, one hard-coded rate map", status: "done" },
  { id: "find", label: "Finding RateTable usages", detail: "3 call sites in billing/", status: "done" },
  { id: "plan", label: "Planning the edit", detail: "Replace the rate map with RateTable.lookup", status: "active" },
  { id: "tests", label: "Choosing tests to run", status: "pending" },
];

export const DEMO_REASONING =
  "InvoiceService.post() builds the rate map inline on every call. RateTable already caches lookups per currency pair, so the map can go. A missing rate should fail fast with a typed error instead of falling back to 1.0, which is what let the March ledger drift.";

export const DEMO_SOURCES: ThoughtSource[] = [
  { title: "RateTable.kt", url: "https://docs.example.com/billing/rate-table" },
  { title: "Ledger drift postmortem", url: "https://docs.example.com/postmortems/ledger-drift" },
  { title: "Currency rounding rules" },
  { title: "InvoiceServiceTest.kt", url: "https://docs.example.com/billing/invoice-service-test" },
];

export const DEMO_THOUGHT_CODE = `fun post(invoice: Invoice): Receipt {
    val rate = rateTable.lookup(invoice.currency)
        ?: throw MissingRateException(invoice.currency)
    return ledger.record(invoice, rate)
}`;

/** A full answer that exercises every Markdown block. */
export const DEMO_ANSWER = `I moved the rate handling in **InvoiceService.kt** onto \`RateTable\`. \`post()\` now fails fast when a rate is missing instead of falling back to 1.0.

### What changed

- Removed the inline rate map and the \`defaultRate\` fallback
- \`post()\` calls \`rateTable.lookup(currency)\` and throws \`MissingRateException\`
- Added a test for the missing-rate path

\`\`\`kotlin
fun post(invoice: Invoice): Receipt {
    val rate = rateTable.lookup(invoice.currency)
        ?: throw MissingRateException(invoice.currency)
    return ledger.record(invoice, rate)
}
\`\`\`

| File | Change |
|---|---|
| InvoiceService.kt | use RateTable |
| InvoiceServiceTest.kt | missing-rate test |

> A missing rate used to be silent. Check the ledger export before deploying.

Details are in the [rate table notes](https://docs.example.com/billing/rate-table).`;

export const DEMO_ANSWER_SOURCES: { id: string; title: string; url?: string }[] = [
  { id: "1", title: "RateTable.kt", url: "https://docs.example.com/billing/rate-table" },
  { id: "2", title: "InvoiceServiceTest.kt", url: "https://docs.example.com/billing/invoice-service-test" },
];

export const DEMO_FOLLOW_UPS = ["Run InvoiceServiceTest", "Show the diff", "Update the other call sites"];

/** The opening prompts shown by an empty ChatThread. */
export const DEMO_SUGGESTIONS = [
  "Explain how InvoiceService posts a ledger entry",
  "Add a test for the missing-rate path",
  "Refactor RateTable to cache per currency pair",
  "Find call sites that still use defaultRate",
];

export const DEMO_COMMANDS: { name: string; description: string }[] = [
  { name: "explain", description: "Explain the selected code" },
  { name: "fix", description: "Fix the failing test or error" },
  { name: "test", description: "Write tests for this file" },
  { name: "refactor", description: "Restructure without changing behaviour" },
  { name: "doc", description: "Document the public API" },
];

export const DEMO_MENTIONS: { id: string; label: string; kind?: FileKind; detail?: string }[] = [
  { id: "m-invoice", label: "InvoiceService.kt", kind: "kotlin", detail: "billing/" },
  { id: "m-invoice-test", label: "InvoiceServiceTest.kt", kind: "kotlin", detail: "billing/test/" },
  { id: "m-rate", label: "RateTable.kt", kind: "kotlin", detail: "billing/" },
  { id: "m-ledger", label: "LedgerRepository.kt", kind: "kotlin", detail: "ledger/" },
  { id: "m-missing", label: "MissingRateException.kt", kind: "kotlin", detail: "billing/" },
  { id: "m-config", label: "build.config", kind: "config", detail: "billing/" },
  { id: "m-readme", label: "README.md", kind: "md" },
  { id: "m-lookup", label: "RateTable.lookup", kind: "kotlin", detail: "function" },
];

/** The default conversation: a refactor request, then Apollo thinks, reads and edits, and answers. */
export const DEMO_MESSAGES: ChatMessageData[] = [
  { id: "m1", role: "user", content: "Refactor InvoiceService to use RateTable and fail fast when a rate is missing.", attachments: [{ id: "a1", name: "InvoiceService.kt", kind: "kotlin", tokens: 1850 }], createdAt: "10:42" },
  {
    id: "m2", role: "assistant", model: "Apollo Deep", createdAt: "10:42",
    thinking: {
      variant: "steps", simulate: false, elapsedMs: 8000,
      steps: [
        { id: "read", label: "Reading InvoiceService.kt", status: "done" },
        { id: "find", label: "Finding RateTable usages", status: "done" },
        { id: "plan", label: "Planning the edit", status: "done" },
      ],
    },
    toolCalls: [
      { id: "t1", tool: "read_file", title: "Read InvoiceService.kt", status: "success", durationMs: 120 },
      { id: "t2", tool: "edit_file", title: "Edit InvoiceService.kt", status: "success", durationMs: 340 },
    ],
    content: DEMO_ANSWER,
  },
];

const DEMO_EDIT_DIFF = `@@ InvoiceService.kt
-    val rate = rates[invoice.currency] ?: defaultRate
+    val rate = rateTable.lookup(invoice.currency)
+        ?: throw MissingRateException(invoice.currency)`;

/** Three finished tool calls from the InvoiceService to RateTable refactor. */
export const DEMO_TOOL_CALLS: ToolRunData[] = [
  {
    id: "t1", tool: "read_file", title: "Read InvoiceService.kt", status: "success", durationMs: 120,
    args: { path: "billing/InvoiceService.kt", lines: "1-214" },
    result: "class InvoiceService(\n    private val ledger: Ledger,\n    private val rateTable: RateTable,\n) {\n    fun post(invoice: Invoice): Receipt {", resultKind: "code",
  },
  {
    id: "t2", tool: "edit_file", title: "Edit InvoiceService.kt", status: "success", durationMs: 340,
    args: { path: "billing/InvoiceService.kt", replacements: 1 }, result: DEMO_EDIT_DIFF, resultKind: "diff",
  },
  {
    id: "t3", tool: "bash", title: "./build test --only InvoiceServiceTest", status: "success", durationMs: 4200,
    args: { command: "./build test --only InvoiceServiceTest", cwd: "billing/" },
    result: "InvoiceServiceTest\n  posts a ledger entry ........ ok\n  missing rate throws ......... ok\n2 passed, 0 failed",
  },
];

/** A five step plan: two done, one active, two pending. */
export const DEMO_PLAN: PlanItem[] = [
  { id: "p1", label: "Read InvoiceService and its call sites", status: "done" },
  { id: "p2", label: "Replace the inline rate map with RateTable.lookup", status: "done", detail: "billing/InvoiceService.kt" },
  { id: "p3", label: "Throw MissingRateException when a rate is absent", status: "active", detail: "Editing post()" },
  { id: "p4", label: "Add a test for the missing-rate path", status: "pending" },
  { id: "p5", label: "Run InvoiceServiceTest", status: "pending" },
];

/** Six sessions: one acting, one waiting, one failed, three done. */
export const DEMO_SESSIONS: SessionItem[] = [
  { id: "s1", title: "Move InvoiceService onto RateTable", status: "acting", updated: "now", branch: "rate-table-refactor", changes: { added: 42, removed: 31 } },
  { id: "s2", title: "Approve the ledger export change", status: "waiting", updated: "2m", branch: "ledger-export", changes: { added: 8, removed: 2 }, unread: true },
  { id: "s3", title: "Fix flaky currency rounding test", status: "error", updated: "14m", branch: "fix-rounding-test", changes: { added: 3, removed: 3 } },
  { id: "s4", title: "Document the RateTable cache", status: "done", updated: "1h", branch: "docs-rate-table", changes: { added: 64, removed: 0 } },
  { id: "s5", title: "Rename MissingRateException", status: "done", updated: "3h", changes: { added: 12, removed: 12 } },
  { id: "s6", title: "Trim the billing module imports", status: "done", updated: "Yesterday", branch: "billing-imports", changes: { added: 0, removed: 27 } },
];

/** The 14-line snippet a bare CodeBlock shows. */
export const DEMO_CODE = `package com.example.billing

class RateTable(private val source: RateSource) {
    private val cache = HashMap<Currency, Rate>()

    fun lookup(currency: Currency): Rate? {
        cache[currency]?.let { return it }
        val rate = source.fetch(currency) ?: return null
        cache[currency] = rate
        return rate
    }

    fun clear() = cache.clear()
}`;

const kotlinLine = (text: string): CodeLine => highlight(text, "kotlin")[0] ?? { tokens: [] };
const add = (text: string): CodeLine => ({ ...kotlinLine(text), diff: "add" });
const del = (text: string): CodeLine => ({ ...kotlinLine(text), diff: "remove" });
const hunk = (id: string, header: string, lines: CodeLine[]): DiffHunk => ({ id, header, lines });
const file = (path: string, kind: FileKind, hunks: DiffHunk[]): DiffFile => ({
  path, kind, hunks,
  added: hunks.reduce((n, h) => n + h.lines.filter((l) => l.diff === "add").length, 0),
  removed: hunks.reduce((n, h) => n + h.lines.filter((l) => l.diff === "remove").length, 0),
});

/** The InvoiceService to RateTable refactor: 2 files, 3 hunks, +18 and -7. */
export const DEMO_DIFF: DiffFile[] = [
  file("billing/InvoiceService.kt", "kotlin", [
    hunk("h1", "@@ -10,6 +10,5 @@ class InvoiceService", [
      kotlinLine("class InvoiceService("),
      kotlinLine("    private val ledger: Ledger,"),
      del("    private val rates: Map<Currency, Rate>,"),
      del("    private val defaultRate: Rate = Rate.ONE,"),
      add("    private val rateTable: RateTable,"),
      kotlinLine(") {"),
      kotlinLine("    private val log = Logger.get<InvoiceService>()"),
    ]),
    hunk("h2", "@@ -41,6 +40,8 @@ fun post", [
      kotlinLine("    fun post(invoice: Invoice): Receipt {"),
      del("        val rate = rates[invoice.currency] ?: defaultRate"),
      add("        val rate = rateTable.lookup(invoice.currency)"),
      add("            ?: throw MissingRateException(invoice.currency)"),
      kotlinLine("        val amount = invoice.total.convert(rate)"),
      del("        ledger.record(invoice, amount)"),
      del("        return Receipt(invoice.id, amount)"),
      add("        val entry = ledger.record(invoice, amount)"),
      add("        log.info(\"posted \" + invoice.id + \" at \" + rate.value)"),
      add("        return Receipt(invoice.id, entry.amount)"),
      kotlinLine("    }"),
    ]),
  ]),
  file("billing/RateTable.kt", "kotlin", [
    hunk("h3", "@@ -4,6 +4,16 @@ class RateTable", [
      kotlinLine("    private val cache = HashMap<Currency, Rate>()"),
      kotlinLine(""),
      kotlinLine("    fun lookup(currency: Currency): Rate? {"),
      del("        return cache[currency]"),
      del("    }"),
      add("        cache[currency]?.let { return it }"),
      add("        val rate = source.fetch(currency) ?: return null"),
      add("        cache[currency] = rate"),
      add("        return rate"),
      add("    }"),
      add(""),
      add("    /** Rate for the pair, or throws when none is published. */"),
      add("    fun require(currency: Currency): Rate ="),
      add("        lookup(currency) ?: throw MissingRateException(currency)"),
      add(""),
      add("    /** Drops every cached rate, used when the feed reconnects. */"),
      add("    fun clear() = cache.clear()"),
      kotlinLine("}"),
    ]),
  ]),
];

/** Five items an agent has in view: one pinned. */
export const DEMO_CONTEXT: ContextItem[] = [
  { id: "c1", kind: "file", label: "RateTable.kt", detail: "billing/", tokens: 1200, fileKind: "kotlin", pinned: true },
  { id: "c2", kind: "selection", label: "InvoiceService.kt:41-52", detail: "12 lines", tokens: 340, fileKind: "kotlin" },
  { id: "c3", kind: "symbol", label: "RateTable.lookup", detail: "function", tokens: 90 },
  { id: "c4", kind: "url", label: "Rate table notes", detail: "docs.example.com", tokens: 2100 },
  { id: "c5", kind: "terminal", label: "Last test run", detail: "InvoiceServiceTest, 1 failed", tokens: 620 },
];

/** Three lines of code before the cursor and the four-line suggestion that follows. */
export const DEMO_INLINE_BEFORE: CodeLine[] = [
  kotlinLine("    fun post(invoice: Invoice): Receipt {"),
  kotlinLine("        val rate = rateTable.lookup(invoice.currency)"),
  kotlinLine("            ?: throw MissingRateException(invoice.currency)"),
];
export const DEMO_INLINE_SUGGESTION: CodeLine[] = [
  kotlinLine("        val amount = invoice.total.convert(rate)"),
  kotlinLine("        ledger.record(invoice, amount)"),
  kotlinLine("        return Receipt(invoice.id, amount)"),
  kotlinLine("    }"),
];

/** Daily token totals (thousands) for the last 14 days. */
export const DEMO_TOKEN_HISTORY = [820, 940, 760, 1100, 1240, 980, 410, 360, 1180, 1320, 1450, 1210, 1560, 1420];

/** A pull request review flow: the review agent is working, the rest waits. */
export const DEMO_FLOW: { nodes: FlowNode[]; edges: FlowEdge[] } = {
  nodes: [
    { id: "pr", label: "PR opened", kind: "trigger", status: "done", detail: "billing/rate-table" },
    { id: "review", label: "Review agent", kind: "agent", status: "running", detail: "Reading 6 files" },
    { id: "tests", label: "Tests pass?", kind: "condition", status: "idle", detail: "Billing tests" },
    { id: "merge", label: "Merge", kind: "output", status: "idle", detail: "Squash into main" },
    { id: "changes", label: "Request changes", kind: "output", status: "idle", detail: "Comment on PR" },
  ],
  edges: [
    { from: "pr", to: "review" },
    { from: "review", to: "tests" },
    { from: "tests", to: "merge", label: "yes" },
    { from: "tests", to: "changes", label: "no" },
  ],
};

/** A flow that shows every node kind and status, with a tool step and a failure. */
export const DEMO_FLOW_KINDS: { nodes: FlowNode[]; edges: FlowEdge[] } = {
  nodes: [
    { id: "t", label: "Nightly schedule", kind: "trigger", status: "done", detail: "02:00 UTC" },
    { id: "a", label: "Triage agent", kind: "agent", status: "done", detail: "Grouped 14 failures" },
    { id: "x", label: "Run test suite", kind: "tool", status: "running", detail: "./build test" },
    { id: "c", label: "Any failures?", kind: "condition", status: "idle" },
    { id: "e", label: "Open issue", kind: "output", status: "error", detail: "Tracker unreachable" },
    { id: "o", label: "Post summary", kind: "output", status: "idle" },
  ],
  edges: [
    { from: "t", to: "a" }, { from: "a", to: "x" }, { from: "x", to: "c" },
    { from: "c", to: "e", label: "yes" }, { from: "c", to: "o", label: "no" },
  ],
};

export const DEMO_INSIGHTS: Insight[] = [
  { id: "flaky", title: "Test flakiness", value: "2.1%", delta: -18.4, tone: "success", series: [4.2, 4.0, 3.8, 3.9, 3.4, 3.1, 2.9, 2.6, 2.4, 2.2, 2.1], body: "Down since the fake clock landed in billing." },
  { id: "build", title: "Build time", value: "6m 12s", delta: 4.3, tone: "warning", series: [5.4, 5.5, 5.5, 5.7, 5.6, 5.9, 6.0, 5.9, 6.1, 6.2], body: "Cache misses on the shared module." },
  { id: "success", title: "Agent success rate", value: "87%", delta: 5.2, tone: "success", series: [78, 80, 79, 82, 83, 85, 84, 86, 87], body: "Tasks merged without human edits." },
  { id: "review", title: "Review turnaround", value: "3h 40m", delta: -9.1, tone: "success", series: [6.1, 5.8, 5.2, 4.9, 4.6, 4.1, 3.9, 3.7], body: "Median time to first review." },
  { id: "tokens", title: "Token spend", value: "1.42M", delta: 12.6, tone: "warning", series: [820, 940, 760, 1100, 1240, 980, 1180, 1320, 1420], body: "Mostly long-context refactors." },
  { id: "incidents", title: "Open incidents", value: "2", delta: 0, tone: "neutral", series: [3, 3, 2, 4, 3, 2, 2, 2], body: "Both are in the billing export." },
];

/** Sampling controls for the parameter panel. */
export const DEMO_PARAMS: { fields: ParameterField[]; options: { id: string; label: string; checked: boolean }[] } = {
  fields: [
    { id: "temperature", label: "Temperature", min: 0, max: 2, step: 0.05, value: 0.7, format: (v) => v.toFixed(2), hint: "Higher values vary the wording more." },
    { id: "top-p", label: "Top-p", min: 0, max: 1, step: 0.01, value: 0.95, format: (v) => v.toFixed(2) },
    { id: "max-tokens", label: "Max tokens", min: 256, max: 32768, step: 256, value: 4096, format: (v) => v.toLocaleString("en-US"), hint: "Upper bound for one reply." },
  ],
  options: [
    { id: "thinking", label: "Extended thinking", checked: true },
    { id: "stream", label: "Stream responses", checked: true },
  ],
};

export const DEMO_DECISIONS: DecisionOption[] = [
  {
    id: "fake-clock", title: "Inject a fake clock", recommended: true, effort: "medium",
    description: "The test waits on the real clock for the retry window. A fake clock removes the race.",
    pros: ["Fixes the cause, not the symptom", "Test runs in milliseconds"], cons: ["Touches InvoiceService's constructor"],
  },
  {
    id: "retry", title: "Retry up to 3 times", effort: "low",
    description: "Wrap the test in a retry rule so one slow run no longer fails the build.",
    pros: ["One-line change"], cons: ["Hides the race", "Triples worst-case runtime"],
  },
  {
    id: "integration", title: "Rewrite as an integration test", effort: "high",
    description: "Run the scenario against a real database and message queue.",
    pros: ["Covers the whole posting path"], cons: ["Needs a test container", "Slower CI"],
  },
];

export const DEMO_LIVE_LOG: NonNullable<AgentLiveViewProps["log"]> = [
  { time: "10:42:07", text: "Opened Billing, then Plans" },
  { time: "10:42:11", text: "Read the current plan table" },
  { time: "10:42:19", text: "Selected the Pro plan row" },
  { time: "10:42:26", text: "Changed the seat limit to 25" },
  { time: "10:42:31", text: "Saving the draft" },
];

/* One story across the agent components: the agent explains how an A2UI reply reaches the screen (Blueprint), asks how
 * the payment client should retry (Question), and reviews the retry change (ReviewFinding). */
export const DEMO_BLUEPRINT: { title: string; nodes: BlueprintNode[]; groups: BlueprintGroup[]; edges: BlueprintEdge[]; flows: BlueprintFlow[] } = {
  title: "How a reply reaches the screen",
  groups: [
    { id: "host", label: "Agent host" },
    { id: "client", label: "Client app" },
    { id: "renderer", label: "Renderer", parent: "client" },
  ],
  nodes: [
    { id: "model", label: "Model", detail: "tool use", kind: "agent", group: "host" },
    { id: "sdk", label: "A2UI SDK", detail: "catalog", kind: "service", group: "host" },
    { id: "tools", label: "Tool server", detail: "MCP", kind: "external" },
    { id: "stream", label: "SSE stream", detail: "JSONL", kind: "stream" },
    { id: "processor", label: "Processor", detail: "messages", kind: "function", group: "renderer" },
    { id: "registry", label: "Registry", detail: "by type", kind: "service", group: "renderer" },
    { id: "data", label: "Data model", detail: "bindings", kind: "store", group: "client" },
    { id: "views", label: "HorizonUI", detail: "58 views", kind: "library", group: "client" },
  ],
  edges: [
    { from: "model", to: "sdk", label: "emit()" },
    { from: "sdk", to: "stream", label: "JSONL" },
    { from: "model", to: "tools", label: "call", kind: "async" },
    { from: "stream", to: "processor", label: "createSurface" },
    { from: "processor", to: "registry", label: "type" },
    { from: "registry", to: "views", label: "Question", kind: "dependency" },
    { from: "processor", to: "data", label: "update" },
    { from: "data", to: "stream", label: "userAction", kind: "async" },
  ],
  flows: [
    {
      id: "render", label: "Render a reply",
      steps: [
        { from: "model", to: "sdk", text: "The model answers with a tool call; the SDK turns it into A2UI messages." },
        { from: "sdk", to: "stream", text: "The SDK writes the messages to the stream, one JSON line each." },
        { from: "stream", to: "processor", text: "The processor takes the stream's message and opens a surface." },
        { from: "processor", to: "registry", text: "The registry finds each component's view by its type." },
        { from: "registry", to: "views", text: "HorizonUI draws the Question with its own view." },
      ],
    },
    {
      id: "answer", label: "Send an answer",
      steps: [
        { from: "processor", to: "data", text: "The user's pick is written to the bound path in the data model." },
        { from: "data", to: "stream", text: "The action goes back up the stream with the answer in its context." },
      ],
    },
  ],
};

export const DEMO_QUESTION: { title: string; description: string; options: QuestionOption[]; value: string[]; thread: ThreadReply[] } = {
  title: "Which retry policy should the payment client use?",
  description: "Recommend exponential backoff: the gateway rate-limits bursts of retries.",
  options: [
    {
      id: "backoff", label: "Exponential backoff, 3 tries", recommended: true, effort: "low", detail: "12 lines in `retry.ts`",
      description: "Waits 0.5 s, 1 s, then 2 s; a failed checkout shows its error after at most 3.5 s.",
      pros: ["Stays under the gateway's 10-per-second limit", "Recovers from the usual 1–2 s blips"],
      cons: ["Slowest failure: 3.5 s of spinner", "Needs jitter to avoid synced retries"],
    },
    { id: "fixed", label: "Fixed 1 s, 5 tries", effort: "low", description: "Simple and predictable; up to 5 s before the error shows, and bursts hit the rate limit." },
    { id: "none", label: "Fail fast, no retry", effort: "low", description: "The error shows at once; on flaky networks about 2 % of checkouts fail." },
  ],
  value: ["backoff"],
  thread: [
    { id: "q1", author: "You", meta: "rev 1", text: "Does backoff keep the checkout spinner up longer?" },
    { id: "q2", author: "Agent", meta: "rev 2", agent: true, text: "Only when a try fails: the spinner reads “Retrying…” after the first timeout, and the error shows by 3.5 s." },
  ],
};

const RETRY_CODE = `export async function charge(req: ChargeRequest) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await gateway.post("/charges", req.body, {
        timeout: 4_000,
      });
    } catch (err) {
      if (!isTimeout(err) || attempt === 3) throw err;
    }`;

export const DEMO_FINDINGS: Finding[] = [
  {
    id: "double-charge", severity: "blocker", title: "A retry can charge the card twice", file: "src/payments/retry.ts", line: 43, endLine: 45,
    reviewer: "Reviewer", category: "correctness", code: RETRY_CODE, codeStart: 40,
    reasoning: "The loop retries `gateway.post` after a timeout without an idempotency key. If the gateway took the first charge but its reply timed out, attempt 2 charges the card again. Make one key per charge, outside the loop, and send it on every attempt.",
    fix: [
      " export async function charge(req: ChargeRequest) {",
      "+  const key = req.idempotencyKey ?? randomUUID();",
      "   for (let attempt = 1; attempt <= 3; attempt++) {",
      "     try {",
      "       return await gateway.post(\"/charges\", req.body, {",
      "-        timeout: 4_000,",
      "+        timeout: 4_000, headers: { \"Idempotency-Key\": key },",
      "       });",
    ],
    replies: [
      { id: "r1", author: "Dana", meta: "author", text: "Do refunds need the key too?" },
      { id: "r2", author: "Reviewer", agent: true, text: "Yes: refunds call the same `post`, so this fix covers them." },
    ],
  },
  {
    id: "retry-after", severity: "major", title: "Backoff ignores the gateway's Retry-After header", file: "src/payments/retry.ts", line: 52,
    reviewer: "Reviewer", category: "correctness", codeStart: 50,
    code: "function delay(attempt: number) {\n  return 500 * 2 ** (attempt - 1);\n}",
    reasoning: "A 429 from the gateway says how long to wait in `Retry-After`. The fixed schedule retries sooner and gets throttled again.",
  },
  {
    id: "max-attempts", severity: "minor", title: "Max attempts 3 is written twice, on lines 41 and 47", file: "src/payments/retry.ts", line: 41,
    reviewer: "Reviewer", category: "maintainability", code: RETRY_CODE, codeStart: 40,
    reasoning: "Name it once, `MAX_ATTEMPTS`, so the loop and the last-attempt check cannot drift apart.",
  },
  {
    id: "timeout", severity: "nit", title: "Timeout literal duplicates GATEWAY_TIMEOUT_MS", file: "src/payments/retry.ts", line: 44,
    reviewer: "Reviewer", category: "style", code: RETRY_CODE, codeStart: 40,
    reasoning: "`4_000` is `GATEWAY_TIMEOUT_MS` from `config.ts`; use the constant.",
  },
  {
    id: "catch", severity: "minor", title: "catch swallows errors that are not Error objects", file: "src/payments/retry.ts", line: 46,
    reviewer: "Reviewer", category: "correctness", status: "resolved", resolution: "Fixed in 3f2c1a9",
  },
];
