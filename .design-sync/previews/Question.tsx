import { HorizonProvider, Question } from "@horizonloop/ui";
import type { QuestionOption } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 752 } as const;
const phone = { padding: 16, width: 390 } as const;
const noop = () => {};

const PLATFORMS: QuestionOption[] = [
  { id: "web", label: "Web", recommended: true },
  { id: "android", label: "Android", recommended: true },
  { id: "ios", label: "iOS" },
  { id: "desktop", label: "Desktop" },
];
const FLAG: QuestionOption[] = [
  { id: "flag", label: "Behind a flag", description: "Roll out to 5 % first." },
  { id: "ship", label: "No flag, ship it", description: "One change, no cleanup later." },
];

export const OneAnswer = () => (
  <HorizonProvider><div style={box}><Question /></div></HorizonProvider>
);

export const SeveralAnswers = () => (
  <HorizonProvider>
    <div style={box}>
      <Question multiple title="Which platforms get the fix first?" description="Recommend web and Android: 80 % of checkouts. Pick any." options={PLATFORMS} defaultValue={["web", "android"]} onSubmit={noop} />
    </div>
  </HorizonProvider>
);

export const TellMeMore = () => (
  <HorizonProvider>
    <div style={box}>
      <Question
        title="Where should notes live?" description="Recommend SQLite: search stays fast past a few thousand notes."
        options={[{ id: "sqlite", label: "SQLite", recommended: true }, { id: "json", label: "JSON files" }]}
        allowMore defaultValue={["more"]} defaultMoreText="How much slower is search with JSON files at 5,000 notes?"
        morePlaceholder="What should the agent explain?" onSubmit={noop}
      />
    </div>
  </HorizonProvider>
);

export const SubmitLabel = () => (
  <HorizonProvider>
    <div style={box}>
      <Question title="Ship the fix behind a feature flag?" options={FLAG} defaultValue={["flag"]} allowMore submitLabel="Ship it" onSubmit={noop} />
    </div>
  </HorizonProvider>
);

export const Answered = () => (
  <HorizonProvider>
    <div style={box}>
      <Question title="Ship the fix behind a feature flag?" options={FLAG} value={["ship"]} status="answered" thread={[{ author: "You", text: "Ship it." }]} />
    </div>
  </HorizonProvider>
);

export const Sending = () => (
  <HorizonProvider reducedMotion>
    <div style={box}>
      <Question title="Ship the fix behind a feature flag?" options={FLAG} value={["flag"]} status="sending" />
    </div>
  </HorizonProvider>
);

export const Phone = () => (
  <HorizonProvider><div style={phone}><Question /></div></HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...box, maxWidth: "none", background: "var(--color-hz-canvas)" }}><div style={{ maxWidth: 720 }}><Question /></div></div>
  </HorizonProvider>
);
