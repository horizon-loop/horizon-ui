import { HorizonProvider, WorkflowGraph } from "@horizonloop/ui";

const box = { padding: 16 } as const;

const KIND_NODES = [
  { id: "t", label: "Nightly schedule", kind: "trigger" as const, status: "done" as const, detail: "02:00 UTC" },
  { id: "a", label: "Triage agent", kind: "agent" as const, status: "done" as const, detail: "Grouped 14 failures" },
  { id: "x", label: "Run test suite", kind: "tool" as const, status: "running" as const, detail: "./build test" },
  { id: "c", label: "Any failures?", kind: "condition" as const },
  { id: "e", label: "Open issue", kind: "output" as const, status: "error" as const, detail: "Tracker unreachable" },
  { id: "o", label: "Post summary", kind: "output" as const },
];
const KIND_EDGES = [{ from: "t", to: "a" }, { from: "a", to: "x" }, { from: "x", to: "c" }, { from: "c", to: "e", label: "yes" }, { from: "c", to: "o", label: "no" }];
const LONG_NODES = [
  { id: "a", label: "Fetch changes", kind: "tool" as const, status: "done" as const },
  { id: "b", label: "Review agent", kind: "agent" as const, status: "done" as const },
  { id: "c", label: "Apply fixes", kind: "agent" as const, status: "running" as const, detail: "2 of 5 files" },
  { id: "d", label: "Publish", kind: "output" as const },
];
const H_NODES = [
  { id: "pr", label: "PR opened", kind: "trigger" as const, status: "done" as const, detail: "billing/rate-table" },
  { id: "review", label: "Review agent", kind: "agent" as const, status: "running" as const, detail: "Reading 6 files" },
  { id: "approve", label: "Approve", kind: "output" as const, detail: "Squash into main" },
  { id: "changes", label: "Request changes", kind: "output" as const, detail: "Comment on PR" },
];
const H_EDGES = [{ from: "pr", to: "review" }, { from: "review", to: "approve", label: "clean" }, { from: "review", to: "changes", label: "issues" }];
const LONG_EDGES = [{ from: "a", to: "b" }, { from: "b", to: "c" }, { from: "c", to: "d" }, { from: "a", to: "d", label: "no changes" }];

export const Vertical = () => (
  <HorizonProvider reducedMotion><div style={box}><WorkflowGraph /></div></HorizonProvider>
);

export const Horizontal = () => (
  <HorizonProvider reducedMotion><div style={{ padding: "16px 0" }}><WorkflowGraph direction="horizontal" nodes={H_NODES} edges={H_EDGES} /></div></HorizonProvider>
);

export const EveryKindAndStatus = () => (
  <HorizonProvider reducedMotion><div style={box}><WorkflowGraph nodes={KIND_NODES} edges={KIND_EDGES} onNodeClick={() => {}} /></div></HorizonProvider>
);

export const SkipLane = () => (
  <HorizonProvider reducedMotion><div style={box}><WorkflowGraph nodes={LONG_NODES} edges={LONG_EDGES} /></div></HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...box, background: "var(--color-hz-canvas)" }}><WorkflowGraph /></div>
  </HorizonProvider>
);
