/* Internal demo data for the shell components. Not exported from src/index.ts.
 * Types live in the component files; this file holds only data the shell components use as defaults. */
import { createElement } from "react";
import * as Icons from "../../icons/index";
import { highlight } from "../../lib/highlight";
import type { CodeLine } from "../../lib/highlight";
import type { StripeItem } from "./DockBar";
import type { EditorTab } from "./EditorTabs";
import type { Problem } from "./ProblemsList";
import type { TerminalLine } from "./Terminal";

const icon = (C: React.ComponentType) => createElement(C);

/** Left dock bar: project views on top, tool windows at the bottom. */
export const DEMO_STRIPE_LEFT: { top: StripeItem[]; bottom: StripeItem[] } = {
  top: [
    { id: "files", label: "Files", icon: icon(Icons.FolderTree) },
    { id: "history", label: "History", icon: icon(Icons.GitCommit) },
    { id: "outline", label: "Outline", icon: icon(Icons.Tree) },
  ],
  bottom: [
    { id: "console", label: "Console", icon: icon(Icons.Terminal) },
    { id: "issues", label: "Issues", icon: icon(Icons.Warning), badge: 3 },
  ],
};

/** Right dock bar: the agent, data and build tools. */
export const DEMO_STRIPE_RIGHT: { top: StripeItem[]; bottom: StripeItem[] } = {
  top: [
    { id: "apollo", label: "Apollo", icon: icon(Icons.Sparkles) },
    { id: "database", label: "Database", icon: icon(Icons.Database) },
    { id: "build", label: "Build", icon: icon(Icons.Build) },
  ],
  bottom: [{ id: "notifications", label: "Notifications", icon: icon(Icons.Bell), badge: 2 }],
};

/** Status bar defaults. */
export const DEMO_STATUS = {
  position: "42:18",
  lineEnding: "LF",
  encoding: "UTF-8",
  indent: "4 spaces",
  branch: "feature/rate-table",
  agent: "Apollo · idle",
} as const;

/** Editor tabs: a dirty file, a plain one, a preview tab and a pinned one. */
export const DEMO_TABS: EditorTab[] = [
  { id: "invoice", label: "InvoiceService.kt", kind: "kotlin", dirty: true },
  { id: "rates", label: "RateTable.kt", kind: "kotlin" },
  { id: "json", label: "rates.json", kind: "json", preview: true },
  { id: "readme", label: "README.md", kind: "md", pinned: true },
];

/** The sample source shown by CodeEditor and Minimap. */
export const DEMO_CODE = `@Service
class InvoiceService(
    private val rates: RateTable,
    private val ledger: Ledger,
) {

    /** Converts and posts a single line item. */
    fun post(item: LineItem, currency: String): Receipt {
        val rate = rates.lookup(currency)
            ?: error("no rate for $currency")
        val amount = item.minor * rate.factor
        return ledger.record(amount, currency)
    }

    companion object {
        // hard ceiling, see billing RFC-114
        const val MAX_MINOR = 50_000_00
    }
}`;

/** DEMO_CODE tokenized with the sketch's decorations: VCS markers on lines 8-10 and a ghost suggestion on its own line 12. */
export const DEMO_CODE_LINES: CodeLine[] = (() => {
  const lines = highlight(DEMO_CODE, "kotlin").map((line, i): CodeLine => (i === 7 || i === 8 ? { ...line, marker: "modified" } : i === 9 ? { ...line, marker: "added" } : line));
  lines.splice(11, 0, { tokens: [], ghost: "        require(amount <= MAX_MINOR)" });
  return lines;
})();
export const DEMO_EDITOR_STATE = { caretLine: 11, breakpoints: [8], firstLine: 1 } as const;

/** Terminal default: a test run with passing and failing lines. Build tool kept generic. */
export const DEMO_TERMINAL: TerminalLine[] = [
  { text: "./build test", prompt: true },
  { text: "Compiling 14 sources", tone: "muted" },
  { text: "✓ InvoiceServiceTest › posts a converted line item  (42 ms)", tone: "success" },
  { text: "✓ InvoiceServiceTest › rounds half up  (18 ms)", tone: "success" },
  { text: "✗ InvoiceServiceTest › missing rate throws MissingRateException", tone: "danger" },
  { text: "    expected MissingRateException, but nothing was thrown", tone: "danger" },
  { text: "    at InvoiceService.post (InvoiceService.kt:10)", tone: "muted" },
  { text: "! 1 test skipped: LegacyAdapterTest", tone: "warning" },
  { text: "6 checks · 5 ok · 1 failed", tone: "info" },
  { text: "Apollo can suggest a fix for the failing test", tone: "accent" },
  { text: "" },
];

/** ProblemsList default: 7 problems across 3 files (3 errors, 4 warnings). */
export const DEMO_PROBLEMS: Problem[] = [
  { id: "p1", severity: "error", message: "Cannot find 'lookup' in RateTable", file: "InvoiceService.kt", line: 9, column: 26, source: "compiler", quickFix: "Import RateTable.lookup" },
  { id: "p2", severity: "error", message: "Type mismatch: expected Money, found Long", file: "InvoiceService.kt", line: 11, column: 17, source: "compiler" },
  { id: "p3", severity: "warning", message: "Variable 'amount' is used only once", file: "InvoiceService.kt", line: 11, column: 13, source: "lint", quickFix: "Use the value directly" },
  { id: "p4", severity: "warning", message: "Missing @param for 'currency' in the doc comment", file: "InvoiceService.kt", line: 7, column: 5, source: "lint" },
  { id: "p5", severity: "error", message: "Unexpected token in JSON at line 14", file: "rates.json", line: 14, column: 5, source: "schema" },
  { id: "p6", severity: "warning", message: "Duplicate key \"EUR\"", file: "rates.json", line: 9, column: 5, source: "schema" },
  { id: "p7", severity: "warning", message: "Function 'refresh' is too long (62 lines)", file: "RateTable.kt", line: 31, column: 5, source: "lint", quickFix: "Split into smaller functions" },
];
