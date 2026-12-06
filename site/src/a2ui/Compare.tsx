import { useEffect, useRef, useState } from "react";
import { AgentStatus, IconButton, Icons, Markdown, SegmentedControl, Spinner } from "@horizonloop/ui";
import type { Theme } from "@horizonloop/ui";
import { HorizonA2UISurface, useA2uiSurfaces } from "../../../packages/a2ui/src/index";
import { SurfaceBoundary } from "./Playground";
import { useScriptedAgent } from "./live/agent";
import { agentTiming, currentLog, useOnScreen, usePageVisible, useReducedMotion } from "./live/hooks";
import type { Scenario } from "./live/scenario";
import { SCENARIOS } from "./live/scenarios";
import { Horizon } from "../shared/Atmosphere";

/* The /a2ui/ hook: the same prompt answered twice, live. Both panes play one scripted agent: the
 * prompt is typed, the agent thinks, then the left pane streams the plain Markdown it would write while the right pane
 * streams the A2UI surface it sends, drawn by @horizonloop/a2ui message by message, then stays live. A ring around the
 * pause key fills while the answer rests; when it closes, the next tab starts. Every number on the left is in the
 * scenario's data on the right. */

interface Pair { id: string; label: string; scenario: Scenario; markdown: string }

const byId = (id: string) => SCENARIOS.find((s) => s.id === id)!;

const PAIRS: Pair[] = [
  {
    id: "approval", label: "Approval", scenario: byId("prod-deploy-approval"),
    markdown: `Staging is green. I need your go-ahead before I deploy.

**Smoke tests on staging:** 38 passed, 0 failed (48.2 s).

**Canary first:** 5% of traffic for 10 minutes, then everyone. It rolls back on its own if errors pass 1%.

**Deploy checkout-api v2.14.1?** Roll out checkout-api v2.14.1 to production, canary first. Risk: high.

\`\`\`
hz deploy checkout-api@2.14.1 --canary 5
\`\`\`

Reply **allow once**, **always allow** or **deny**.`,
  },
  {
    id: "dashboard", label: "Dashboard", scenario: byId("api-health"),
    markdown: `Healthy. Latency dropped after this morning's deploy.

- Requests today: 1.28M (+6.2%)
- p95 latency: 184 ms (−12.4%)
- Error rate: 0.04% (−31%)
- Uptime, 30 days: 99.99%
- Requests per minute, last hour: 271/s (+8.3%)

**Latency down after deploy.** p95 fell from 210 to 184 ms when the connection pool fix went out at 09:40.

**Search is the busiest route.** /v2/search took 38% of requests, up from 34% last week.

**One noisy client.** Key ak_7f2 hits the rate limit 4,100 times an hour. Worth an email.`,
  },
  {
    id: "plan", label: "Plan", scenario: byId("react-upgrade-plan"),
    markdown: `Here is the plan. I'm working through it now: 20% done, updating dependencies.

1. Bump react and react-dom to 19.3 (done)
2. Run the codemods (in progress): remove the forwardRef wrappers (41), then move defaultProps to defaults (12)
3. Fix type errors
4. Run the test suite
5. Open a pull request

Running \`npx codemod react/19/remove-forward-ref\` on \`src/\`.`,
  },
  {
    id: "run", label: "Agent run", scenario: byId("release-pipeline"),
    markdown: `Release 3.8 is building. I'll stop if a gate fails.

**Release 3.8** (v3.8.0 · 9f2c1ab), 18% done:

1. Build: in progress, 4 targets
2. Test
3. Staging
4. Ship

The pipeline: **Tag v3.8.0** (done) → **Build & test** on GitHub Actions (running) → **Error budget ok?** → if yes, **Publish** to npm and Homebrew.`,
  },
  {
    id: "review", label: "Code review", scenario: byId("rename-diff"),
    markdown: `Done in two files. Review the hunks before I apply them.

Type, constructor and the one call site. The database column stays \`user_id\`; the mapper renames it.

**billing/invoice.ts** (+3 −3)

\`\`\`diff
@@ -12,7 +12,7 @@ export interface Invoice
   id: string;
-  userId: string;
+  accountId: string;
   total: Money;
@@ -40,6 +40,6 @@ export function draft(
-export function draft(userId: Id) {
-  return { id: uid(), userId };
+export function draft(accountId: Id) {
+  return { id: uid(), accountId };
 }
\`\`\`

**billing/charge.ts** (+2 −2)

\`\`\`diff
@@ -8,8 +8,8 @@ async function charge(
-  const card = cards.of(inv.userId);
+  const card = cards.of(inv.accountId);
-  log.info({ user: inv.userId });
+  log.info({ account: inv.accountId });
\`\`\`

Reply **apply** to write them, or tell me which hunks to drop.`,
  },
];

