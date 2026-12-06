import { useEffect, useRef, useState } from "react";
import { IconButton, Icons, Markdown, SegmentedControl, Spinner } from "@horizonloop/ui";
import type { Theme } from "@horizonloop/ui";
import { HorizonA2UISurface, useA2uiSurfaces } from "../../../packages/a2ui/src/index";
import { SurfaceBoundary } from "./Playground";
import { useScriptedAgent } from "./live/agent";
import { agentTiming, useOnScreen, usePageVisible, useReducedMotion } from "./live/hooks";
import type { Scenario } from "./live/scenario";
import { SCENARIOS } from "./live/scenarios";
import { Horizon } from "../shared/Atmosphere";

/* The /a2ui/ hook (design prototype): the same prompt answered twice, live. Both panes play one scripted agent: the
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
const CHUNK = 9;
const CHUNK_MS = 24;

/** `?cmp=<tab>` starts on a tab (design captures); `?label=a2ui` tries the other label. */
const params = new URLSearchParams(typeof location === "undefined" ? "" : location.search);
const START = Math.max(0, PAIRS.findIndex((p) => p.id === params.get("cmp")));
export const WITH_LABEL = params.get("label") === "a2ui" ? "With A2UI" : "With HorizonUI";

function Thinking() {
  return <p className="cmp-thinking"><Spinner size={14} />Thinking</p>;
}

/** One run of the agent from a tab: its own scripted agent, so picking a tab restarts it there. */
function Run({ startAt, paused, userPaused, reduced, theme, onPick, onTogglePause }: {
  startAt: number; paused: boolean; userPaused: boolean; reduced: boolean; theme: Theme;
  onPick: (index: number) => void; onTogglePause: () => void;
}) {
  const agent = useScriptedAgent(RUN_SCENARIOS, { startAt, paused, timing: agentTiming(reduced, TIMING) });
  const surfaces = useA2uiSurfaces(agent.processor);
  const pair = PAIRS.find((p) => p.scenario.id === agent.scenario.id)!;
  const [side, setSide] = useState<"without" | "with">("with");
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
    <div className="a2l-ask"><p className="a2l-bubble">{agent.typed}{agent.phase === "typing" && <span className="a2l-caret" aria-hidden="true" />}</p></div>
  );
  const resting = agent.phase === "live";
  return (
    <div className="cmp" data-side={side}>
      <div className="cmp-bar">
        <SegmentedControl aria-label="Kind of answer" value={pair.id} onValueChange={(v) => onPick(PAIRS.findIndex((p) => p.id === v))}
          options={PAIRS.map((p) => ({ value: p.id, label: p.label }))} />
        <span className="cmp-timer" data-resting={resting || undefined} data-paused={paused || undefined}>
          {/* The ring fills while the answer rests; a fresh element per answer restarts the fill. */}
          <svg key={`${agent.scenario.id}-${agent.played}-${agent.phase}`} className="cmp-ring-svg" viewBox="0 0 36 36" aria-hidden="true">
            <circle className="cmp-ring-track" cx="18" cy="18" r="16" />
            <circle className="cmp-ring" cx="18" cy="18" r="16" pathLength="100" style={{ animationDuration: `${TIMING.liveTicks * agentTiming(reduced, TIMING).tickMs!}ms` }} />
          </svg>
          <IconButton variant="ghost" size="sm" label={userPaused ? "Play" : "Pause"} icon={userPaused ? <Icons.Play /> : <Icons.Pause />} onClick={onTogglePause} />
        </span>
      </div>
      <div className="cmp-side">
        <SegmentedControl aria-label="Answer" size="sm" value={side} onValueChange={(v) => setSide(v as "without" | "with")}
          options={[{ value: "without", label: "Without" }, { value: "with", label: WITH_LABEL }]} />
      </div>
      <div className="cmp-stage">
        <section className="cmp-pane cmp-without" aria-label="Without: the plain Markdown answer">
          <p className="cmp-tag">Without</p>
          {prompt}
          {agent.phase === "thinking" && <Thinking />}
          {answering && <div className="cmp-answer cmp-md"><Markdown source={pair.markdown.slice(0, shown)} streaming={shown < pair.markdown.length} /></div>}
        </section>
        <section className="cmp-pane cmp-with" aria-label={`${WITH_LABEL}: the A2UI surface`}>
          <p className="cmp-tag cmp-tag-with">{WITH_LABEL}</p>
          {prompt}
          {agent.phase === "thinking" && <Thinking />}
          {answering && (
            <div className="cmp-answer a2l-answer">
              <p className="cmp-reply">{pair.scenario.reply}</p>
              <SurfaceBoundary>{surfaces.map((s) => <HorizonA2UISurface key={s.id} surface={s} theme={theme} className="a2l-surface" />)}</SurfaceBoundary>
            </div>
          )}
        </section>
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
