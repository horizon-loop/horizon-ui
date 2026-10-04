import { HorizonProvider, PlanChecklist } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 520 } as const;

const PLAN_STATES = [
  { id: "a", label: "Read InvoiceService.kt", status: "done" as const },
  { id: "b", label: "Drop the defaultRate fallback", status: "skipped" as const, detail: "Still used by the export job" },
  { id: "c", label: "Update the call sites", status: "active" as const, children: [
    { id: "c1", label: "billing/InvoiceService.kt", status: "done" as const },
    { id: "c2", label: "billing/LedgerExport.kt", status: "active" as const },
  ] },
  { id: "d", label: "Run InvoiceServiceTest", status: "failed" as const, detail: "1 failing" },
  { id: "e", label: "Summarise the change", status: "pending" as const },
];

export const List = () => (
  <HorizonProvider reducedMotion><div style={box}><PlanChecklist /></div></HorizonProvider>
);

export const EveryStatus = () => (
  <HorizonProvider reducedMotion>
    <div style={box}><PlanChecklist title="Refactor plan" items={PLAN_STATES} onToggle={() => {}} /></div>
  </HorizonProvider>
);

export const Capsules = () => (
  <HorizonProvider reducedMotion><div style={box}><PlanChecklist variant="capsules" /></div></HorizonProvider>
);

export const CapsulesEveryStatus = () => (
  <HorizonProvider reducedMotion>
    <div style={box}><PlanChecklist variant="capsules" title="Refactor plan" items={PLAN_STATES.filter((i) => !i.children)} /></div>
  </HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...box, maxWidth: "none", background: "var(--color-hz-canvas)" }}>
      <div style={{ maxWidth: 488 }}><PlanChecklist /></div>
    </div>
  </HorizonProvider>
);
