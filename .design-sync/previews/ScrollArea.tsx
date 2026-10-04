import { FileIcon, HorizonProvider, ScrollArea } from "@horizonloop/ui";

const pad = { padding: 16, width: 320 } as const;
const FILES = [
  "billing/InvoiceService.kt", "billing/RateTable.kt", "billing/RateTableTest.kt", "billing/TaxRule.kt",
  "billing/Currency.kt", "billing/LineItem.kt", "billing/Discount.kt", "billing/InvoiceRepository.kt",
  "billing/PaymentGateway.kt", "billing/Refund.kt", "billing/Statement.kt", "billing/Ledger.kt",
  "billing/Proration.kt", "billing/Subscription.kt", "billing/Webhook.kt", "billing/Audit.kt",
];

const FileList = () => (
  <div className="p-3">
    {FILES.map((f) => (
      <div key={f} className="flex items-center gap-2 py-0.5">
        <FileIcon kind="kotlin" size={14} />
        <span className="font-hz-mono text-hz-sm text-hz-fg-muted">{f}</span>
      </div>
    ))}
  </div>
);

export const FileListScroll = () => (
  <div style={pad}>
    <ScrollArea className="rounded-hz-field bg-hz-inset" maxHeight={140}>
      <FileList />
    </ScrollArea>
    <div className="text-hz-xs text-hz-fg-subtle mt-2">16 files · maxHeight 140, scrollbar appears on hover</div>
  </div>
);

export const LogOutput = () => (
  <div style={pad}>
    <ScrollArea className="rounded-hz-field bg-hz-panel" maxHeight={120}>
      <div className="p-3 font-hz-mono text-hz-xs text-hz-fg-muted">
        {Array.from({ length: 14 }, (_, i) => (
          <div key={i} className="py-0.5">
            <span className="text-hz-fg-subtle">12:04:{String(10 + i).padStart(2, "0")}</span> lookup tier {i + 1} <span className="text-hz-success">PASSED</span>
          </div>
        ))}
      </div>
    </ScrollArea>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <ScrollArea className="rounded-hz-field bg-hz-inset" maxHeight={140}>
        <FileList />
      </ScrollArea>
    </div>
  </HorizonProvider>
);
