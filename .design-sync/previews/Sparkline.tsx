import { HorizonProvider, Sparkline } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 20, padding: 16 } as const;
const cell = { display: "flex", flexDirection: "column", gap: 4 } as const;
const UP = [4, 6, 5, 8, 7, 9, 8, 11, 10, 9, 12, 14, 13, 12, 15, 14, 17, 16, 19, 21];
const DOWN = [22, 21, 23, 20, 19, 21, 18, 17, 18, 16, 15, 14];
const SPIKY = [3, 4, 3, 9, 4, 3, 5, 12, 4, 3, 4, 8, 3];

const L = ({ t }: { t: string }) => <span className="text-hz-xs text-hz-fg-subtle">{t}</span>;

export const Tones = () => (
  <div style={row}>
    <div style={cell}><L t="Requests" /><Sparkline data={UP} tone="accent" animate={false} /></div>
    <div style={cell}><L t="Uptime" /><Sparkline data={UP} tone="success" animate={false} /></div>
    <div style={cell}><L t="Errors" /><Sparkline data={SPIKY} tone="danger" animate={false} /></div>
    <div style={cell}><L t="Apollo runs" /><Sparkline data={UP} tone="ai" animate={false} /></div>
    <div style={cell}><L t="Queue" /><Sparkline data={DOWN} tone="neutral" animate={false} /></div>
  </div>
);

export const LineOnly = () => (
  <div style={row}>
    <Sparkline data={DOWN} tone="success" area={false} animate={false} />
    <Sparkline data={SPIKY} tone="danger" area={false} animate={false} />
    <Sparkline data={UP} tone="info" area={false} animate={false} />
  </div>
);

export const Sizes = () => (
  <div style={row}>
    <Sparkline data={UP} width={64} height={16} animate={false} />
    <Sparkline data={UP} animate={false} />
    <Sparkline data={UP} tone="ai" width={160} height={40} animate={false} />
  </div>
);

export const FillWidth = () => (
  <div style={{ padding: 16, width: 360 }}>
    <Sparkline data={UP} width="100%" height={40} tone="accent" />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)" }}>
      <Sparkline data={UP} tone="accent" animate={false} />
      <Sparkline data={UP} tone="success" animate={false} />
      <Sparkline data={SPIKY} tone="danger" area={false} animate={false} />
      <Sparkline data={UP} tone="ai" width={160} height={40} animate={false} />
    </div>
  </HorizonProvider>
);
