import { Combobox, FormField, HorizonProvider, Icons } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 12, padding: 16, width: 340 } as const;
const noop = () => {};

const BRANCHES = [
  "main",
  "develop",
  "feature/rate-table",
  "feature/apollo-panel",
  "fix/null-checkout",
  "release/2.4",
  "hotfix/login-timeout",
  "chore/bump-deps",
].map((b) => ({ value: b, label: b, icon: <Icons.GitBranch /> }));

export const Default = () => (
  <div style={col}>
    <Combobox aria-label="Branch" options={BRANCHES} placeholder="Checkout branch…" />
    <Combobox aria-label="Branch selected" options={BRANCHES} defaultValue="feature/rate-table" />
  </div>
);

export const Open = () => (
  <div style={{ ...col, minHeight: 380 }}>
    <Combobox aria-label="Branch" open onOpenChange={noop} options={BRANCHES} placeholder="Checkout branch…" defaultValue="feature/rate-table" />
  </div>
);

export const States = () => (
  <div style={col}>
    <Combobox aria-label="Small" size="sm" options={BRANCHES} defaultValue="main" />
    <Combobox aria-label="Error" validation="error" options={BRANCHES} defaultValue="release/2.4" />
    <Combobox aria-label="Disabled branch" disabled options={BRANCHES} defaultValue="develop" />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, minHeight: 380, background: "var(--color-hz-canvas)" }}>
      <Combobox aria-label="Branch" open onOpenChange={noop} options={BRANCHES} placeholder="Checkout branch…" defaultValue="feature/rate-table" />
    </div>
  </HorizonProvider>
);
