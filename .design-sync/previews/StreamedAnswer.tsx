import { HorizonProvider, StreamedAnswer } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 600 } as const;

const ANSWER = `I moved the rate handling in **InvoiceService.kt** onto \`RateTable\`. \`post()\` now fails fast when a rate is missing instead of falling back to 1.0.

### What changed

- Removed the inline rate map and the \`defaultRate\` fallback
- \`post()\` calls \`rateTable.lookup(currency)\` and throws \`MissingRateException\`
- Added a test for the missing-rate path

\`\`\`kotlin
val rate = rateTable.lookup(invoice.currency)
    ?: throw MissingRateException(invoice.currency)
\`\`\``;

const SOURCES = [
  { id: "1", title: "RateTable.kt", url: "https://docs.example.com/billing/rate-table" },
  { id: "2", title: "InvoiceServiceTest.kt", url: "https://docs.example.com/billing/invoice-service-test" },
];
const FOLLOW_UPS = ["Run InvoiceServiceTest", "Show the diff", "Update the other call sites"];

export const Completed = () => (
  <HorizonProvider reducedMotion>
    <div style={box}><StreamedAnswer simulate={false} content={ANSWER} sources={SOURCES} followUps={FOLLOW_UPS} onFollowUp={() => {}} /></div>
  </HorizonProvider>
);

export const ShortWithCitations = () => (
  <HorizonProvider reducedMotion>
    <div style={box}>
      <StreamedAnswer
        simulate={false}
        content={"The ledger drift came from the `defaultRate` fallback: any invoice in a currency without a published rate was posted at **1.0**. Since the change, `post()` throws `MissingRateException` instead [1]. Both posting tests pass [2]."}
        sources={SOURCES}
      />
    </div>
  </HorizonProvider>
);

export const FollowUpsOnly = () => (
  <HorizonProvider reducedMotion>
    <div style={box}>
      <StreamedAnswer
        simulate={false}
        content="All 14 billing tests pass on rate-table-refactor. Want me to open the pull request or check the export job first?"
        followUps={["Open the pull request", "Check the export job"]}
        onFollowUp={() => {}}
      />
    </div>
  </HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...box, maxWidth: "none", background: "var(--color-hz-canvas)" }}>
      <div style={{ maxWidth: 568 }}><StreamedAnswer simulate={false} content={ANSWER} sources={SOURCES} followUps={FOLLOW_UPS} /></div>
    </div>
  </HorizonProvider>
);
