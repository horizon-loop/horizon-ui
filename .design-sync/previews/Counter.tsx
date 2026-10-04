import { Counter, HorizonProvider, Icons } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: 16 } as const;
const item = { display: "inline-flex", alignItems: "center", gap: 6 } as const;

export const Tones = () => (
  <div style={row}>
    <Counter count={3} tone="neutral" />
    <Counter count={12} tone="accent" />
    <Counter count={7} tone="danger" />
  </div>
);

export const Overflow = () => (
  <div style={row}>
    <Counter count={9} />
    <Counter count={42} />
    <Counter count={250} />
    <Counter count={42} max={9} tone="accent" />
  </div>
);

export const InContext = () => (
  <div className="text-hz-md text-hz-fg" style={{ ...row, gap: 20 }}>
    <span style={item}><Icons.GitBranch /> Changes <Counter count={12} tone="accent" /></span>
    <span style={item}><Icons.Bell /> Problems <Counter count={4} tone="danger" /></span>
    <span style={item}><Icons.Play /> Runs <Counter count={2} /></span>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)" }}>
      <Counter count={3} />
      <Counter count={12} tone="accent" />
      <Counter count={7} tone="danger" />
      <Counter count={250} max={99} />
    </div>
  </HorizonProvider>
);
