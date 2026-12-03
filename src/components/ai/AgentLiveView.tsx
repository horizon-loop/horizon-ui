import { useEffect, useRef } from "react";
import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { Button } from "../actions/Button";
import { Badge } from "../data/Badge";
import { Skeleton } from "../feedback/Skeleton";
import { ProgressBar } from "../feedback/Progress";
import { AgentStatus } from "./AgentStatus";
import type { AgentState } from "./AgentStatus";
import { DEMO_LIVE_LOG } from "./fixtures";
import { useMotionReduced } from "../../lib/useMotionReduced";
import { isDemo } from "../../lib/demo";

export interface AgentLiveViewProps {
  agentName?: string;
  task?: string;
  state?: AgentState;
  /** What the agent is looking at. Defaults to a mock browser window. */
  frame?: ReactNode;
  log?: { time: string; text: string }[];
  /** 0 to 100. */
  progress?: number;
  onPause?: () => void;
  onStop?: () => void;
  onTakeOver?: () => void;
  className?: string;
  ref?: Ref<HTMLElement>;
}

const WORKING: Record<AgentState, boolean> = { idle: false, thinking: true, acting: true, waiting: true, error: false, done: false };
const LIVE: Record<AgentState, boolean> = { idle: false, thinking: true, acting: true, waiting: false, error: false, done: false };

/** Stable list keys from time and text; an exact repeat gets a counter so keys stay unique. */
function entryKeys(log: { time: string; text: string }[]): string[] {
  const seen = new Map<string, number>();
  return log.map((e) => {
    const k = `${e.time}|${e.text}`;
    const n = seen.get(k) ?? 0;
    seen.set(k, n + 1);
    return n ? `${k}#${n}` : k;
  });
}

/** A neutral stand-in for the page Apollo is driving: title bar, address pill, placeholder content and a moving cursor. */
export function MockBrowser({ reduced, active }: { reduced: boolean; active: boolean }) {
  return (
    <div className="flex h-full min-h-60 flex-col overflow-hidden rounded-hz-card bg-hz-surface shadow-hz-2 ring-1 ring-hz-line">
      <div className="hz-hairline-b flex h-8 shrink-0 items-center gap-2 bg-hz-hover-2 px-3">
        <span aria-hidden="true" className="flex gap-1.5">
          {[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-hz-line-strong" />)}
        </span>
        <span className="mx-auto flex h-5 w-3/5 items-center justify-center rounded-full bg-hz-well px-3 font-hz-mono text-hz-xs text-hz-fg-subtle shadow-hz-well">billing.example.test/plans</span>
      </div>
      <div aria-hidden="true" className="relative flex flex-1 flex-col gap-3 p-4">
        <Skeleton width={150} height={14} />
        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} height={58} radius="card" />)}
        </div>
        <Skeleton lines={4} />
        <span
          data-cursor=""
          className={cn(
            "pointer-events-none absolute left-[18%] top-[28%] z-10 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-hz-surface",
            active ? "bg-hz-ai shadow-hz-ai-glow" : "bg-hz-fg-subtle",
            active && !reduced && "hz-animate-cursor",
          )}
        />
      </div>
    </div>
  );
}

/** A window onto what the agent is doing right now: the screen, a running action log, progress, and Pause, Take over and Stop. The newest log entry is announced once.
 *
 * @example
 * ```tsx
 * const noop = () => {};
 *
 * <AgentLiveView onPause={noop} onStop={noop} onTakeOver={noop} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/agent-live-view.md}
 */
export function AgentLiveView(props: AgentLiveViewProps) {
  const demo = isDemo(props, ["onPause", "onStop", "onTakeOver"]);
  const {
    agentName = demo ? "Apollo" : undefined, task = demo ? "Updating billing dashboard" : undefined, state = "acting", frame, log = demo ? DEMO_LIVE_LOG : [], progress = demo ? 45 : 0, onPause, onStop, onTakeOver, className, ref,
  } = props;
  const reduced = useMotionReduced();
  const listRef = useRef<HTMLOListElement>(null);
  const keys = entryKeys(log);
  const initial = useRef(new Set(keys));
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [log.length]);
  const working = WORKING[state];
  const newest = log.length - 1;
  return (
    <section
      ref={ref} aria-label="Agent live view"
      className={cn("flex flex-col overflow-hidden rounded-hz-window bg-hz-surface font-hz-sans shadow-hz-3", LIVE[state] ? "hz-ai-ring" : "ring-1 ring-hz-line", className)}
    >
      <header className="flex items-center gap-3 px-4 py-3">
        <AgentStatus state={state} name={agentName} model="" detail={task} className="min-w-0 flex-1" />
        {LIVE[state] && (
          <Badge tone="ai" size="md">
            <span data-live-dot="" aria-hidden="true" className={cn("size-[7px] shrink-0 rounded-full bg-hz-ai-2", !reduced && "hz-live-dot-ai")} />
            LIVE
          </Badge>
        )}
      </header>
      <ProgressBar size="xs" tone={LIVE[state] ? "ai" : "ink"} value={progress} label={null} showValue={false} aria-label={`${task} progress`} />
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_15rem]">
        <div className="min-w-0 bg-hz-well p-3">{frame ?? (demo ? <MockBrowser reduced={reduced} active={LIVE[state]} /> : null)}</div>
        <div className="hz-hairline-l flex min-h-0 flex-col">
          <div className="hz-caps px-3 pb-1.5 pt-3 text-hz-xs text-hz-fg-subtle">Action log</div>
          <ol ref={listRef} aria-label="Action log" className="hz-scrollbar flex max-h-64 flex-1 flex-col gap-2 overflow-y-auto px-3 pb-3">
            {log.map((entry, i) => (
              <li
                key={keys[i]} data-newest={i === newest ? "" : undefined}
                className={cn("flex flex-col gap-0.5 text-hz-sm", i === newest ? "text-hz-fg" : "text-hz-fg-muted", i === newest && !initial.current.has(keys[i]) && !reduced && "hz-animate-slide-up")}
              >
                <span className="font-hz-mono text-hz-xs text-hz-fg-subtle hz-tabular">{entry.time}</span>
                <span>{entry.text}</span>
              </li>
            ))}
          </ol>
          <div role="status" data-announce="" className="sr-only">{log[newest]?.text}</div>
        </div>
      </div>
      <footer className="hz-hairline-t flex items-center gap-2 px-4 py-3">
        <Button size="sm" leading={<Icons.Pause />} disabled={!working} onClick={onPause}>Pause</Button>
        <Button size="sm" leading={<Icons.User />} disabled={state === "done"} onClick={onTakeOver}>Take over</Button>
        <Button size="sm" leading={<Icons.Stop className="text-hz-danger" />} disabled={!working} onClick={onStop}>Stop</Button>
        <span className="ml-auto text-hz-sm text-hz-fg-muted hz-tabular">{Math.round(progress)}%</span>
      </footer>
    </section>
  );
}
