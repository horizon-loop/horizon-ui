import { HorizonProvider, Icons, Timeline } from "@horizonloop/ui";

const pad = { padding: 16, maxWidth: 420 } as const;

const DEPLOY = [
  { id: "checkout", title: "Checkout", time: "12:01:04", description: "Cloned main at 9f3c2a1", status: "done" as const },
  { id: "build", title: "Build", time: "12:01:19", description: "Compiled 214 modules", status: "done" as const },
  { id: "test", title: "Test", time: "12:02:41", description: "1,284 tests passed", status: "done" as const },
  { id: "deploy", title: "Deploy", time: "12:03:05", description: "Rolling out to 3 of 8 regions", status: "active" as const },
  { id: "smoke", title: "Smoke test", description: "Waiting for deploy", status: "pending" as const },
];

const AGENT_RUN = [
  { id: "a", title: "Plan", time: "09:12", description: "Apollo outlined 4 steps", status: "done" as const },
  { id: "b", title: "Edit files", time: "09:14", description: "Changed 6 files in InvoiceService.kt", status: "done" as const },
  { id: "c", title: "Run tests", time: "09:16", description: "2 failures in RateTableTest", status: "error" as const },
  { id: "d", title: "Review", status: "pending" as const },
];

export const DeployPipeline = () => <div style={pad}><Timeline items={DEPLOY} /></div>;

export const WithFailure = () => <div style={pad}><Timeline items={AGENT_RUN} /></div>;

export const CustomIcons = () => (
  <div style={pad}>
    <Timeline
      items={[
        { id: "1", title: "Branch created", time: "Mon 10:02", description: "release/2.4 from main", status: "done", icon: <Icons.GitBranch size={10} strokeWidth={2.4} className="text-hz-on-fill" /> },
        { id: "2", title: "Apollo review", time: "Mon 10:20", description: "3 suggestions, 1 accepted", status: "done", icon: <Icons.Sparkles size={10} strokeWidth={2.4} className="text-hz-on-fill" /> },
        { id: "3", title: "Merged", time: "Mon 11:45", description: "Squash-merged by Grace Hopper", status: "done", icon: <Icons.Check size={10} strokeWidth={2.4} className="text-hz-on-fill" /> },
      ]}
    />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, maxWidth: "none", background: "var(--color-hz-canvas)" }}>
      <Timeline items={AGENT_RUN} />
    </div>
  </HorizonProvider>
);
