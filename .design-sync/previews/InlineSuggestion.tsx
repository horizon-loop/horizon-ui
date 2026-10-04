import { HorizonProvider, InlineSuggestion, highlight } from "@horizonloop/ui";
import type { CodeLine } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 620 } as const;
const noop = () => {};
const kt = (text: string): CodeLine => highlight(text, "kotlin")[0] ?? { tokens: [] };

const BEFORE = [
  kt("    fun refund(receipt: Receipt): Receipt {"),
  kt("        val entry = ledger.find(receipt.id)"),
  kt("            ?: throw MissingEntryException(receipt.id)"),
];
const SUGGESTION = [
  kt("        val reversal = ledger.reverse(entry)"),
  kt("        return Receipt(receipt.id, reversal.amount)"),
  kt("    }"),
];

export const Pending = () => (
  <HorizonProvider reducedMotion>
    <div style={box}><InlineSuggestion onAccept={noop} onReject={noop} onNext={noop} /></div>
  </HorizonProvider>
);

export const SingleSuggestion = () => (
  <HorizonProvider reducedMotion>
    <div style={box}><InlineSuggestion before={BEFORE} suggestion={SUGGESTION} total={1} onAccept={noop} onReject={noop} /></div>
  </HorizonProvider>
);

export const SecondOfThree = () => (
  <HorizonProvider reducedMotion>
    <div style={box}><InlineSuggestion before={BEFORE} suggestion={SUGGESTION} index={2} total={3} onAccept={noop} onReject={noop} onNext={noop} /></div>
  </HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...box, maxWidth: "none", paddingBottom: 32, background: "var(--color-hz-canvas)" }}>
      <div style={{ maxWidth: 588 }}><InlineSuggestion onAccept={noop} onReject={noop} onNext={noop} /></div>
    </div>
  </HorizonProvider>
);
