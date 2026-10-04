import { HorizonProvider, Icons, SegmentedControl } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12, padding: 16 } as const;
const OPTIONS = [{ value: "code", label: "Code" }, { value: "split", label: "Split" }, { value: "preview", label: "Preview" }];
const ICON_OPTIONS = [
  { value: "code", label: "Code", icon: <Icons.FileCode /> },
  { value: "split", label: "Split", icon: <Icons.PanelRight /> },
  { value: "preview", label: "Preview", icon: <Icons.Image /> },
];

export const Sizes = () => (
  <div style={col}>
    <SegmentedControl options={OPTIONS} size="sm" defaultValue="code" aria-label="View small" />
    <SegmentedControl options={OPTIONS} defaultValue="split" aria-label="View" />
    <SegmentedControl options={OPTIONS} size="lg" defaultValue="preview" aria-label="View large" />
  </div>
);

export const WithIcons = () => (
  <div style={col}>
    <SegmentedControl options={ICON_OPTIONS} defaultValue="code" aria-label="Editor mode" />
    <SegmentedControl
      aria-label="Range"
      defaultValue="7d"
      options={[{ value: "24h", label: "24h" }, { value: "7d", label: "7d" }, { value: "30d", label: "30d" }, { value: "90d", label: "90d", disabled: true }]}
    />
  </div>
);

export const States = () => (
  <div style={col}>
    <SegmentedControl options={OPTIONS} defaultValue="code" state="hover" aria-label="Hover" />
    <SegmentedControl options={OPTIONS} defaultValue="code" state="pressed" aria-label="Pressed" />
    <SegmentedControl options={OPTIONS} defaultValue="code" state="focused" aria-label="Focused" />
    <SegmentedControl options={OPTIONS} defaultValue="code" disabled aria-label="Disabled" />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <SegmentedControl options={OPTIONS} defaultValue="split" aria-label="View" />
      <SegmentedControl options={ICON_OPTIONS} defaultValue="code" aria-label="Editor mode" />
    </div>
  </HorizonProvider>
);
