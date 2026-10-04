import { CodeBlock, HorizonProvider } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 620 } as const;
const noop = () => {};

const SNIPPET = `fun post(invoice: Invoice): Receipt {
    val rate = rateTable.lookup(invoice.currency)
        ?: throw MissingRateException(invoice.currency)
    return ledger.record(invoice, rate)
}`;
const PATCH = "@@ -41,3 +41,4 @@ fun post\n-    val rate = rates[invoice.currency] ?: defaultRate\n+    val rate = rateTable.lookup(invoice.currency)\n+        ?: throw MissingRateException(invoice.currency)\n     val amount = invoice.total.convert(rate)";
const LOG = Array.from({ length: 18 }, (_, i) => `[${String(i + 1).padStart(2, "0")}] billing.InvoiceServiceTest > case ${i + 1} ........ ok`).join("\n");

export const Default = () => (<div style={box}><CodeBlock /></div>);

export const ApplyAndInsert = () => (
  <div style={box}><CodeBlock code={SNIPPET} language="kotlin" filename="InvoiceService.kt" showLineNumbers onApply={noop} onInsert={noop} /></div>
);

export const Applied = () => (
  <div style={box}><CodeBlock code={SNIPPET} language="kotlin" filename="InvoiceService.kt" onApply={noop} applied /></div>
);

export const Diff = () => (
  <div style={box}><CodeBlock code={PATCH} language="diff" variant="diff" filename="InvoiceService.kt" showLineNumbers /></div>
);

export const ScrollAndWrap = () => (
  <div style={{ ...box, display: "flex", flexDirection: "column", gap: 12 }}>
    <CodeBlock code={LOG} language="plain" maxHeight={120} />
    <CodeBlock wrap code={"./build test --only InvoiceServiceTest --retries 2 --report-dir build/reports/tests --fail-fast --parallel"} language="bash" />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...box, maxWidth: "none", background: "var(--color-hz-canvas)" }}>
      <div style={{ maxWidth: 588 }}><CodeBlock code={SNIPPET} language="kotlin" filename="InvoiceService.kt" showLineNumbers onApply={noop} onInsert={noop} /></div>
    </div>
  </HorizonProvider>
);
