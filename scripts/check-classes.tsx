/* Renders every component export and every playground section (always)
 * to static HTML and asserts each class token has a rule in dist/horizon-ui.css.
 * A class that compiles to nothing looks exactly like one that works. */
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import * as HZ from "../src/index";
import { classExists } from "./class-matcher";
import { DEMO_FLOW_KINDS } from "../src/components/ai/fixtures";
import { DEFAULT_COLUMNS, DEFAULT_RUNS } from "../src/components/data/DataGrid";

/** Demo rows only appear with zero props (decision 1), so grid fixtures that pass state or sort props pass the data too. */
const GRID = { columns: DEFAULT_COLUMNS, rows: DEFAULT_RUNS };

// Static markup drops Radix portals; Portal renders inline under this flag so overlay classes are checked (ruling R31).
(globalThis as { __HZ_INLINE_PORTAL__?: boolean }).__HZ_INLINE_PORTAL__ = true;
const css = readFileSync("dist/horizon-ui.css", "utf8");
const known = new Set<string>();
const exists = (c: string) => {
  if (known.has(c)) return true;
  const ok = classExists(css, c);
  if (ok) known.add(c);
  return ok;
};

// Classes that are markers for JS/tests, not styling. Keep this list tiny.
const MARKERS = new Set(["hz-root"]);
// Lucide stamps its own marker classes (lucide, lucide-<name>) on every glyph; they carry no styling.
const isLucideMarker = (c: string) => /^lucide(-[a-z0-9-]+)?$/.test(c);
const isComponent = (k: string, v: unknown) =>
  /^[A-Z]/.test(k) && (typeof v === "function" || (typeof v === "object" && v !== null && "$$typeof" in (v as object)));

