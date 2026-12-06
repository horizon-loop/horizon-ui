import { useEffect, useMemo, useRef, useState } from "react";
import { IconButton, Icons, Markdown, SegmentedControl } from "@horizonloop/ui";
import type { Theme } from "@horizonloop/ui";
import { STRICT_VALIDATION } from "@a2ui/web_core";
import type { ProcessableMessagePayload } from "@a2ui/web_core";
import { HorizonA2UISurface, createHorizonProcessor } from "../../../packages/a2ui/src/index";
import { SurfaceBoundary } from "./Playground";
import { surfaceMessages, useOnScreen, usePageVisible, useReducedMotion } from "./live/hooks";
import type { Scenario } from "./live/scenario";
import { SCENARIOS } from "./live/scenarios";
import { Horizon } from "../shared/Atmosphere";

/* The /a2ui/ hook (design prototype): the same prompt answered twice. Without: the plain Markdown the agent would write.
 * With HorizonUI: the A2UI surface it sends, drawn by @horizonloop/a2ui. Tabs on top pick the kind of answer; it
 * advances on its own until paused, off screen or under reduced motion. Every number on the left is in the scenario's
 * data on the right. */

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

const ADVANCE_MS = 8000;

/** A scenario's finished surface: all its messages at once through a strict processor. */
function Surface({ scenario, theme }: { scenario: Scenario; theme: Theme }) {
  const drawn = useMemo(() => {
    const processor = createHorizonProcessor(undefined, { validationConfig: STRICT_VALIDATION });
    processor.processMessages(surfaceMessages(scenario, `cmp-${scenario.id}`) as ProcessableMessagePayload);
    return [...processor.model.surfacesMap.values()];
  }, [scenario]);
  return <SurfaceBoundary>{drawn.map((s) => <HorizonA2UISurface key={s.id} surface={s} theme={theme} className="a2l-surface" />)}</SurfaceBoundary>;
}

/** `?cmp=<tab>` pins a tab and stops the autoplay (design captures); `?label=a2ui` tries the other label. */
const params = new URLSearchParams(typeof location === "undefined" ? "" : location.search);
const PINNED = PAIRS.find((p) => p.id === params.get("cmp"))?.id;
export const WITH_LABEL = params.get("label") === "a2ui" ? "With A2UI" : "With HorizonUI";

export function Compare({ theme }: { theme: Theme }) {
  const host = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState(PINNED ?? PAIRS[0].id);
  const [paused, setPaused] = useState(Boolean(PINNED));
  const [side, setSide] = useState<"without" | "with">("with");
  const onScreen = useOnScreen(host);
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const playing = !paused && onScreen && visible && !reduced;
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setTab((id) => PAIRS[(PAIRS.findIndex((p) => p.id === id) + 1) % PAIRS.length].id), ADVANCE_MS);
    return () => clearTimeout(t);
  }, [playing, tab]);
  const pair = PAIRS.find((p) => p.id === tab)!;
  return (
    <div ref={host} className="cmp-wrap">
      <Horizon />
      <div className="cmp" data-side={side}>
      <div className="cmp-bar">
        <SegmentedControl aria-label="Kind of answer" value={tab} onValueChange={(v) => { setTab(v); setPaused(true); }}
          options={PAIRS.map((p) => ({ value: p.id, label: p.label }))} />
        <IconButton variant="ghost" size="sm" label={paused ? "Play" : "Pause"} icon={paused ? <Icons.Play /> : <Icons.Pause />} onClick={() => setPaused((p) => !p)} />
      </div>
      <div className="cmp-side">
        <SegmentedControl aria-label="Answer" size="sm" value={side} onValueChange={(v) => setSide(v as "without" | "with")}
          options={[{ value: "without", label: "Without" }, { value: "with", label: WITH_LABEL }]} />
      </div>
      <div className="cmp-stage" key={pair.id}>
        <section className="cmp-pane cmp-without" aria-label="Without: the plain Markdown answer">
          <p className="cmp-tag">Without</p>
          <div className="a2l-ask"><p className="a2l-bubble">{pair.scenario.prompt}</p></div>
          <div className="cmp-answer cmp-md"><Markdown source={pair.markdown} /></div>
        </section>
        <section className="cmp-pane cmp-with" aria-label={`${WITH_LABEL}: the A2UI surface`}>
          <p className="cmp-tag cmp-tag-with">{WITH_LABEL}</p>
          <div className="a2l-ask"><p className="a2l-bubble">{pair.scenario.prompt}</p></div>
          <div className="cmp-answer">
            <p className="cmp-reply">{pair.scenario.reply}</p>
            <Surface scenario={pair.scenario} theme={theme} />
          </div>
        </section>
      </div>
      </div>
    </div>
  );
}
