import { ChatMessage, HorizonProvider } from "@horizonloop/ui";
import type { ChatMessageData } from "@horizonloop/ui";

const box = { display: "flex", flexDirection: "column", gap: 16, padding: 16, maxWidth: 640 } as const;
const noop = () => {};

const USER: ChatMessageData = {
  id: "u1", role: "user", createdAt: "10:42",
  content: "Add a test for the missing-rate path in InvoiceService.",
  attachments: [{ id: "a1", name: "InvoiceServiceTest.kt", kind: "kotlin", tokens: 920 }, { id: "a2", name: "RateTable.kt", kind: "kotlin", tokens: 1850 }],
};
const SYSTEM: ChatMessageData = { id: "s1", role: "system", content: "Apollo Balanced joined the session" };
const WORKING: ChatMessageData = {
  id: "a1", role: "assistant", model: "Apollo Balanced", createdAt: "10:43",
  toolCalls: [
    { id: "t1", tool: "read_file", title: "Read InvoiceServiceTest.kt", status: "success", durationMs: 110 },
    { id: "t2", tool: "edit_file", title: "Edit InvoiceServiceTest.kt", status: "success", durationMs: 290 },
    { id: "t3", tool: "bash", title: "./build test --only InvoiceServiceTest", status: "running" },
  ],
  content: "I added `missing rate throws MissingRateException` next to the other `post()` tests. It builds an invoice in a currency the rate table does not know and asserts the typed error. Running it now to",
  streaming: true,
};
const FAILED: ChatMessageData = { id: "a2", role: "assistant", model: "Apollo Balanced", createdAt: "10:44", error: "The model service did not respond. Nothing was changed." };

const ANSWER: ChatMessageData = {
  id: "m2", role: "assistant", model: "Apollo Deep", createdAt: "10:42",
  thinking: { variant: "steps", simulate: false, elapsedMs: 8000, steps: [
    { id: "read", label: "Reading InvoiceService.kt", status: "done" },
    { id: "find", label: "Finding RateTable usages", status: "done" },
    { id: "plan", label: "Planning the edit", status: "done" },
  ] },
  toolCalls: [
    { id: "t1", tool: "read_file", title: "Read InvoiceService.kt", status: "success", durationMs: 120 },
    { id: "t2", tool: "edit_file", title: "Edit InvoiceService.kt", status: "success", durationMs: 340 },
  ],
  content: "I moved the rate handling in **InvoiceService.kt** onto `RateTable`. `post()` now fails fast when a rate is missing instead of falling back to 1.0.\n\n- Removed the inline rate map and the `defaultRate` fallback\n- `post()` throws `MissingRateException` for an unknown currency\n- Added a test for the missing-rate path",
};

export const AssistantAnswer = () => (<div style={box}><ChatMessage message={ANSWER} /></div>);

export const UserTurn = () => (
  <div style={box}>
    <ChatMessage message={USER} />
    <ChatMessage message={SYSTEM} />
  </div>
);

export const Streaming = () => (<HorizonProvider reducedMotion><div style={box}><ChatMessage message={WORKING} /></div></HorizonProvider>);

export const ErrorWithRetry = () => (<div style={box}><ChatMessage message={FAILED} onRetry={noop} /></div>);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...box, maxWidth: "none", background: "var(--color-hz-canvas)" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 608 }}>
        <ChatMessage message={USER} />
        <ChatMessage message={WORKING} />
      </div>
    </div>
  </HorizonProvider>
);
