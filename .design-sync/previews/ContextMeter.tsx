import { ContextMeter, HorizonProvider } from "@horizonloop/ui";

const box = { display: "flex", flexDirection: "column", gap: 20, padding: 16, maxWidth: 480 } as const;
const caption = "text-hz-xs text-hz-fg-subtle";

const WARN = [
  { label: "System", tokens: 6_000, tone: "cat-1" as const },
  { label: "Files", tokens: 88_000, tone: "cat-2" as const },
  { label: "Chat", tokens: 47_000, tone: "cat-3" as const },
  { label: "Tools", tokens: 13_000, tone: "cat-4" as const },
  { label: "Memory", tokens: 16_000, tone: "cat-5" as const },
];
const FULL = [
  { label: "System", tokens: 6_000, tone: "cat-1" as const },
  { label: "Files", tokens: 98_000, tone: "cat-2" as const },
  { label: "Chat", tokens: 52_000, tone: "cat-3" as const },
  { label: "Tools", tokens: 14_000, tone: "cat-4" as const },
  { label: "Memory", tokens: 12_000, tone: "cat-5" as const },
  { label: "Images", tokens: 12_000, tone: "cat-6" as const },
];

export const Default = () => (<div style={box}><ContextMeter /></div>);

export const Levels = () => (
  <div style={box}>
    <div className={caption}>85%: warning</div>
    <ContextMeter limit={200_000} used={170_000} breakdown={WARN} />
    <div className={caption}>97%: almost out of context</div>
    <ContextMeter limit={200_000} used={194_000} breakdown={FULL} />
  </div>
);

export const Compact = () => (
  <div style={{ ...box, flexDirection: "row", alignItems: "center", gap: 16 }}>
    <ContextMeter compact />
    <ContextMeter compact limit={200_000} used={170_000} />
    <ContextMeter compact limit={200_000} used={194_000} />
  </div>
);

export const CompactBreakdown = () => (
  <div style={{ ...box, paddingTop: 150 }}>
    <div><ContextMeter compact defaultOpen /></div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...box, maxWidth: "none", background: "var(--color-hz-canvas)" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 448 }}>
        <ContextMeter />
        <ContextMeter limit={200_000} used={194_000} breakdown={FULL} />
      </div>
    </div>
  </HorizonProvider>
);
