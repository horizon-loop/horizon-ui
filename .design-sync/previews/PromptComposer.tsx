import { HorizonProvider, PromptComposer } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 640 } as const;

const ATTACHED = [
  { id: "1", name: "InvoiceService.kt", kind: "kotlin" as const, tokens: 1850 },
  { id: "2", name: "RateTable.kt", kind: "kotlin" as const, tokens: 640 },
  { id: "3", name: "ledger-export.png", size: "48 KB" },
];
const MODELS = [
  { id: "apollo-deep", name: "Apollo Deep", description: "Hardest refactors and long investigations", context: "200K", badge: "Most capable", speed: 1 as const, intelligence: 3 as const },
  { id: "apollo-balanced", name: "Apollo Balanced", description: "Everyday edits, reviews and tests", context: "200K", speed: 2 as const, intelligence: 2 as const },
  { id: "apollo-fast", name: "Apollo Fast", description: "Quick questions and small fixes", context: "128K", badge: "Fastest", speed: 3 as const, intelligence: 1 as const },
];
const COMMANDS = [
  { name: "explain", description: "Explain the selected code" },
  { name: "fix", description: "Fix the failing test or error" },
  { name: "test", description: "Write tests for this file" },
  { name: "refactor", description: "Restructure without changing behaviour" },
  { name: "doc", description: "Document the public API" },
];

export const Resting = () => (<div style={box}><PromptComposer /></div>);

export const WithAttachments = () => (
  <div style={box}>
    <PromptComposer state="focused" defaultValue="Refactor InvoiceService to use RateTable and fail fast on a missing rate" commands={COMMANDS} models={MODELS} model="apollo-deep" attachments={ATTACHED} />
  </div>
);

export const SlashMenu = () => (
  <div style={{ ...box, paddingTop: 240 }}>
    <PromptComposer state="focused" defaultValue="/te" commands={COMMANDS} models={MODELS} model="apollo-balanced" attachments={ATTACHED.slice(0, 1)} />
  </div>
);

export const Busy = () => (
  <HorizonProvider reducedMotion>
    <div style={box}><PromptComposer busy defaultValue="Run the billing tests and fix what breaks" /></div>
  </HorizonProvider>
);

export const PillAndDisabled = () => (
  <div style={{ ...box, display: "flex", flexDirection: "column", gap: 16 }}>
    <PromptComposer variant="pill" commands={COMMANDS} models={MODELS} model="apollo-fast" attachments={ATTACHED.slice(0, 1)} />
    <PromptComposer disabled />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...box, maxWidth: "none", background: "var(--color-hz-canvas)", paddingBottom: 40 }}>
      <div style={{ maxWidth: 608 }}>
        <PromptComposer defaultValue="Add a test for the missing-rate path" commands={COMMANDS} models={MODELS} model="apollo-deep" attachments={ATTACHED.slice(0, 2)} />
      </div>
    </div>
  </HorizonProvider>
);
