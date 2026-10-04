import { Badge, HorizonProvider, Icons } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: 16 } as const;
const TONES = ["neutral", "accent", "success", "warning", "danger", "info", "ai"] as const;
const LABEL: Record<(typeof TONES)[number], string> = {
  neutral: "Draft", accent: "New", success: "Passed", warning: "Flaky", danger: "Failed", info: "Queued", ai: "Apollo",
};

export const Soft = () => (
  <div style={row}>{TONES.map((t) => <Badge key={t} tone={t} variant="soft">{LABEL[t]}</Badge>)}</div>
);

export const Solid = () => (
  <div style={row}>{TONES.map((t) => <Badge key={t} tone={t} variant="solid">{LABEL[t]}</Badge>)}</div>
);

export const Outline = () => (
  <div style={row}>{TONES.map((t) => <Badge key={t} tone={t} variant="outline">{LABEL[t]}</Badge>)}</div>
);

export const SmallWithIcon = () => (
  <div style={row}>
    <Badge tone="success" size="sm" icon={<Icons.Check />}>Passed</Badge>
    <Badge tone="danger" size="sm" icon={<Icons.Circle />}>2 failing</Badge>
    <Badge tone="info" size="sm" icon={<Icons.GitBranch />}>main</Badge>
    <Badge tone="ai" size="sm" icon={<Icons.Sparkles />}>Apollo</Badge>
    <Badge tone="neutral" size="sm">v0.1.0</Badge>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: 16, background: "var(--color-hz-canvas)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{TONES.map((t) => <Badge key={t} tone={t} variant="soft">{LABEL[t]}</Badge>)}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{TONES.map((t) => <Badge key={t} tone={t} variant="solid">{LABEL[t]}</Badge>)}</div>
    </div>
  </HorizonProvider>
);
