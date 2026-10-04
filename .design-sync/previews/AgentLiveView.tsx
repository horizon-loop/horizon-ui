import { AgentLiveView, HorizonProvider, Skeleton } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 860 } as const;
const noop = () => {};

/* A neutral stand-in for the billing page Apollo is driving. */
const Frame = ({ url }: { url: string }) => (
  <div className="flex h-full min-h-60 flex-col overflow-hidden rounded-hz-card bg-hz-surface shadow-hz-2 ring-1 ring-hz-line">
    <div className="hz-hairline-b flex h-8 shrink-0 items-center gap-2 bg-hz-hover-2 px-3">
      <span className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-hz-line-strong" />)}</span>
      <span className="mx-auto flex h-5 w-3/5 items-center justify-center rounded-full bg-hz-well px-3 font-hz-mono text-hz-xs text-hz-fg-subtle shadow-hz-well">{url}</span>
    </div>
    <div className="flex flex-1 flex-col gap-3 p-4">
      <Skeleton width={150} height={14} />
      <div className="grid grid-cols-3 gap-3">{[0, 1, 2].map((i) => <Skeleton key={i} height={58} radius="card" />)}</div>
      <Skeleton lines={4} />
    </div>
  </div>
);

const WAIT_LOG = [
  { time: "10:42:07", text: "Opened Billing, then Plans" },
  { time: "10:42:11", text: "Read the current plan table" },
  { time: "10:42:19", text: "Selected the Pro plan row" },
  { time: "10:42:26", text: "Changed the price to $24 per seat" },
  { time: "10:42:31", text: "Waiting for approval to publish" },
];
const DONE_LOG = [
  { time: "10:42:07", text: "Opened Billing, then Plans" },
  { time: "10:42:19", text: "Selected the Pro plan row" },
  { time: "10:42:26", text: "Changed the seat limit to 25" },
  { time: "10:42:31", text: "Saved the draft" },
  { time: "10:42:40", text: "Published the plan change" },
];

export const Acting = () => (
  <HorizonProvider reducedMotion>
    <div style={box}><AgentLiveView onPause={noop} onStop={noop} onTakeOver={noop} /></div>
  </HorizonProvider>
);

export const WaitingForUser = () => (
  <HorizonProvider reducedMotion>
    <div style={box}>
      <AgentLiveView agentName="Apollo" state="waiting" task="Confirm the Pro plan price change" progress={70} log={WAIT_LOG} frame={<Frame url="billing.example.test/plans/pro" />} onPause={noop} onStop={noop} onTakeOver={noop} />
    </div>
  </HorizonProvider>
);

export const Done = () => (
  <HorizonProvider reducedMotion>
    <div style={box}>
      <AgentLiveView agentName="Apollo" state="done" task="Updated the billing dashboard" progress={100} log={DONE_LOG} frame={<Frame url="billing.example.test/plans" />} onTakeOver={noop} />
    </div>
  </HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...box, maxWidth: "none", background: "var(--color-hz-canvas)", paddingBottom: 40 }}>
      <div style={{ maxWidth: 828 }}><AgentLiveView onPause={noop} onStop={noop} onTakeOver={noop} /></div>
    </div>
  </HorizonProvider>
);
