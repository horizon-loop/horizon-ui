import { ChatThread, HorizonProvider } from "@horizonloop/ui";
import type { ChatMessageData } from "@horizonloop/ui";

const frame = (height: number) => ({ height, display: "flex", flexDirection: "column", overflow: "hidden" }) as const;
const pad = { padding: 16 } as const;
const noop = () => {};

const LIVE: ChatMessageData[] = [
  { id: "u1", role: "user", content: "Add a test for the missing-rate path in InvoiceService.", attachments: [{ id: "a1", name: "InvoiceServiceTest.kt", kind: "kotlin", tokens: 920 }], createdAt: "10:42" },
  { id: "s1", role: "system", content: "Apollo Balanced joined the session" },
  {
    id: "a1", role: "assistant", model: "Apollo Balanced", createdAt: "10:42",
    toolCalls: [
      { id: "t1", tool: "read_file", title: "Read InvoiceServiceTest.kt", status: "success", durationMs: 110 },
      { id: "t2", tool: "edit_file", title: "Edit InvoiceServiceTest.kt", status: "success", durationMs: 290 },
    ],
    content: "I added `missing rate throws MissingRateException` next to the other `post()` tests. It builds an invoice in a currency the rate table does not know and asserts the typed error.",
  },
  { id: "u2", role: "user", content: "Also cover the zero-amount case." },
  { id: "a2", role: "assistant", model: "Apollo Balanced", error: "The model service did not respond. Nothing was changed." },
];

export const Conversation = () => (
  <div style={pad}>
    <div className="rounded-hz-card bg-hz-surface shadow-hz-1" style={frame(620)}><ChatThread autoScroll={false} /></div>
  </div>
);

export const ErrorAndTyping = () => (
  <HorizonProvider reducedMotion>
  <div style={pad}>
    <div className="rounded-hz-card bg-hz-surface shadow-hz-1" style={frame(640)}>
      <ChatThread assistantName="Apollo" messages={LIVE} onRetry={noop} typing />
    </div>
  </div>
  </HorizonProvider>
);

export const EmptyState = () => (
  <div style={pad}>
    <div className="rounded-hz-card bg-hz-surface shadow-hz-1" style={frame(340)}>
      <ChatThread assistantName="Apollo" messages={[]} suggestions={["Explain how InvoiceService posts a ledger entry", "Add a test for the missing-rate path", "Find call sites that still use defaultRate"]} onSuggestion={noop} />
    </div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ padding: 16, paddingBottom: 32, background: "var(--color-hz-canvas)" }}>
      <div className="rounded-hz-card bg-hz-surface shadow-hz-1" style={frame(620)}><ChatThread autoScroll={false} /></div>
    </div>
  </HorizonProvider>
);
