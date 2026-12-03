import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { highlight, SYNTAX_CLASS } from "../../lib/highlight";
import { STEP_STATUS_TEXT } from "../../lib/stepStatus";
import { useControllable } from "../../lib/useControllable";
import { useStream } from "../../lib/useStream";
import * as Icons from "../../icons/index";
import { Spinner } from "../actions/Spinner";
import { VisuallyHidden } from "../foundations/VisuallyHidden";
import { Caret } from "./Caret";
import { DEMO_REASONING, DEMO_SOURCES, DEMO_THOUGHT_CODE, DEMO_THOUGHT_STEPS } from "./fixtures";
import { useMotionReduced } from "../../lib/useMotionReduced";
import { SourceChip } from "./SourceChip";
import { isDemo } from "../../lib/demo";

export interface ThoughtStep { id: string; label: string; detail?: string; status: "pending" | "active" | "done" }
export interface ThoughtSource { title: string; url?: string; favicon?: ReactNode }
export interface ThoughtTraceProps {
  /** `steps`: a status list. `reasoning`: streamed prose. `search`: source chips. `coding`: a mini code box that types in. Default `steps`. */
  variant?: "steps" | "reasoning" | "search" | "coding";
  steps?: ThoughtStep[];
  reasoning?: string;
  sources?: ThoughtSource[];
  /** The code shown by the `coding` variant. */
  code?: string;
  /** Marks the trace as settled (header reads "Thought for 8s"). For `steps`, all steps done also settles it. */
  elapsedMs?: number;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Plays the trace itself: steps advance every ~900ms, then `onSettled` fires. Default true only with zero props. Instant under reduced motion. */
  simulate?: boolean;
  onSettled?: () => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const STEP_MS = 900;
const SOURCE_MS = 700;
const CHAR_MS = 8; // 2 chars per 16ms tick

function formatElapsed(ms: number) {
  const s = Math.max(1, Math.round(ms / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

/** A counter that climbs from 0 to `total`, one per `ms`; the interval clears on unmount and when it arrives.
 *  Progress belongs to one (total, ms, key) so replacing the content with the same count restarts the climb, and a change restarts it in the same render (no stale "settled" frame). */
function useCursor(total: number, ms: number, enabled: boolean, key: string): number {
  const [state, setState] = useState({ total, ms, key, cursor: 0 });
  useEffect(() => {
    if (!enabled) return;
    setState({ total, ms, key, cursor: 0 });
    let n = 0;
    const id = setInterval(() => {
      n += 1;
      setState({ total, ms, key, cursor: n });
      if (n >= total) clearInterval(id);
    }, ms);
    return () => clearInterval(id);
  }, [total, ms, key, enabled]);
  if (!enabled) return total;
  return state.total === total && state.ms === ms && state.key === key ? state.cursor : 0;
}

const STEP_ICON_SLOT = "flex size-4 shrink-0 items-center justify-center";

/** The agent's visible working: a collapsible trace with a live header and one of four bodies.
 *
 * @example
 * ```tsx
 * const STEPS_LIVE = [
 *   { id: "read", label: "Reading InvoiceService.kt", detail: "214 lines, one hard-coded rate map", status: "done" as const },
 *   { id: "find", label: "Finding RateTable usages", detail: "3 call sites in billing/", status: "done" as const },
 *   { id: "plan", label: "Planning the edit", detail: "Replace the rate map with RateTable.lookup", status: "active" as const },
 *   { id: "tests", label: "Choosing tests to run", status: "pending" as const },
 * ];
 *
 * <ThoughtTrace simulate={false} steps={STEPS_LIVE} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/thought-trace.md}
 */
export function ThoughtTrace(props: ThoughtTraceProps) {
  const demo = isDemo(props, ["variant", "defaultCollapsed"]);
  const {
    variant = "steps", steps, reasoning, sources, code, elapsedMs, collapsed, defaultCollapsed = false, onCollapsedChange,
    simulate, onSettled, className, ref,
  } = props;
  const sim = simulate ?? demo;
  const reduced = useMotionReduced();
  const animate = sim && !reduced;
  const stepList = steps ?? (demo ? DEMO_THOUGHT_STEPS : []);
  const sourceList = sources ?? (demo ? DEMO_SOURCES : []);
  const text = variant === "coding" ? (code ?? (demo ? DEMO_THOUGHT_CODE : "")) : (reasoning ?? (demo ? DEMO_REASONING : ""));
  const [isCollapsed, setCollapsed] = useControllable<boolean>({ value: collapsed, defaultValue: defaultCollapsed, onChange: onCollapsedChange });
  const bodyId = useId();

  const textual = variant === "reasoning" || variant === "coding";
  const stream = useStream({ text, enabled: animate && textual, charsPerTick: 2 });
  const total = variant === "search" ? sourceList.length : stepList.length;
  const items = variant === "search" ? sourceList.map((x) => `${x.title}|${x.url ?? ""}`) : stepList.map((x) => x.id);
  const cursor = useCursor(total, variant === "search" ? SOURCE_MS : STEP_MS, animate && !textual, items.join("\n"));

  let settled: boolean;
  let simElapsed: number;
  if (sim) {
    settled = !animate || (textual ? stream.done : cursor >= total);
    simElapsed = textual ? text.length * CHAR_MS : total * (variant === "search" ? SOURCE_MS : STEP_MS);
  } else {
    settled = variant === "steps" ? stepList.every((s) => s.status === "done") : elapsedMs !== undefined;
    simElapsed = 0;
  }
  const shownElapsed = elapsedMs ?? (sim ? simElapsed : undefined);

  // onSettled fires once per settled content; new steps, sources or text start a new run.
  const contentKey = `${variant}|${stepList.map((x) => x.id).join(",")}|${sourceList.length}|${text}`;
  const settledFor = useRef<string | null>(null);
  const onSettledRef = useRef(onSettled);
  onSettledRef.current = onSettled;
  useEffect(() => {
    if (!settled) { settledFor.current = null; return; }
    if (sim && settledFor.current !== contentKey) { settledFor.current = contentKey; onSettledRef.current?.(); }
  }, [sim, settled, contentKey]);

  // Per-step status: derived from the cursor while simulating, otherwise as given.
  const statusOf = (s: ThoughtStep, i: number): ThoughtStep["status"] => (animate ? (i < cursor ? "done" : i === cursor ? "active" : "pending") : sim ? "done" : s.status);
  const visibleSteps = animate ? stepList.slice(0, Math.min(cursor + 1, stepList.length)) : stepList;
  const visibleSources = animate ? sourceList.slice(0, cursor) : sourceList;
  const reasoningText = textual && sim ? stream.shown : text;
  const typing = !settled && textual;
  const bodyShown = !isCollapsed || variant === "reasoning";

  const label = settled ? (shownElapsed !== undefined ? `Thought for ${formatElapsed(shownElapsed)}` : "Thought") : "Thinking…";

  // One polite announcement when the trace settles after having been busy.
  const wasBusy = useRef(false);
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    if (!settled) wasBusy.current = true;
    else if (wasBusy.current) { wasBusy.current = false; setAnnouncement("Finished thinking"); }
  }, [settled]);

  return (
    <div ref={ref} aria-busy={!settled} className={cn("flex flex-col gap-2 text-hz-base", className)}>
      <button
        type="button"
        aria-expanded={!isCollapsed}
        aria-controls={bodyShown ? bodyId : undefined}
        onClick={() => setCollapsed(!isCollapsed)}
        className="group flex h-7 w-fit items-center gap-1.5 rounded-hz-control pr-1.5 text-left hz-focus-ring hz-transition"
      >
        <Icons.Sparkle aria-hidden="true" className={cn("size-4 shrink-0 text-hz-ai-2", !settled && "hz-animate-spin [animation-duration:3s]")} />
        <span className={cn("font-medium", settled ? "text-hz-fg-muted" : "hz-ai-shimmer")}>{label}</span>
        <Icons.ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 text-hz-fg-subtle hz-transition", !isCollapsed && "rotate-180")} />
      </button>
      <span role="status" className="sr-only">{announcement}</span>
      {bodyShown && (
      <div id={bodyId} className={cn("flex flex-col gap-2", variant !== "steps" && "pl-1.5")}>
        {variant === "steps" && (
          <ol className="ml-1.5 flex flex-col gap-2.5 border-l border-hz-line-strong pl-4">
            {visibleSteps.map((s, i) => {
              const status = statusOf(s, i);
              return (
                <li key={s.id} data-status={status} className="hz-animate-slide-up flex items-start gap-2">
                  <span aria-hidden="true" className={STEP_ICON_SLOT}>
                    {status === "active" ? <Spinner tone="ai" size={14} /> : status === "done" ? <Icons.Check className="size-4 text-hz-success" /> : <span className="size-1.5 rounded-full bg-hz-fg-subtle" />}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className={status === "active" ? "hz-ai-shimmer" : status === "done" ? "text-hz-fg" : "text-hz-fg-muted"}>
                      <VisuallyHidden>{STEP_STATUS_TEXT[status]}: </VisuallyHidden>
                      {s.label}
                    </span>
                    {s.detail && <span className="text-hz-sm text-hz-fg-muted">{s.detail}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        {variant === "reasoning" && (
          <p className={cn("text-hz-md italic text-hz-fg-muted", isCollapsed && "line-clamp-4")}>
            {typing ? <span className="hz-stream-tail">{reasoningText}</span> : reasoningText}
            {typing && <Caret idle={reasoningText === ""} />}
          </p>
        )}
        {variant === "search" && (
          <div className="flex flex-col gap-2">
            <span className="text-hz-sm text-hz-fg-muted">{visibleSources.length} {visibleSources.length === 1 ? "source" : "sources"}</span>
            <ul className="flex flex-wrap gap-1.5">
              {visibleSources.map((s, si) => {
                const chip = cn("hz-animate-pop-in inline-flex h-6 max-w-56 items-center gap-1.5 rounded-full bg-hz-hover-2 px-2.5 text-hz-sm text-hz-fg");
                const body = (
                  <>
                    <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center text-hz-fg-subtle [&_svg]:size-3.5">{s.favicon ?? <Icons.Globe />}</span>
                    <span className="truncate">{s.title}</span>
                  </>
                );
                return (
                  <li key={si}><SourceChip url={s.url} className={chip}>{body}</SourceChip></li>
                );
              })}
            </ul>
          </div>
        )}
        {variant === "coding" && (
          <pre className="overflow-x-auto rounded-hz-card bg-hz-inset px-3 py-2 font-hz-mono text-hz-sm leading-5">
            <code>
              {highlight(reasoningText, "kotlin").map((line, li) => (
                <span key={li}>
                  {li > 0 && "\n"}
                  {line.tokens.map((t, ti) => <span key={ti} className={SYNTAX_CLASS[t.kind ?? "plain"]}>{t.text}</span>)}
                </span>
              ))}
              {typing && <Caret idle={reasoningText === ""} />}
            </code>
          </pre>
        )}
      </div>
      )}
    </div>
  );
}
