import { Blueprint, HorizonProvider } from "@horizonloop/ui";
import type { BlueprintEdge, BlueprintFlow, BlueprintGroup, BlueprintNode } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 816 } as const;
const phone = { padding: 16, width: 390 } as const;
const noop = () => {};

const GROUPS: BlueprintGroup[] = [{ id: "ci", label: "CI runner" }, { id: "cloud", label: "Cloud" }];
const NODES: BlueprintNode[] = [
  { id: "push", label: "Git push", detail: "main", kind: "external" },
  { id: "agent", label: "Review agent", detail: "reads the diff", kind: "agent", group: "ci" },
  { id: "tests", label: "Test suite", detail: "./build test", kind: "function", group: "ci" },
  { id: "queue", label: "Deploy queue", detail: "FIFO", kind: "stream", group: "cloud" },
  { id: "db", label: "Releases", detail: "Postgres", kind: "store", group: "cloud" },
];
const EDGES: BlueprintEdge[] = [
  { from: "push", to: "agent", label: "webhook", kind: "async" },
  { from: "agent", to: "tests", label: "run" },
  { from: "tests", to: "queue", label: "enqueue" },
  { from: "queue", to: "db", label: "record", kind: "dependency" },
];
const FLOWS: BlueprintFlow[] = [{
  id: "release", label: "Ship a release",
  steps: [
    { from: "push", to: "agent", text: "A push wakes the review agent." },
    { from: "agent", to: "tests", text: "The agent runs the tests on the change." },
    { from: "tests", to: "queue", text: "A green run queues the deploy." },
  ],
}];

export const Wide = () => (
  <HorizonProvider reducedMotion><div style={box}><Blueprint /></div></HorizonProvider>
);

export const GroupOpened = () => (
  <HorizonProvider reducedMotion><div style={box}><Blueprint defaultLevel="client" /></div></HorizonProvider>
);

export const PhoneOneLevel = () => (
  <HorizonProvider reducedMotion><div style={phone}><Blueprint defaultLevel="client" /></div></HorizonProvider>
);

export const YourOwnDiagram = () => (
  <HorizonProvider reducedMotion>
    <div style={box}>
      <Blueprint title="From push to release" nodes={NODES} groups={GROUPS} edges={EDGES} flows={FLOWS} defaultStep={1} height={300} onNodeClick={noop} />
    </div>
  </HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...box, maxWidth: "none", background: "var(--color-hz-canvas)" }}><div style={{ maxWidth: 784 }}><Blueprint /></div></div>
  </HorizonProvider>
);