/** How long an answer rests, live, before the next tab: the ring around the pause key fills over this. */
const TIMING = { liveTicks: 8, tickMs: 1000 };
const RUN_SCENARIOS = PAIRS.map((p) => p.scenario);
/** Markdown characters per streamed chunk, and the pause between chunks. */
const CHUNK = 4;
const CHUNK_MS = 30;

/** `?cmp=<tab>` starts on a tab, for links to one answer. */
const params = new URLSearchParams(typeof location === "undefined" ? "" : location.search);
const START = Math.max(0, PAIRS.findIndex((p) => p.id === params.get("cmp")));
const WITH_LABEL = "With HorizonUI";

/** The agent's state and what it is doing, per pane: the Markdown side writes text, the HorizonUI side streams A2UI. */
const STATE = { typing: "idle", thinking: "thinking", streaming: "acting", live: "done" } as const;
const DETAIL = {
  without: { typing: "Reading the prompt", thinking: "Writing an answer", streaming: "Streaming Markdown", live: "Plain text" },
  with: { typing: "Reading the prompt", thinking: "Planning the surface", streaming: "Streaming A2UI", live: "Live data" },
} as const;

/** Keeps a pane's body pinned to its end while the agent writes into it, as the agents-at-work windows do. */
function useFollow(key: unknown, reduced: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [key, reduced]);
  return ref;
}

