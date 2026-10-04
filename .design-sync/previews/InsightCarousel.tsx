import { HorizonProvider, InsightCarousel } from "@horizonloop/ui";
import type { Insight } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 860 } as const;

const BILLING: Insight[] = [
  { id: "p95", title: "Invoice API p95", value: "182 ms", delta: -11.2, tone: "success", series: [240, 232, 228, 215, 210, 204, 196, 190, 182], body: "RateTable cache hit rate is now 94%." },
  { id: "errors", title: "Missing-rate errors", value: "37", delta: 8.4, tone: "warning", series: [22, 25, 24, 28, 31, 30, 34, 37], body: "All from the new BRL feed." },
  { id: "coverage", title: "Billing test coverage", value: "81%", delta: 3.1, tone: "success", series: [74, 75, 75, 77, 78, 79, 80, 81], body: "Missing-rate and refund paths covered." },
  { id: "refunds", title: "Refund latency", value: "1.4 s", delta: -22.0, tone: "success", series: [2.1, 2.0, 1.9, 1.8, 1.7, 1.6, 1.5, 1.4], body: "Ledger reversals now batch per account." },
  { id: "drift", title: "Ledger drift", value: "$0.00", delta: 0, tone: "neutral", series: [4, 2, 1, 0, 0, 0, 0, 0], body: "No drift since the fail-fast change." },
  { id: "runs", title: "Apollo runs this week", value: "64", delta: 0, tone: "neutral", series: [9, 8, 10, 9, 9, 10, 9], body: "Steady since the RateTable refactor." },
];

export const PageOne = () => (<HorizonProvider reducedMotion><div style={box}><InsightCarousel /></div></HorizonProvider>);

export const PageTwo = () => (<HorizonProvider reducedMotion><div style={box}><InsightCarousel insights={BILLING} defaultPage={1} /></div></HorizonProvider>);

export const TwoPerPage = () => (
  <HorizonProvider reducedMotion><div style={{ ...box, maxWidth: 620 }}><InsightCarousel insights={BILLING} pageSize={2} /></div></HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...box, maxWidth: "none", paddingBottom: 32, background: "var(--color-hz-canvas)" }}>
      <div style={{ maxWidth: 828 }}><InsightCarousel /></div>
    </div>
  </HorizonProvider>
);
