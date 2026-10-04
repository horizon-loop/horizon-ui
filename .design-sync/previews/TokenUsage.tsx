import { HorizonProvider, TokenUsage } from "@horizonloop/ui";

const box = { padding: 16 } as const;
const HISTORY = [820, 940, 760, 1100, 1240, 980, 410, 360, 1180, 1320, 1450, 1210, 1560, 1420];

export const Today = () => (
  <HorizonProvider reducedMotion><div style={box}><TokenUsage /></div></HorizonProvider>
);

export const NearBudget = () => (
  <HorizonProvider reducedMotion>
    <div style={box}>
      <TokenUsage cost={42.5} budget={50} history={HISTORY} period="This week" input={4_800_000} output={610_000} cached={2_200_000} />
    </div>
  </HorizonProvider>
);

export const NoBudget = () => (
  <HorizonProvider reducedMotion>
    <div style={box}>
      <TokenUsage cost={7.86} currency="EUR" period="This session" input={412_000} output={58_000} cached={190_000} />
    </div>
  </HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...box, background: "var(--color-hz-canvas)", paddingBottom: 32 }}><TokenUsage /></div>
  </HorizonProvider>
);
