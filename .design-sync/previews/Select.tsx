import { HorizonProvider, Icons, Select } from "@horizonloop/ui";
import type { SelectOption } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 12, padding: 16, width: 320 } as const;
const noop = () => {};

const RUNTIMES: SelectOption[] = [
  { value: "runtime-21", label: "Runtime 21", description: "LTS", icon: <Icons.Cpu /> },
  { value: "runtime-17", label: "Runtime 17", description: "LTS", icon: <Icons.Cpu /> },
  { value: "native-image", label: "Native image", group: "Native", icon: <Icons.Zap /> },
  { value: "native-preview", label: "Native preview", group: "Native", icon: <Icons.Zap />, disabled: true },
];
const SIMPLE: SelectOption[] = [
  { value: "runtime-21", label: "Runtime 21 · LTS" },
  { value: "runtime-17", label: "Runtime 17 · LTS" },
  { value: "native-image", label: "Native image" },
];

export const Default = () => (
  <div style={col}>
    <Select aria-label="Runtime" options={RUNTIMES} defaultValue="runtime-17" />
    <Select aria-label="Empty" placeholder="Choose a runtime" defaultValue="" options={SIMPLE} />
  </div>
);

export const Open = () => (
  <div style={{ ...col, minHeight: 280 }}>
    <Select aria-label="Runtime" open onOpenChange={noop} options={RUNTIMES} defaultValue="runtime-17" />
  </div>
);

export const SizesAndStates = () => (
  <div style={col}>
    <Select aria-label="Small" size="sm" options={SIMPLE} defaultValue="runtime-21" />
    <Select aria-label="Large" size="lg" options={SIMPLE} defaultValue="runtime-21" />
    <Select aria-label="Error" validation="error" options={SIMPLE} defaultValue="native-image" />
    <Select aria-label="Disabled" disabled options={SIMPLE} defaultValue="runtime-17" />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, minHeight: 280, background: "var(--color-hz-canvas)" }}>
      <Select aria-label="Runtime" open onOpenChange={noop} options={RUNTIMES} defaultValue="runtime-17" />
    </div>
  </HorizonProvider>
);
