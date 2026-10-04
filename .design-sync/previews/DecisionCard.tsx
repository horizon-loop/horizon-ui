import { DecisionCard, HorizonProvider } from "@horizonloop/ui";
import type { DecisionOption } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 640 } as const;
const noop = () => {};

const ROUNDING: DecisionOption[] = [
  {
    id: "bigdecimal", title: "Switch to BigDecimal", recommended: true, effort: "high",
    description: "Store amounts as BigDecimal with HALF_EVEN rounding at the ledger boundary.",
    pros: ["Exact for every currency", "Matches the finance export"], cons: ["Touches 14 call sites"],
  },
  {
    id: "cents", title: "Keep cents as Long", effort: "medium",
    description: "Convert to minor units once in RateTable and keep integer maths everywhere else.",
    pros: ["Fast and simple"], cons: ["Breaks for 3-decimal currencies"],
  },
  {
    id: "round", title: "Round on display only", effort: "low",
    description: "Leave the stored values alone and round in the invoice template.",
    pros: ["No schema change"], cons: ["Ledger totals still drift"],
  },
];

export const Recommended = () => (<div style={box}><DecisionCard onConfirm={noop} /></div>);

export const AnotherOptionSelected = () => (
  <div style={box}>
    <DecisionCard title="How should invoice amounts be rounded?" options={ROUNDING} defaultValue="cents" onConfirm={noop} />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...box, maxWidth: "none", paddingBottom: 32, background: "var(--color-hz-canvas)" }}>
      <div style={{ maxWidth: 608 }}><DecisionCard onConfirm={noop} /></div>
    </div>
  </HorizonProvider>
);
