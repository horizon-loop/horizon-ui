import { DiffReview, HorizonProvider, highlight } from "@horizonloop/ui";
import type { CodeLine, DiffFile } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 860 } as const;
const noop = () => {};

const kt = (text: string): CodeLine => highlight(text, "kotlin")[0] ?? { tokens: [] };
const add = (text: string): CodeLine => ({ ...kt(text), diff: "add" });
const del = (text: string): CodeLine => ({ ...kt(text), diff: "remove" });

const REVIEWED: DiffFile[] = [
  { path: "billing/InvoiceService.kt", kind: "kotlin", added: 4, removed: 2, hunks: [
    { id: "a", header: "@@ -41,3 +41,4 @@ fun post", status: "accepted", lines: [
      kt("    fun post(invoice: Invoice): Receipt {"),
      del("        val rate = rates[invoice.currency] ?: defaultRate"),
      add("        val rate = rateTable.lookup(invoice.currency)"),
      add("            ?: throw MissingRateException(invoice.currency)"),
    ] },
    { id: "b", header: "@@ -58,2 +59,3 @@ fun refund", status: "rejected", lines: [
      kt("    fun refund(receipt: Receipt): Receipt {"),
      del("        return ledger.reverse(receipt.id)"),
      add("        return ledger.reverse(receipt)"),
    ] },
    { id: "c", header: "@@ -70,2 +72,3 @@ fun export", lines: [
      kt("        val rows = ledger.rows()"),
      add("        log.info(\"exporting \" + rows.size + \" rows\")"),
      kt("        return rows"),
    ] },
  ] },
];

const PENDING: DiffFile[] = [
  { path: "billing/InvoiceService.kt", kind: "kotlin", added: 3, removed: 2, hunks: [
    { id: "h1", header: "@@ -41,5 +41,6 @@ fun post", lines: [
      kt("    fun post(invoice: Invoice): Receipt {"),
      del("        val rate = rates[invoice.currency] ?: defaultRate"),
      add("        val rate = rateTable.lookup(invoice.currency)"),
      add("            ?: throw MissingRateException(invoice.currency)"),
      kt("        val amount = invoice.total.convert(rate)"),
      del("        return Receipt(invoice.id, amount)"),
      add("        return Receipt(invoice.id, ledger.record(invoice, amount).amount)"),
      kt("    }"),
    ] },
  ] },
  { path: "billing/RateTable.kt", kind: "kotlin", added: 3, removed: 1, hunks: [
    { id: "h2", header: "@@ -6,3 +6,5 @@ fun lookup", lines: [
      kt("    fun lookup(currency: Currency): Rate? {"),
      del("        return cache[currency]"),
      add("        cache[currency]?.let { return it }"),
      add("        val rate = source.fetch(currency) ?: return null"),
      add("        return rate.also { cache[currency] = it }"),
      kt("    }"),
    ] },
  ] },
];

export const Unified = () => (<div style={box}><DiffReview files={PENDING} onAcceptAll={noop} onRejectAll={noop} /></div>);

export const Split = () => (<div style={box}><DiffReview files={PENDING} defaultView="split" /></div>);

export const HunkStatuses = () => (<div style={box}><DiffReview files={REVIEWED} onHunkDecision={noop} /></div>);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...box, maxWidth: "none", paddingBottom: 32, background: "var(--color-hz-canvas)" }}>
      <div style={{ maxWidth: 828 }}><DiffReview files={REVIEWED} onHunkDecision={noop} /></div>
    </div>
  </HorizonProvider>
);
