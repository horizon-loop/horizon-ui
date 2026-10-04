import { AgentStatus, HorizonProvider } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 14, padding: 16, maxWidth: 520 } as const;

const ROWS = [
  { state: "idle", elapsedMs: 0 },
  { state: "thinking", elapsedMs: 13000, detail: "Reading InvoiceService.kt" },
  { state: "acting", elapsedMs: 41000, detail: "Editing InvoiceService.kt" },
  { state: "waiting", elapsedMs: 52000, detail: "Approve the edit to InvoiceService.kt" },
  { state: "error", elapsedMs: 65000, detail: "Test run failed: MissingRateException" },
  { state: "done", elapsedMs: 78000, detail: "Edited 2 files" },
] as const;

export const States = () => (
  <HorizonProvider reducedMotion>
    <div style={col}>
      {ROWS.map((r) => <AgentStatus key={r.state} name="Apollo" model="apollo-deep" state={r.state} elapsedMs={r.elapsedMs} detail={"detail" in r ? r.detail : undefined} />)}
    </div>
  </HorizonProvider>
);

export const Compact = () => (
  <HorizonProvider reducedMotion>
    <div style={{ ...col, gap: 8 }}>
      {ROWS.map((r) => <AgentStatus key={r.state} compact name="Apollo" state={r.state} elapsedMs={r.elapsedMs} detail={r.state === "thinking" || r.state === "acting" || r.state === "waiting" ? r.detail : undefined} />)}
    </div>
  </HorizonProvider>
);

export const ModelTiers = () => (
  <HorizonProvider reducedMotion>
    <div style={col}>
      <AgentStatus name="Apollo" model="apollo-fast" state="done" elapsedMs={4000} detail="Answered a question about RateTable" />
      <AgentStatus name="Apollo" model="apollo-balanced" state="acting" elapsedMs={27000} detail="Writing InvoiceServiceTest.kt" />
      <AgentStatus name="Apollo" model="apollo-deep" state="thinking" elapsedMs={96000} detail="Planning the ledger export refactor" />
    </div>
  </HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...col, maxWidth: "none", background: "var(--color-hz-canvas)" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 488 }}>
        {ROWS.slice(1, 6).map((r) => <AgentStatus key={r.state} name="Apollo" model="apollo-deep" state={r.state} elapsedMs={r.elapsedMs} detail={"detail" in r ? r.detail : undefined} />)}
      </div>
    </div>
  </HorizonProvider>
);
