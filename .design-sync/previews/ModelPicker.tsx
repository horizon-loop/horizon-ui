import { HorizonProvider, ModelPicker } from "@horizonloop/ui";
import type { ModelOption } from "@horizonloop/ui";

const TIERS: ModelOption[] = [
  { id: "apollo-deep", name: "Apollo Deep", description: "Hardest refactors and long investigations", context: "200K", badge: "Most capable", speed: 1, intelligence: 3 },
  { id: "apollo-balanced", name: "Apollo Balanced", description: "Everyday edits, reviews and tests", context: "200K", speed: 2, intelligence: 2 },
  { id: "apollo-fast", name: "Apollo Fast", description: "Quick questions and small fixes", context: "128K", badge: "Fastest", speed: 3, intelligence: 1 },
];

const pad = { padding: 16, display: "flex", alignItems: "flex-start", gap: 16 } as const;
const noop = () => {};

export const Open = () => (
  <div style={{ ...pad, minHeight: 330 }}><ModelPicker open onOpenChange={noop} /></div>
);

export const Triggers = () => (
  <div style={{ ...pad, alignItems: "center" }}>
    <ModelPicker />
    <ModelPicker compact />
    <ModelPicker compact models={TIERS} defaultValue="apollo-fast" />
    <ModelPicker disabled />
  </div>
);

export const BalancedSelected = () => (
  <div style={{ ...pad, minHeight: 330 }}><ModelPicker models={TIERS} defaultValue="apollo-balanced" open onOpenChange={noop} /></div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, minHeight: 340, background: "var(--color-hz-canvas)" }}><ModelPicker open onOpenChange={noop} /></div>
  </HorizonProvider>
);