// Stock Tailwind families that have an hz equivalent (ruling R45). Variant prefixes and a leading `-`/`!` are stripped first.
const DENIED: Array<[RegExp, string]> = [
  [/^(font-mono|font-sans|tabular-nums)$/, "use font-hz-mono / font-hz-sans / hz-tabular"],
  [/^text-(xs|sm|base|lg)$/, "use text-hz-xs/sm/base/lg"],
  [/^rounded(-[a-z]+)?-(sm|md|lg|xl)$/, "use rounded-hz-chip/control/field/key/card/tray"],
  [/^shadow-(sm|md|lg)$/, "use shadow-hz-1..4"],
  [/^rounded(-[a-z]+)?-\[\d/, "use a rounded-hz-* radius token"],
];
const denied = (c: string) => {
  const base = c.split(":").pop()!.replace(/^[-!]+/, "");
  return DENIED.find(([rx]) => rx.test(base))?.[1];
};

// Zero-prop renders miss branch-only classes; list [ComponentName, props] pairs to render as well.
/** One line carrying every syntax kind, so each syntax-colour class is rendered at least once. */
const ALL_KINDS_LINES = [
  { tokens: (["plain", "keyword", "string", "number", "comment", "doc", "function", "type", "constant", "field", "annotation", "operator", "tag"] as const).map((kind) => ({ text: `${kind} `, kind })), marker: "added" },
  { tokens: [{ text: "    indented" }], marker: "modified", diff: "add" },
  { tokens: [{ text: "gone" }], marker: "deleted", diff: "remove", ghost: "ghost()" },
];

export const CHECK_FIXTURES: Array<[string, Record<string, unknown>]> = [
  // Task 29 polish (R98-R101): AI-tone icon wrappers, dashed divider, chat footer
  ...(["soft", "outline"] as const).map((variant) => ["Badge", { tone: "ai", variant, icon: <HZ.Icons.Sparkles /> }] as [string, Record<string, unknown>]),
  ["StatusBarItem", { tone: "ai", icon: <HZ.Icons.Sparkles /> }],
  ["DeltaPill", { tone: "ai", delta: 3 }],
  ["Divider", { variant: "dashed" }],
  ["ChatThread", { footer: <span>Footer</span> }],
  // AI streaming and status (Task 24)
  ["Markdown", { streaming: true, onCopyCode: () => {}, trailing: null, source: "```kotlin\nval x = 1\n```" }],
  ["Markdown", { streaming: true, source: "| A | B | C |\n|:--|:-:|--:|\n| 1 | 2 | 3 |" }],
  ["Markdown", { streaming: true, source: "# One\n\n## Two\n\n#### Four\n\n- a\n- b" }],
  ["Markdown", { streaming: true, source: "1. a\n2. b" }],
  ["Markdown", { streaming: true, source: "> quoted" }],
  ["Markdown", { source: "Text with [bad](javascript:x) and [rel](./a.md) and *em*." }],
  ["ThoughtTrace", { simulate: false }],
  ["ThoughtTrace", { simulate: false, collapsed: true }],
  ["ThoughtTrace", { simulate: false, steps: [{ id: "a", label: "Read", status: "done" }, { id: "b", label: "Plan", status: "done" }], elapsedMs: 8000 }],
  ["ThoughtTrace", { simulate: false, variant: "reasoning" }],
  ["ThoughtTrace", { simulate: false, variant: "reasoning", collapsed: true, elapsedMs: 8000 }],
  ["ThoughtTrace", { simulate: false, variant: "search" }],
  ["ThoughtTrace", { simulate: false, variant: "search", elapsedMs: 4000, sources: [{ title: "Notes", url: "javascript:x" }] }],
  ["ThoughtTrace", { simulate: false, variant: "coding" }],
  ["ThoughtTrace", { simulate: false, variant: "coding", elapsedMs: 3000 }],
  ["StreamedAnswer", { simulate: false, streaming: true, content: "Partial **answ" }],
  ["StreamedAnswer", { simulate: false, streaming: true, content: "" }],
  ["StreamedAnswer", { simulate: false, markdown: false, streaming: true, content: "Plain partial" }],
  ["StreamedAnswer", { simulate: false }],
  ["StreamedAnswer", { simulate: false, markdown: false, content: "Plain", sources: [{ id: "1", title: "Local note" }] }],
  ...(["idle", "thinking", "acting", "waiting", "error", "done"] as const).flatMap((state) => [
    ["AgentStatus", { state, elapsedMs: 65000 }] as [string, Record<string, unknown>],
    ["AgentStatus", { state, compact: true, elapsedMs: 65000 }] as [string, Record<string, unknown>],
  ]),
  // Chat (Task 25)
  ["ChatMessage", { message: { id: "u1", role: "user", content: "Add a test", createdAt: "10:42", attachments: [{ id: "a", name: "RateTable.kt", tokens: 1200 }, { id: "b", name: "notes.txt" }] } }],
  ["ChatMessage", { message: { id: "u2", role: "user", content: "Short" } }],
  ["ChatMessage", { message: { id: "s1", role: "system", content: "Session resumed" } }],
  ["ChatMessage", { message: { id: "t1", role: "tool", content: "exit 0", toolCalls: [{ id: "x", tool: "bash", status: "success" }] } }],
  ["ChatMessage", { onRetry: () => {}, message: { id: "a1", role: "assistant", content: "Done.", model: "Apollo Fast", createdAt: "10:43", toolCalls: [
    { id: "1", tool: "read_file", title: "Read RateTable.kt", status: "success" },
    { id: "2", tool: "edit_file", status: "running" },
    { id: "3", tool: "bash", status: "error" },
    { id: "4", tool: "search", status: "denied" },
    { id: "5", tool: "web", status: "pending" },
    { id: "6", tool: "custom", status: "pending" },
  ] } }],
  ["ChatMessage", { message: { id: "a2", role: "assistant", content: "Partial **text", streaming: true, thinking: { simulate: false } } }],
  ["ChatMessage", { onRetry: () => {}, message: { id: "a3", role: "assistant", error: "Rate limited" } }],
  ["ChatMessage", { message: { id: "a4", role: "assistant", error: "Rate limited" } }],
  ["ChatThread", { messages: [] }],
  ["ChatThread", { typing: true }],
  ["ChatThread", { messages: [], emptyState: null }],
  // Tools, plans, approvals (Task 26)
  ...(["pending", "running", "success", "error", "denied"] as const).flatMap((status) => ["read_file", "edit_file", "bash", "search", "web", "custom"].map((tool) =>
    ["ToolRun", { call: { id: "t", tool, status, durationMs: 340 } }] as [string, Record<string, unknown>])),
  ...(["text", "code", "diff", "json"] as const).map((resultKind) =>
    ["ToolRun", { defaultOpen: true, call: { id: "t", tool: "bash", status: "success", durationMs: 4200, args: { command: "./build test", retries: 2 }, result: "-old\n+new\n@@ x\n{\"a\": 1}", resultKind } }] as [string, Record<string, unknown>]),
  ["ToolRun", { defaultOpen: true, call: { id: "t", tool: "bash", status: "error", error: "1 test failed", args: { command: "./build test" } } }],
  ["ToolRun", { defaultOpen: true, call: { id: "t", tool: "search", status: "denied" } }],
  ["ToolRunGroup", { defaultOpen: true }],
  ["ToolRunGroup", { calls: [{ id: "a", tool: "bash", status: "running" }, { id: "b", tool: "search", status: "error" }, { id: "c", tool: "web", status: "pending" }] }],
  ["ToolRunGroup", { calls: [{ id: "a", tool: "bash", status: "success" }], defaultOpen: false }],
  ["PlanChecklist", { onToggle: () => {}, items: [
    { id: "1", label: "Done", status: "done" }, { id: "2", label: "Skipped", status: "skipped", detail: "Not needed" }, { id: "3", label: "Active", status: "active", children: [{ id: "3a", label: "Child", status: "done" }, { id: "3b", label: "Child two", status: "pending" }] },
    { id: "4", label: "Failed", status: "failed" }, { id: "5", label: "Pending", status: "pending" },
  ] }],
  ["PlanChecklist", { variant: "capsules", onToggle: () => {}, items: [
    { id: "1", label: "Done", status: "done" }, { id: "2", label: "Skipped", status: "skipped" }, { id: "3", label: "Active", status: "active" }, { id: "4", label: "Failed", status: "failed" }, { id: "5", label: "Pending", status: "pending" },
  ] }],
  ["PlanChecklist", { variant: "capsules" }],
  ["PlanChecklist", { items: [] }],
  ["PermissionPrompt", { defaultNoteOpen: true }],
  ["PermissionPrompt", { action: { tool: "bash", summary: "Delete build output", risk: "low", files: ["build/"] } }],
  ["PermissionPrompt", { action: { tool: "bash", summary: "Reset the working tree", command: "git reset --hard", risk: "high" } }],
  ["PermissionPrompt", { action: { tool: "edit_file", summary: "Edit one file" } }],
  ["PermissionPrompt", { decided: "allow-once" }],
  ["PermissionPrompt", { decided: "allow-always" }],
  ["PermissionPrompt", { decided: "deny", decidedNote: "Run only unit tests" }],
  ["SessionList", { defaultValue: "s2" }],
  ["SessionList", { sessions: [
    { id: "a", title: "Idle session", status: "idle", updated: "now" }, { id: "b", title: "Thinking session", status: "thinking", updated: "now", unread: true },
    { id: "c", title: "Branch only", status: "done", updated: "1h", branch: "main" }, { id: "d", title: "Changes only", status: "done", updated: "1h", changes: { added: 1, removed: 0 } },
  ] }],
  ["PromptComposer", { busy: true }],
  ["PromptComposer", { state: "focused" }],
  ["PromptComposer", { disabled: true }],
  ["PromptComposer", { attachments: [{ id: "1", name: "RateTable.kt", tokens: 1200 }, { id: "2", name: "diagram.png", size: "48 KB" }, { id: "3", name: "build.config", kind: "config" }] }],
  ["PromptComposer", { variant: "pill" }],
  ["PromptComposer", { variant: "pill", busy: true, attachments: [{ id: "1", name: "RateTable.kt", tokens: 800 }] }],
  ["PromptComposer", { defaultValue: "/te" }],
  ["PromptComposer", { defaultValue: "see @Inv" }],
  ["PromptComposer", { defaultValue: "/zzz", contextMeter: "42%" }],
  ["ModelPicker", { defaultOpen: true }],
  ["ModelPicker", { compact: true }],
  ["ModelPicker", { disabled: true }],
  ["ModelPicker", { defaultOpen: true, models: [{ id: "solo", name: "Solo" }] }],
  // AI code, diff and context (Task 27)
  ["CodeBlock", { onCopy: () => {}, onApply: () => {}, onInsert: () => {}, showLineNumbers: true, maxHeight: 120 }],
  ["CodeBlock", { onApply: () => {}, applied: true, wrap: true }],
  ["CodeBlock", { variant: "diff", language: "diff", code: "@@ x\n-old\n+new\n same", showLineNumbers: true }],
  ["CodeBlock", { variant: "diff", lines: ALL_KINDS_LINES }],
  ["CodeBlock", { code: "plain text without a file", language: "plain" }],
  ["DiffReview", { defaultView: "split" }],
  ["DiffReview", { files: [{ path: "billing/RateTable.kt", added: 2, removed: 1, hunks: [
    { id: "a", header: "@@ -1,2 +1,3 @@", status: "accepted", lines: [{ tokens: [{ text: "val a = 1" }], diff: "add" }] },
    { id: "b", header: "@@ -9,2 +10,2 @@", status: "rejected", lines: [{ tokens: [{ text: "val b = 2" }], diff: "remove" }, { tokens: [{ text: "val b = 3" }], diff: "add" }] },
    { id: "c", header: "@@ -20,1 +22,1 @@", lines: [{ tokens: [{ text: "val c = 4" }] }, { tokens: [] , diff: "add" }] },
  ] }] }],
  ["DiffReview", { defaultView: "split", files: [{ path: "notes.md", added: 1, removed: 1, hunks: [
    { id: "a", header: "@@ -1,1 +1,1 @@", lines: [{ tokens: [{ text: "old" }], diff: "remove" }, { tokens: [{ text: "new" }], diff: "add" }, { tokens: [{ text: "more" }], diff: "add" }] },
    { id: "b", header: "no numbers", status: "accepted", lines: [] },
  ] }] }],
  ["ContextTray", { layout: "grid", onRemove: () => {}, onPinChange: () => {}, items: [
    { id: "1", kind: "file", label: "RateTable.kt", detail: "billing/", tokens: 1200, pinned: true },
    { id: "2", kind: "selection", label: "InvoiceService.kt:41-52", tokens: 340 },
    { id: "3", kind: "symbol", label: "RateTable.lookup" }, { id: "4", kind: "url", label: "Rate table notes", detail: "docs.example.com", tokens: 2100 },
    { id: "5", kind: "doc", label: "Postmortem", tokens: 900000 }, { id: "6", kind: "terminal", label: "Last test run", tokens: 620 }, { id: "7", kind: "image", label: "diagram.png", tokens: 480 },
  ] }],
  ["ContextTray", { items: [] }],
  ["ContextMeter", { used: 170_000 }],
  ["ContextMeter", { used: 192_000 }],
  ["ContextMeter", { breakdown: [
    { label: "System", tokens: 6000, tone: "cat-1" }, { label: "Files", tokens: 52000, tone: "cat-2" }, { label: "Chat", tokens: 22000, tone: "cat-3" },
    { label: "Tools", tokens: 4200, tone: "cat-4" }, { label: "Memory", tokens: 3000, tone: "cat-5" }, { label: "Images", tokens: 2000, tone: "cat-6" },
  ] }],
  ["ContextMeter", { compact: true }],
  ["ContextMeter", { compact: true, defaultOpen: true }],
  ["ContextMeter", { compact: true, used: 170_000 }],
  ["ContextMeter", { compact: true, used: 192_000, defaultOpen: true }],
  ["InlineSuggestion", { total: 1 }],
  ["SelectionToolbar", { anchor: "below" }],
  ["SelectionToolbar", { open: false }],
  ["SelectionToolbar", { actions: [{ id: "doc", label: "Document", shortcut: "⌘D", ai: true }, { id: "copy", label: "Copy", shortcut: "⌘C" }, { id: "link", label: "Link", icon: null }] }],
  ["TokenUsage", { cost: 42, budget: 50 }],
  ["TokenUsage", { budget: 0, history: [], currency: "EUR" }],
  // Shell frame (Task 23)
  ["AppFrame", { right: null, bottom: null }],
  ["AppFrame", { right: "Right panel", bottom: "Bottom panel", left: null }],
  ["SettingsLayout", { modified: true, search: "git" }],
  ["SettingsLayout", { search: "ed", selected: "editor-font" }],
  ["SettingsLayout", { search: "zzz" }],
  ["SplitPane", { bare: true, animated: true }],
  ["SplitPane", { bare: true, orientation: "vertical", fixed: "second", collapsed: true }],
  // Navigation (Task 20)
  ...(["pill", "underline"] as const).flatMap((variant) => (["sm", "md"] as const).map((size) => ["Tabs", { variant, size }] as [string, Record<string, unknown>])),
  ["Tabs", { items: [{ value: "a", label: "Alpha", icon: null, count: 3, closable: true }, { value: "b", label: "Beta", disabled: true }], defaultValue: "a" }],
  ["Accordion", { variant: "card", type: "single", defaultValue: ["agents"] }],
  ["Accordion", { variant: "plain", defaultValue: [] }],
  ["Collapsible", { defaultOpen: true, meta: "3 items" }],
  ["Collapsible", { variant: "caps", defaultOpen: true }],
  ["Collapsible", { variant: "link", defaultOpen: true }],
  ["Breadcrumbs", { defaultOverflowOpen: true }],
  ["Breadcrumbs", { maxItems: 10 }],
  ["Breadcrumbs", { size: "sm", items: [{ label: "a", href: "#" }, { label: "b", onClick: () => {} }, { label: "c" }, { label: "end" }] }],
  ["Breadcrumbs", { items: [{ label: "root", onClick: () => {} }, { label: "plain" }, { label: "end" }] }],
  ["Pagination", { page: 1, pageCount: 20 }],
  ["Pagination", { page: 10, pageCount: 20 }],
  ["Pagination", { page: 20, pageCount: 20 }],
  ["Pagination", { page: 2, pageCount: 4 }],
  ["Sidebar", { collapsed: true }],
  ["Sidebar", { sections: [{ id: "s", title: "Projects", items: [{ id: "p", label: "Projects", icon: null, defaultOpen: true, children: [{ id: "c", label: "Child" }] }] }] }],
  ["Sidebar", { collapsed: true, sections: [{ id: "s", items: [{ id: "p", label: "Projects", icon: null }] }] }],
  ["Stepper", { current: 0 }],
  ["Sidebar", { sections: [{ id: "s", title: "Group", items: [{ id: "a", label: "A", icon: null, badge: "9", shortcut: ["⌘", "K"] }] }] }],
  ["CommandPalette", { inline: true, hotkey: false }],
  ["CommandPalette", { defaultOpen: true, hotkey: true }],
  ["Toaster", { demo: true }],
  ["ContextMenu", {}],
  ["Stepper", { current: 3 }],
  ["ActionBar", { floating: true }],
  ["FileIcon", { kind: "kotlin" }],
  ["FileIcon", { kind: "folder" }],
  ...(["primary", "accent", "secondary", "soft", "ghost", "danger", "ai"] as const).flatMap((variant) => [
    ["Button", { variant }],
    ["Button", { variant, state: "hover" }],
    ["Button", { variant, state: "pressed" }],
    ["Button", { variant, state: "focused" }],
    ["Button", { variant, loading: true }],
    ["Button", { variant, disabled: true }],
  ] as Array<[string, Record<string, unknown>]>),
  ...(["sm", "md", "lg"] as const).flatMap((size) => [
    ["Button", { size, fullWidth: true }],
    ["Button", { size, loading: true }],
    ["IconButton", { size }],
  ] as Array<[string, Record<string, unknown>]>),
  ["IconButton", { variant: "ghost", selected: true }],
  ["IconButton", { variant: "secondary", selected: true }],
  ["IconButton", { variant: "ai", selected: true }],
  ["IconButton", { variant: "ghost", loading: true }],
  ...(["sm", "md"] as const).flatMap((size) => [
    ["Key", { size }],
    ["Key", { size, shape: "round", live: true }],
    ["Toolbar", { size }],
  ] as Array<[string, Record<string, unknown>]>),
  ...(["default", "ai", "danger"] as const).map((tone) => ["Key", { tone }] as [string, Record<string, unknown>]),
  ["Key", { live: "ai", defaultPressed: true }],
  ["Key", { state: "hover" }],
  ["Key", { state: "pressed" }],
  ["Key", { state: "focused" }],
  ["Key", { disabled: true }],
  ...(["primary", "secondary"] as const).flatMap((variant) => [
    ["SplitButton", { variant }],
    ["SplitButton", { variant, disabled: true, size: "sm" }],
    ["SplitButton", { variant, state: "hover", size: "lg" }],
  ] as Array<[string, Record<string, unknown>]>),
  ["ButtonGroup", { attached: true }],
  ["ToggleButton", { defaultPressed: true }],
  ["ToggleButton", {}],
  ...(["sm", "md", "lg"] as const).map((size) => ["SegmentedControl", { size }] as [string, Record<string, unknown>]),
  ["SegmentedControl", { disabled: true }],
  ["SegmentedControl", { options: [{ value: "a", label: "A", icon: null, disabled: true }, { value: "b", label: "B" }] }],
  ["Link", { external: true, href: "#" }],
  ["Link", { muted: true, href: "#" }],
  ["Spinner", { tone: "accent" }],
  ["Spinner", { tone: "ai" }],
  ...(["none", "error", "warning", "success"] as const).flatMap((validation) => [
    ["TextField", { validation }],
    ["TextField", { validation, state: "focused" }],
    ["TextField", { validation, state: "hover" }],
    ["TextField", { validation, disabled: true }],
    ["TextArea", { validation }],
    ["FormField", { validation, message: "Branch already exists", hint: "Lowercase", required: true }],
  ] as Array<[string, Record<string, unknown>]>),
  ...(["sm", "md", "lg"] as const).map((size) => ["TextField", { size, clearable: true, defaultValue: "abc", leading: null, mono: true }] as [string, Record<string, unknown>]),
  ["TextField", { clearable: true, defaultValue: "abc" }],
  ["TextArea", { state: "focused", mono: true }],
  ["TextArea", { state: "hover", autoGrow: false }],
  ["TextArea", { disabled: true }],
  ["FormField", { orientation: "horizontal", message: "Helper", hint: "Hint" }],
  ["SearchField", { shortcut: ["⌘", "K"] }],
  ["SearchField", { loading: true }],
  ["SearchField", { defaultValue: "abc" }],
  ["SearchField", { state: "focused", validation: "error" }],
  ["NumberField", { unit: "px", size: "sm" }],
  ["NumberField", { disabled: true, validation: "warning" }],
  ["NumberField", { state: "hover", size: "lg" }],
  ["InlineEdit", { defaultValue: "" }],
  ["ShortcutInput", { defaultValue: [] }],
  ["Checkbox", { defaultChecked: true, description: "Runs on save" }],
  ["Checkbox", { defaultChecked: "indeterminate", state: "focused" }],
  ["Checkbox", { state: "hover" }],
  ["Checkbox", { state: "pressed", disabled: true }],
  ["RadioGroup", { orientation: "horizontal", disabled: true }],
  ["RadioGroup", { options: [{ value: "a", label: "A", description: "First" }], defaultValue: "a" }],
  ["Radio", { state: "focused", description: "Keep every commit" }],
  ["Radio", { state: "hover", disabled: true }],
  ["Radio", { state: "pressed" }],
  ["Switch", { defaultChecked: true }],
  ["Switch", { size: "sm", disabled: true }],
  ["Switch", { size: "sm", defaultChecked: true }],
  ["Select", { size: "sm", validation: "error", disabled: true }],
  ["Select", { size: "lg", validation: "warning", placeholder: "Pick", defaultValue: "" }],
  ["Select", { validation: "success" }],
  ["Combobox", { size: "sm", disabled: true }],
  ["Combobox", { size: "lg", defaultOpen: true, defaultValue: "main" }],
  ["TagInput", { max: 2, defaultValue: [] }],
  ["TagInput", { defaultOpen: true, state: "focused" }],
  ["TagInput", { defaultOpen: true, state: "hover", disabled: true }],
  ["Select", { defaultOpen: true, options: [{ value: "a", label: "A", icon: null, description: "d", group: "G" }, { value: "b", label: "B", disabled: true }], defaultValue: "a" }],
  ["Select", { state: "hover" }],
  ["Select", { state: "focused" }],
  ["Combobox", { defaultOpen: true, defaultValue: "main" }],
  ["Combobox", { defaultOpen: true, options: [{ value: "a", label: "alpha", description: "d", disabled: true }], emptyText: "None" }],
  ["Combobox", { state: "hover" }],
  ["Combobox", { state: "focused" }],
  ["RadioGroup", { disabled: true }],
  ["Switch", { state: "hover" }],
  ["Switch", { state: "focused", defaultChecked: true }],
  ["Switch", { state: "pressed" }],
  ["Slider", { defaultValue: [20, 80], min: 0, max: 100, step: 1, tone: "ai", marks: [25, 50, 75], showValue: false }],
  ["Slider", { state: "pressed", disabled: true }],
  ["Slider", { state: "focused" }],
  ["Slider", { state: "hover" }],
  ["ColorSwatchPicker", { defaultValue: "cat-2" }],
  ["ColorSwatchPicker", { defaultValue: "cat-2", state: "hover", disabled: true }],
  ["ColorSwatchPicker", { defaultValue: "cat-2", state: "pressed" }],
  ["ColorSwatchPicker", { defaultValue: "cat-2", state: "focused" }],
  ["FileDrop", { status: "dragging" }],
  ["FileDrop", { status: "uploading", progress: 40 }],
  ["FileDrop", { status: "done" }],
  ["FileDrop", { status: "error" }],
  ["FileDrop", { disabled: true }],
  ["SegmentedControl", { state: "hover" }],
  ["SegmentedControl", { state: "pressed" }],
  ["SegmentedControl", { state: "focused" }],
  ["ToolbarSearch", { disabled: true }],
  ["InlineEdit", { state: "hover" }],
  ["InlineEdit", { state: "pressed", disabled: true }],
  ["InlineEdit", { state: "focused" }],
  ["ShortcutInput", { disabled: true, state: "hover", validation: "error" }],
  ["ShortcutInput", { state: "focused" }],
  ["Checkbox", { state: "hover", defaultChecked: true }],
  ["Switch", { state: "hover", defaultChecked: true }],
  ["Radio", { state: "hover", value: "a" }],
  ["Combobox", { validation: "error" }],
  ["TagInput", { validation: "warning" }],
  ["Select", { validation: "success", disabled: true }],
  ...(["neutral", "accent", "success", "warning", "danger", "info", "ai"] as const).flatMap((tone) =>
    (["solid", "soft", "outline"] as const).map((variant) => ["Badge", { tone, variant, size: "sm", icon: null }] as [string, Record<string, unknown>])),
  ...(["cat-1", "cat-2", "cat-3", "cat-4", "cat-5", "cat-6", "cat-7", "cat-8"] as const).flatMap((color) => [
    ["Tag", { color, icon: null, onRemove: () => {} }],
    ["ResourceChip", { color, onClick: () => {} }],
  ] as Array<[string, Record<string, unknown>]>),
  ["ResourceChip", { avatarUrl: "x.png" }],
  ...(["neutral", "accent", "danger"] as const).map((tone) => ["Counter", { tone, count: 120 }] as [string, Record<string, unknown>]),
  ["DeltaPill", { delta: -3.2, tone: "warning" }],
  ...(["neutral", "accent", "success", "warning", "danger", "info", "ai"] as const).map((tone) => ["DeltaPill", { tone }] as [string, Record<string, unknown>]),
  ...([16, 20, 24, 32, 40] as const).flatMap((size) => [
    ["Avatar", { size, status: "online" }],
    ["Avatar", { size, bot: true, status: "busy" }],
    ["Avatar", { size, src: "x.png", status: "away" }],
    ["Avatar", { size, status: "offline" }],
    ["AvatarStack", { size }],
  ] as Array<[string, Record<string, unknown>]>),
  ...(["idle", "running", "success", "warning", "error", "ai"] as const).flatMap((status) => [
    ["StatusDot", { status, label: "Label" }],
    ["StatusDot", { status, pulse: false }],
  ] as Array<[string, Record<string, unknown>]>),
  ...(["ok", "syncing", "warning", "error", "ai", "idle"] as const).map((status) => ["StatusPill", { status, detail: "4 queued" }] as [string, Record<string, unknown>]),
  ...([0, 1, 2, 3, 4] as const).map((elevation) => ["Card", { elevation, interactive: true, title: "T", description: "D", actions: "A", footer: "F" }] as [string, Record<string, unknown>]),
  ...(["none", "sm", "md", "lg"] as const).map((padding) => ["Card", { padding, footer: "F" }] as [string, Record<string, unknown>]),
  ...(["accent", "success", "danger", "ai", "neutral"] as const).map((tone) => ["Sparkline", { tone }] as [string, Record<string, unknown>]),
  ["Sparkline", { area: false, animate: false }],
  ...(["warning", "info"] as const).map((tone) => ["Sparkline", { tone }] as [string, Record<string, unknown>]),
  ["Sparkline", { data: [] }],
  ["Sparkline", { data: [3], "aria-hidden": true }],
  ["Stat", { delta: null }],
  ["Stat", { tone: "warning" }],
  ["Stat", { tone: "info", delta: -1 }],
  ["Stat", { delta: -3, unit: "ms", icon: "i", tone: "ai" }],
  ["PropertyGrid", { collapsibleGroups: true }],
  ["PropertyGrid", { rows: [{ key: "Id", value: "42", mono: true }, { key: "Name", value: "x", editable: true, mono: true, group: "G" }] }],
  ["Tree", { focused: false, defaultSelected: "readme", defaultExpanded: ["d"], nodes: [
    { id: "d", label: "dir", kind: "folder", meta: "3", badge: "b", children: [{ id: "x", label: "x", icon: "i", disabled: true }, { id: "y", label: "y", status: "added" }] },
    { id: "readme", label: "README", kind: "md", status: "modified" },
    { id: "g", label: "gone", status: "deleted" }, { id: "c", label: "clash", status: "conflict" }, { id: "i", label: "ign", status: "ignored" },
  ] }],
  ["Tree", { indentGuides: false }],
  ["TrackList", { dense: true, defaultValue: "a", items: [{ id: "a", label: "A", icon: "i", description: "d", trailing: "t" }, { id: "b", label: "B", disabled: true }] }],
  ...(["done", "active", "pending", "error"] as const).map((status) => ["Timeline", { items: [{ id: "a", title: "A", time: "1", description: "d", status }, { id: "b", title: "B", status: "done" }] }] as [string, Record<string, unknown>]),
  ["DataGrid", { ...GRID, selectable: true, defaultSelected: ["r1", "r3"], resizableColumns: true, defaultSort: { key: "name", dir: "desc" }, density: "compact", maxHeight: 200, onRowActivate: () => {} }],
  ["DataGrid", { ...GRID, selectable: true, defaultSelected: ["r1", "r2", "r3", "r4", "r5", "r6", "r7", "r8", "r9", "r10", "r11", "r12"], defaultSort: { key: "ms", dir: "asc" }, stickyHeader: false }],
  ["DataGrid", { ...GRID, loading: true, selectable: true }],
  ["DataGrid", { rows: [] }],
  ["ResourceTable", { fill: true }],
  ["FilteredTable", { menuOpen: true, onMenuOpenChange: () => {} }],
  ["FilteredTable", { ...GRID, defaultFilters: [{ id: "x", field: "name", op: "contains", value: "zzz" }] }],
  ["ChangeTable", { showUnchanged: false }],
  ["Tooltip", { defaultOpen: true }],
  ["Tooltip", { defaultOpen: true, content: "Rerun", shortcut: [], side: "right" }],
  ...(["bottom-right", "top-right", "bottom-left", "top-center"] as const).map((position) => ["Toaster", { position }] as [string, Record<string, unknown>]),
  ["Toaster", { demo: true }],
  ...(["neutral", "accent", "success", "warning", "danger", "info", "ai"] as const).flatMap((tone) => [
    ["Banner", { tone, action: "A" }],
    ["InlineAlert", { tone, icon: null }],
  ] as Array<[string, Record<string, unknown>]>),
  ...(["ink", "accent", "success", "warning", "danger", "ai"] as const).flatMap((tone) => [
    ["ProgressBar", { tone, value: 30 }],
    ["ProgressBar", { tone, indeterminate: true }],
    ["ProgressRing", { tone, value: 40 }],
    ["ProgressRing", { tone, indeterminate: true }],
  ] as Array<[string, Record<string, unknown>]>),
  ...(["xs", "sm", "md"] as const).map((size) => ["ProgressBar", { size, label: null, showValue: false }] as [string, Record<string, unknown>]),
  ...(["chip", "control", "card", "full"] as const).flatMap((radius) => [
    ["Skeleton", { radius }],
    ["Skeleton", { radius, width: 80, height: 12 }],
  ] as Array<[string, Record<string, unknown>]>),
  ["EmptyState", { size: "sm", actions: null }],
  ...(["wave", "dots", "orbit", "arc"] as const).flatMap((variant) => [
    ["Loader", { variant }],
    ["Loader", { variant, tone: "ai" }],
  ] as Array<[string, Record<string, unknown>]>),
  ...(["horizontal", "vertical"] as const).map((orientation) => ["ProgressSteps", { orientation, steps: [
    { id: "a", label: "A", description: "d", status: "done" }, { id: "b", label: "B", status: "error" },
    { id: "c", label: "C", status: "active" }, { id: "d", label: "D", status: "pending" },
  ] }] as [string, Record<string, unknown>]),
  ["ConfirmPopover", { defaultOpen: true }],
  ["ConfirmPopover", { defaultOpen: true, tone: "accent", description: null }],
  ["ErrorCard", { onReport: () => {}, stack: "" }],
  ["ErrorCard", { defaultOpen: true }],
  // Wave 3 fixes: branch-only classes introduced by the fix round.
  ["StatusDot", { status: "syncing" }],
  ["StatusDot", { status: "syncing", label: "Syncing" }],
  ["DeltaPill", { delta: 0 }],
  ["DeltaPill", { delta: -2, value: null }],
  ["Sparkline", { width: "100%", tone: "ai" }],
  ["Sparkline", { width: "100%", area: false, data: [] }],
  ["ProgressRing", { label: "Upload", children: null }],
  ...(["hover", "pressed", "focused"] as const).flatMap((state) => [
    ["ResourceChip", { onClick: () => {}, state }],
    ["Card", { interactive: true, state, elevation: 0 }],
    ["Card", { interactive: true, state, elevation: 1 }],
    ["Card", { interactive: true, state, elevation: 2 }],
    ["Card", { interactive: true, state, elevation: 3 }],
    ["Card", { interactive: true, state, elevation: 4 }],
  ] as Array<[string, Record<string, unknown>]>),
  ["ResourceChip", { onClick: () => {}, disabled: true }],
  ["Card", { interactive: true, disabled: true, title: "T", actions: "A" }],
  ["Card", { interactive: true, title: "T", actions: "A", onClick: () => {} }],
  ["Card", { interactive: true, disabled: true }],
  ["Banner", { defaultOpen: false }],
  ["Banner", { open: true, onOpenChange: () => {}, tone: "neutral" }],
  ["ErrorCard", { open: true, onOpenChange: () => {} }],
  ["PropertyGrid", { collapsibleGroups: true, openGroups: ["General"] }],
  ["PropertyGrid", { collapsibleGroups: true, defaultOpenGroups: [] }],
  ["DataGrid", { emptyState: "Nothing", rows: [] }],
  ["ResourceTable", { rows: [{ id: "w", name: "w", type: "t", status: "warning", updated: "now" }, { id: "s", name: "s", type: "t", status: "syncing", updated: "now" }] }],
  ["ChangeTable", { rows: [{ id: "a", field: "f", before: "1", after: "2", change: "added" }, { id: "r", field: "g", before: "1", after: "2", change: "removed" }] }],
  ["Dialog", { defaultOpen: true }],
  ["Dialog", { defaultOpen: true, size: "xl", dismissible: false, title: null }],
  ["Sheet", { defaultOpen: true }],
  ["Sheet", { defaultOpen: true, side: "left" }],
  ["Sheet", { defaultOpen: true, side: "bottom" }],
  ["CommandPalette", { defaultOpen: true }],
  ["CommandPalette", { defaultOpen: true, className: "w-96", tabs: [], footer: null, defaultQuery: "rat" }],
  ["CommandPalette", { inline: true, defaultQuery: "rat" }],
  ["CommandPalette", { inline: true, defaultQuery: "zzzz" }],
  ["CommandPalette", { inline: true, items: [{ id: "x", label: "Ungrouped", detail: "meta" }, { id: "y", label: "Other", shortcut: ["⌘", "O"] }] }],
  ["DropdownMenu", { defaultOpen: true }],
  ["DropdownMenu", { defaultOpen: true, className: "w-80", items: [
    { type: "label", id: "l", label: "Actions" },
    { id: "a", label: "Copy path", icon: null, shortcut: "⌘⇧C" },
    { id: "b", label: "Archive", disabled: true },
    { id: "d", label: "Delete", danger: true, icon: null },
    { type: "separator", id: "s" },
    { type: "checkbox", id: "c1", label: "Wrap lines", checked: true, shortcut: "⌥Z" },
    { type: "checkbox", id: "c2", label: "Minimap", checked: false },
    { type: "radio", id: "r", value: "fast", options: [{ value: "fast", label: "Apollo Fast" }, { value: "deep", label: "Apollo Deep" }] },
    { type: "submenu", id: "sm", label: "Edit", icon: null, defaultOpen: true, items: [{ id: "x", label: "Rename" }, { type: "checkbox", id: "y", label: "Wrap", checked: true }] },
  ] }],
  ["ContextMenu", {}],
  ["ContextMenu", { items: [{ id: "a", label: "Copy link" }], children: "Plain text target" }],
  ["Popover", { defaultOpen: true }],
  ["Popover", { defaultOpen: true, arrow: true, side: "right", align: "center" }],
  ["HoverCard", { defaultOpen: true }],
  // Shell chrome (Task 21)
  ...(["idle", "running", "debugging", "building"] as const).map((status) => ["RunControl", { status }] as [string, Record<string, unknown>]),
  ["RunControl", { configuration: "Other", configurations: ["A"], onRun: () => {} }],
  ...(["mac", "windows", "linux"] as const).flatMap((platform) => [
    ["TitleBar", { platform }],
    ["TitleBar", { platform, aiActive: true, onSearch: () => {} }],
  ] as Array<[string, Record<string, unknown>]>),
  ["TitleBar", { onStop: () => {}, aiActive: true, onProjectClick: () => {}, onBranchClick: () => {} }],
  ["StatusBarItem", { tooltip: "Tip", tone: "warning" }],
  ["DockBar", { side: "right", defaultActive: "apollo" }],
  ["DockBar", { top: [{ id: "a", label: "A", icon: null }], bottom: [], active: "a" }],
  ["DockPanel", { tabs: [{ id: "a", label: "A", count: 2 }, { id: "b", label: "B" }], children: "x" }],
  ["DockPanel", { actions: "x", title: "T" }],
  ["StatusBar", { progress: { label: "Running tests" } }],
  ["StatusBar", { progress: { label: "Indexing", value: 40 } }],
  ...(["neutral", "accent", "success", "warning", "danger", "info", "ai"] as const).flatMap((tone) => [
    ["StatusBarItem", { tone, onClick: () => {}, icon: null, tooltip: "Tip" }],
    ["StatusBarItem", { tone }],
  ] as Array<[string, Record<string, unknown>]>),
  ["Tree", { nodes: [{ id: "s", label: "s", status: "modified" }, { id: "c", label: "c", status: "conflict" }] }],
  // Editor surfaces (Task 22)
  ["EditorTabs", { defaultActive: "rates", actions: "x" }],
  ["EditorTabs", { tabs: [{ id: "a", label: "a.ts" }, { id: "b", label: "b.ts", dirty: true, preview: true }], defaultActive: "b" }],
  ["CodeEditor", { lines: ALL_KINDS_LINES, caretLine: 3, selection: { from: 2, to: 2 }, breakpoints: [1], inlineHints: { 1: "hint" }, showMinimap: true }],
  ["CodeEditor", { fontSize: 12, wrap: true }],
  ["CodeEditor", { fontSize: 14, showGutter: false }],
  ["CodeEditor", { code: "+ added\n- removed\n  same", language: "diff", caretLine: 3 }],
  ["Minimap", { lines: ALL_KINDS_LINES, viewport: { from: 1, to: 2 } }],
  ["Terminal", { input: true, tabs: ["Local", "Tests"] }],
  ["Terminal", { input: true, state: "focused" }],
  ["CodeEditor", { wrap: true, lines: [{ tokens: [{ text: "long line" }], diff: "add", ghost: "g" }], inlineHints: { 1: "hint" } }],
  ["Terminal", { lines: (["default", "muted", "success", "warning", "danger", "info", "accent"] as const).map((tone) => ({ text: tone, tone })) }],
  ["Terminal", { ansi: "\u001b[1;32mPASS\u001b[0m ok \u001b[2mdim\u001b[0m \u001b[91mred\u001b[0m \u001b[33mwarn\u001b[34m blue\u001b[35m pink\u001b[36m cyan\u001b[37m white\u001b[30m black" }],
  ["ProblemsList", { groupByFile: false }],
  ["ProblemsList", { problems: (["error", "warning", "info", "hint"] as const).map((severity, i) => ({ id: String(i), severity, message: severity, file: "a.ts", line: 1, column: 2, source: "lint", quickFix: "Fix" })) }],
  ["ProblemsList", { problems: [] }],
  ["PathBar", { segments: [{ label: "a", kind: "folder" }, { label: "b", icon: null }, { label: "c" }] }],
  // AI insight and flow (Task 28)
  ["WorkflowGraph", { nodes: DEMO_FLOW_KINDS.nodes, edges: DEMO_FLOW_KINDS.edges, onNodeClick: () => {} }],
  ["WorkflowGraph", { direction: "horizontal", nodes: DEMO_FLOW_KINDS.nodes, edges: DEMO_FLOW_KINDS.edges }],
  ["WorkflowGraph", { direction: "horizontal", nodes: [{ id: "a", label: "A", status: "running" }, { id: "b", label: "B" }, { id: "c", label: "C", status: "running" }], edges: [{ from: "a", to: "b" }, { from: "b", to: "c" }, { from: "a", to: "c", label: "skip" }, { from: "c", to: "a" }] }],
  ["WorkflowGraph", { nodes: [] }],
  ["InsightCarousel", { defaultPage: 1 }],
  ["InsightCarousel", { pageSize: 2, defaultPage: 1 }],
  ["InsightCarousel", { insights: [{ id: "a", title: "Queue depth" }] }],
  ["ParameterPanel", { options: [], fields: [{ id: "n", label: "Retries", min: 0, max: 5, step: 1, value: 2 }] }],
  ["ParameterPanel", { fields: [], options: [{ id: "a", label: "Verbose log", checked: false }] }],
  ["DecisionCard", { options: [{ id: "a", title: "Only option", description: "No extras" }] }],
  ["DecisionCard", { options: [] }],
  ["AgentLiveView", { state: "thinking" }],
  ["AgentLiveView", { state: "waiting" }],
  ["AgentLiveView", { state: "error", log: [] }],
  ["AgentLiveView", { state: "idle", frame: null }],
  ["AgentLiveView", { state: "done", progress: 100, frame: "Finished" }],
];

const missing = new Map<string, Set<string>>();
const forbidden = new Map<string, { hint: string; where: Set<string> }>();
const Provider = (HZ as any).HorizonProvider;
const targets: Array<[string, React.ComponentType<any>, Record<string, unknown>]> = [];
for (const [name, C] of Object.entries(HZ)) {
  if (isComponent(name, C) && name !== "HorizonProvider") targets.push([name, C as React.ComponentType<any>, {}]);
}
for (const [name, props] of CHECK_FIXTURES) {
  const C = (HZ as any)[name];
  if (!C) { console.error(`✗ fixture component ${name} is not exported`); process.exitCode = 1; continue; }
  targets.push([`${name}(${JSON.stringify(props)})`, C, props]);
}
// Playground sections use only classes that must exist in the built stylesheet.
const { sections } = await import("../playground/src/sections/registry");
for (const def of sections) {
  targets.push([`playground:${def.id}`, (() => <>{def.render()}</>) as React.ComponentType<any>, {}]);
}
for (const [name, Comp, props] of targets) {
  let html = "";
  try {
    html = renderToStaticMarkup(<Provider><Comp {...props} /></Provider>);
  } catch (e) {
    console.error(`✗ ${name} threw during render: ${(e as Error).message}`);
    process.exitCode = 1;
    continue;
  }
  for (const m of html.matchAll(/class="([^"]*)"/g)) {
    // renderToStaticMarkup entity-escapes attribute values (arbitrary variants such as [&_svg]:size-4).
    const value = m[1].replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;/g, "'");
    for (const c of value.split(/\s+/).filter(Boolean)) {
      const hint = denied(c);
      if (hint) {
        if (!forbidden.has(c)) forbidden.set(c, { hint, where: new Set() });
        forbidden.get(c)!.where.add(name);
      }
      if (MARKERS.has(c) || isLucideMarker(c) || exists(c)) continue;
      if (!missing.has(c)) missing.set(c, new Set());
      missing.get(c)!.add(name);
    }
  }
}

if (forbidden.size) {
  console.error(`✗ ${forbidden.size} stock Tailwind class(es) used where an hz token exists:`);
  for (const [c, { hint, where }] of forbidden) console.error(`  ${c}  (${hint})  ← ${[...where].join(", ")}`);
  process.exitCode = 1;
}
if (missing.size) {
  console.error(`✗ ${missing.size} class(es) have no CSS rule:`);
  for (const [c, where] of missing) console.error(`  ${c}  ← ${[...where].join(", ")}`);
  process.exit(1);
}
if (process.env.HZ_DUMP_CLASSES) (await import("node:fs")).writeFileSync(process.env.HZ_DUMP_CLASSES, [...known].sort().join("\n") + "\n");
if (!forbidden.size) console.log(`✓ every rendered class resolves (${known.size} distinct)`);
