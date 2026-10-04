import { HorizonProvider, Markdown } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 560 } as const;

const ANSWER = `### Rate lookup moved

I moved the rate handling in **InvoiceService.kt** onto \`RateTable\`, so a missing currency now fails fast instead of defaulting to *zero*.

- \`RateTable.lookup\` returns the rate or throws \`MissingRateException\`
- \`InvoiceService.post\` no longer keeps its own fallback
- Two tests cover the missing-rate path

> The ledger is untouched until the billing tests pass.`;

export const Answer = () => (<div style={box}><Markdown source={ANSWER} /></div>);

export const CodeAndSteps = () => (
  <div style={box}>
    <Markdown source={"1. Extract the rate lookup\n2. Delete the fallback\n3. Run the billing tests\n\n```kotlin\nval rate = rates.lookup(currency)\n    ?: throw MissingRateException(currency)\n```"} />
  </div>
);

export const Table = () => (
  <div style={box}>
    <Markdown source={"| File | Added | Removed |\n| --- | --- | --- |\n| InvoiceService.kt | 12 | 18 |\n| RateTable.kt | 9 | 2 |\n| RateTableTest.kt | 31 | 0 |\n\nSee the [billing guide](https://example.com/billing) for the rollout plan."} />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...box, background: "var(--color-hz-canvas)" }}><Markdown source={ANSWER} /></div>
  </HorizonProvider>
);
