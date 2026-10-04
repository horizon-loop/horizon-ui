import { HorizonProvider, ThoughtTrace } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 560 } as const;

const STEPS_DONE = [
  { id: "read", label: "Reading InvoiceService.kt", detail: "214 lines, one hard-coded rate map", status: "done" as const },
  { id: "find", label: "Finding RateTable usages", detail: "3 call sites in billing/", status: "done" as const },
  { id: "plan", label: "Planning the edit", detail: "Replace the rate map with RateTable.lookup", status: "done" as const },
];
const STEPS_LIVE = [
  { id: "read", label: "Reading InvoiceService.kt", detail: "214 lines, one hard-coded rate map", status: "done" as const },
  { id: "find", label: "Finding RateTable usages", detail: "3 call sites in billing/", status: "done" as const },
  { id: "plan", label: "Planning the edit", detail: "Replace the rate map with RateTable.lookup", status: "active" as const },
  { id: "tests", label: "Choosing tests to run", status: "pending" as const },
];
const REASONING =
  "InvoiceService.post() builds the rate map inline on every call. RateTable already caches lookups per currency pair, so the map can go. A missing rate should fail fast with a typed error instead of falling back to 1.0, which is what let the March ledger drift.";
const SOURCES = [
  { title: "RateTable.kt", url: "https://docs.example.com/billing/rate-table" },
  { title: "Ledger drift postmortem", url: "https://docs.example.com/postmortems/ledger-drift" },
  { title: "Currency rounding rules" },
  { title: "InvoiceServiceTest.kt", url: "https://docs.example.com/billing/invoice-service-test" },
];
const CODE = `fun post(invoice: Invoice): Receipt {
    val rate = rateTable.lookup(invoice.currency)
        ?: throw MissingRateException(invoice.currency)
    return ledger.record(invoice, rate)
}`;

const Still = ({ children }: { children: React.ReactNode }) => (
  <HorizonProvider reducedMotion><div style={box}>{children}</div></HorizonProvider>
);

export const StepsInProgress = () => (<Still><ThoughtTrace simulate={false} steps={STEPS_LIVE} /></Still>);

export const StepsSettled = () => (
  <Still>
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <ThoughtTrace simulate={false} steps={STEPS_DONE} elapsedMs={8000} />
      <ThoughtTrace simulate={false} steps={STEPS_DONE} elapsedMs={8000} defaultCollapsed />
    </div>
  </Still>
);

export const Reasoning = () => (<Still><ThoughtTrace simulate={false} variant="reasoning" reasoning={REASONING} elapsedMs={12000} /></Still>);

export const Search = () => (<Still><ThoughtTrace simulate={false} variant="search" sources={SOURCES} elapsedMs={5000} /></Still>);

export const Coding = () => (<Still><ThoughtTrace simulate={false} variant="coding" code={CODE} elapsedMs={3000} /></Still>);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...box, maxWidth: "none", background: "var(--color-hz-canvas)" }}>
      <div style={{ maxWidth: 528 }}><ThoughtTrace simulate={false} steps={STEPS_LIVE} /></div>
    </div>
  </HorizonProvider>
);