/** One run of the agent from a tab: its own scripted agent, so picking a tab restarts it there. */
function Run({ startAt, paused, userPaused, reduced, theme, onPick, onTogglePause }: {
  startAt: number; paused: boolean; userPaused: boolean; reduced: boolean; theme: Theme;
  onPick: (index: number) => void; onTogglePause: () => void;
}) {
  const agent = useScriptedAgent(RUN_SCENARIOS, { startAt, paused, timing: agentTiming(reduced, TIMING) });
  const surfaces = useA2uiSurfaces(agent.processor);
  const at = PAIRS.findIndex((p) => p.scenario.id === agent.scenario.id);
  const pair = PAIRS[at];
  const answering = agent.phase === "streaming" || agent.phase === "live";
  // The Markdown streams in chunks once the agent answers; under reduced motion it arrives whole.
  const [shown, setShown] = useState(0);
  useEffect(() => setShown(0), [agent.processor]);
  useEffect(() => {
    if (!answering || paused || shown >= pair.markdown.length) return;
    if (reduced) { setShown(pair.markdown.length); return; }
    const t = setTimeout(() => setShown((n) => Math.min(pair.markdown.length, n + CHUNK)), CHUNK_MS);
    return () => clearTimeout(t);
  }, [answering, paused, shown, pair, reduced]);
  const prompt = (
    <div className="a2l-winask"><div className="a2l-ask"><span className="a2l-bubble">{agent.typed}{agent.phase === "typing" && <span className="a2l-caret" aria-hidden="true" />}</span></div></div>
  );
  const resting = agent.phase === "live";
  const log = currentLog(agent);
  const last = log[log.length - 1];
  const leftBody = useFollow(`${agent.phase}-${shown}`, reduced);
  const rightBody = useFollow(`${agent.phase}-${log.length}`, reduced);
  return (
    <div className="cmp">
      <div className="cmp-bar">
        <SegmentedControl className="cmp-tabs" aria-label="Kind of answer" value={pair.id} onValueChange={(v) => onPick(PAIRS.findIndex((p) => p.id === v))}
          options={PAIRS.map((p) => ({ value: p.id, label: p.label }))} />
        {/* Phones: no room for five tabs, so one answer at a time with previous and next. */}
        <span className="cmp-step">
          <IconButton variant="ghost" size="sm" label="Previous answer" icon={<Icons.ChevronLeft />} onClick={() => onPick((at + PAIRS.length - 1) % PAIRS.length)} />
          <span className="cmp-step-label" aria-live="polite"><b>{pair.label}</b><span className="mono">{at + 1} / {PAIRS.length}</span></span>
          <IconButton variant="ghost" size="sm" label="Next answer" icon={<Icons.ChevronRight />} onClick={() => onPick((at + 1) % PAIRS.length)} />
        </span>
        <span className="cmp-timer" data-resting={resting || undefined} data-paused={paused || undefined}>
          {/* The ring fills while the answer rests; a fresh element per answer restarts the fill. */}
          <svg key={`${agent.scenario.id}-${agent.played}-${agent.phase}`} className="cmp-ring-svg" viewBox="0 0 36 36" aria-hidden="true">
            <circle className="cmp-ring-track" cx="18" cy="18" r="16" />
            <circle className="cmp-ring" cx="18" cy="18" r="16" pathLength="100" style={{ animationDuration: `${TIMING.liveTicks * agentTiming(reduced, TIMING).tickMs!}ms` }} />
          </svg>
          <IconButton variant="ghost" size="sm" label={userPaused ? "Play" : "Pause"} icon={userPaused ? <Icons.Play /> : <Icons.Pause />} onClick={onTogglePause} />
        </span>
      </div>
      <div className="cmp-stage">
        <article className="a2l-win cmp-pane cmp-without" data-phase={agent.phase === "streaming" || (answering && shown < pair.markdown.length) ? "streaming" : agent.phase} aria-label="Without: the plain Markdown answer">
          <header className="a2l-winhead">
            <AgentStatus compact name="Apollo" model="apollo-deep" state={STATE[agent.phase]} detail={DETAIL.without[agent.phase]} className="a2l-status" />
            <span className="a2l-wintag">Without</span>
          </header>
          {prompt}
          <div ref={leftBody} className="a2l-winbody">
            {agent.phase === "thinking" && <div className="a2l-think"><Spinner size={12} tone="ai" />Apollo is writing an answer</div>}
            {answering && <div className="cmp-md"><Markdown source={pair.markdown.slice(0, shown)} streaming={shown < pair.markdown.length} /></div>}
          </div>
          <footer className="a2l-winfoot mono">
            {answering ? <><b data-kind="markdown">Markdown</b><span>{shown} of {pair.markdown.length} characters</span></> : <span>{paused ? "Paused" : "Waiting for the prompt"}</span>}
          </footer>
        </article>
        <article className="a2l-win cmp-pane cmp-with" data-phase={agent.phase} aria-label={`${WITH_LABEL}: the A2UI surface`}>
          <header className="a2l-winhead">
            <AgentStatus compact name="Apollo" model="apollo-deep" state={STATE[agent.phase]} detail={DETAIL.with[agent.phase]} className="a2l-status" />
            <span className="a2l-wintag cmp-wintag-with">{WITH_LABEL}</span>
          </header>
          {prompt}
          <div ref={rightBody} className="a2l-winbody">
            {agent.phase === "thinking" && <div className="a2l-think"><Spinner size={12} tone="ai" />Apollo is planning the surface</div>}
            {answering && (
              <div className="a2l-answer">
                <Markdown source={pair.scenario.reply} className="a2l-reply" />
                <span className="a2l-tag"><Icons.Sparkles aria-hidden="true" />A2UI · {pair.scenario.kind}</span>
                <SurfaceBoundary>{surfaces.map((s) => <HorizonA2UISurface key={s.id} surface={s} theme={theme} className="a2l-surface" />)}</SurfaceBoundary>
              </div>
            )}
          </div>
          <footer className="a2l-winfoot mono">
            {last ? <><b data-kind={last.kind}>{last.kind}</b><span>#{last.n} · {last.json.length} B</span></> : <span>{paused ? "Paused" : "Waiting for the prompt"}</span>}
          </footer>
        </article>
      </div>
    </div>
  );
}

export function Compare({ theme }: { theme: Theme }) {
  const host = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState({ start: START, serial: 0 });
  const [userPaused, setUserPaused] = useState(false);
  const onScreen = useOnScreen(host);
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  return (
    <div ref={host} className="cmp-wrap">
      <Horizon />
      <Run key={`${run.start}-${run.serial}`} startAt={run.start} paused={userPaused || !onScreen || !visible} userPaused={userPaused}
        reduced={reduced} theme={theme} onPick={(i) => setRun((r) => ({ start: i, serial: r.serial + 1 }))} onTogglePause={() => setUserPaused((p) => !p)} />
    </div>
  );
}
