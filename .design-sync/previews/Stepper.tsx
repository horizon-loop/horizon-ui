import { FormField, HorizonProvider, Stepper, TextField } from "@horizonloop/ui";

const pad = { padding: 16, width: 720 } as const;

const STEPS = [
  { id: "repo", label: "Connect repository", description: "Pick where the code lives" },
  { id: "agent", label: "Configure agent", description: "Model and instructions" },
  { id: "permissions", label: "Review permissions", description: "What Apollo may touch" },
  { id: "launch", label: "Launch", description: "Start the first run" },
];

const RELEASE = [
  { id: "build", label: "Build" },
  { id: "test", label: "Test" },
  { id: "stage", label: "Staging" },
  { id: "prod", label: "Production" },
];

export const Default = () => (
  <div style={pad}>
    <Stepper />
  </div>
);

export const WithStepContent = () => (
  <div style={pad}>
    <Stepper steps={STEPS} defaultCurrent={0}>
      <FormField label="Repository URL"><TextField defaultValue="git@code.internal:billing/billing-service.git" /></FormField>
    </Stepper>
  </div>
);

export const LastStep = () => (
  <div style={pad}>
    <Stepper steps={RELEASE} defaultCurrent={3}>
      <span className="text-hz-base text-hz-fg-muted">billing-service 2.14.0 passed staging. Promote to production?</span>
    </Stepper>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <Stepper />
    </div>
  </HorizonProvider>
);
