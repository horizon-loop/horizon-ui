import { HorizonProvider, PermissionPrompt } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 560 } as const;
const col = { ...box, display: "flex", flexDirection: "column", gap: 12 } as const;

export const Pending = () => (
  <HorizonProvider reducedMotion><div style={box}><PermissionPrompt /></div></HorizonProvider>
);

export const DenialNote = () => (
  <HorizonProvider reducedMotion><div style={box}><PermissionPrompt defaultNoteOpen /></div></HorizonProvider>
);

export const HighRisk = () => (
  <HorizonProvider reducedMotion>
    <div style={box}>
      <PermissionPrompt
        title="Apollo wants to reset the working tree"
        description="Uncommitted changes in billing/ will be discarded."
        action={{ tool: "bash", summary: "Discard local edits", command: "git reset --hard HEAD", files: ["billing/InvoiceService.kt", "billing/RateTable.kt"], risk: "high" }}
      />
    </div>
  </HorizonProvider>
);

export const Decided = () => (
  <HorizonProvider reducedMotion>
    <div style={col}>
      <PermissionPrompt decided="allow-once" />
      <PermissionPrompt decided="allow-always" />
      <PermissionPrompt decided="deny" decidedNote="Run only the unit tests" />
    </div>
  </HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...box, maxWidth: "none", background: "var(--color-hz-canvas)", paddingBottom: 32 }}>
      <div style={{ maxWidth: 528 }}><PermissionPrompt /></div>
    </div>
  </HorizonProvider>
);
