import { HorizonProvider, ParameterPanel } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 440 } as const;

const REVIEW_FIELDS = [
  { id: "temperature", label: "Temperature", min: 0, max: 2, step: 0.05, value: 0.2, format: (v: number) => v.toFixed(2), hint: "Keep low for review comments." },
  { id: "max-files", label: "Files per pass", min: 1, max: 40, step: 1, value: 12, format: (v: number) => `${v} files` },
  { id: "budget", label: "Context budget", min: 8000, max: 200000, step: 1000, value: 64000, format: (v: number) => `${Math.round(v / 1000)}K tokens`, hint: "Apollo trims older context past this point." },
];
const REVIEW_OPTIONS = [
  { id: "tests", label: "Run tests before commenting", checked: true },
  { id: "nits", label: "Include style nits", checked: false },
];

export const Generation = () => (<div style={box}><ParameterPanel /></div>);

export const ReviewSettings = () => (
  <div style={box}>
    <ParameterPanel title="Review settings" fields={REVIEW_FIELDS} options={REVIEW_OPTIONS} onReset={() => {}} />
  </div>
);

export const SlidersOnly = () => (
  <div style={box}>
    <ParameterPanel title="Sampling" fields={REVIEW_FIELDS.slice(0, 2)} />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...box, maxWidth: "none", background: "var(--color-hz-canvas)", paddingBottom: 32 }}>
      <div style={{ maxWidth: 408 }}><ParameterPanel /></div>
    </div>
  </HorizonProvider>
);
