import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { AGENT_STATE_TEXT } from "../../lib/stepStatus";
import * as Icons from "../../icons/index";
import { Avatar } from "../data/Avatar";
import { isDemo } from "../../lib/demo";

export type AgentState = "idle" | "thinking" | "acting" | "waiting" | "error" | "done";
export interface AgentStatusProps {
  state?: AgentState;
  name?: string;
  detail?: ReactNode;
  elapsedMs?: number;
  /** Model id, e.g. "apollo-deep". */
  model?: string;
  /** A single 24px row. */
  compact?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const LIVE: Record<AgentState, boolean> = { idle: false, thinking: true, acting: true, waiting: false, error: false, done: false };
const RING = "rounded-full text-hz-ai-2 shadow-hz-ai-glow hz-animate-ring-pulse";
const BADGE = "absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full ring-2 ring-hz-surface";

function mmss(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** The agent's live state: an avatar with a state ring, its name, a status label, what it is doing, and elapsed time.
 *
 * @example
 * ```tsx
 * const ROWS = [
 *   { state: "idle", elapsedMs: 0 },
 *   { state: "thinking", elapsedMs: 13000, detail: "Reading InvoiceService.kt" },
 *   { state: "acting", elapsedMs: 41000, detail: "Editing InvoiceService.kt" },
 *   { state: "waiting", elapsedMs: 52000, detail: "Approve the edit to InvoiceService.kt" },
 *   { state: "error", elapsedMs: 65000, detail: "Test run failed: MissingRateException" },
 *   { state: "done", elapsedMs: 78000, detail: "Edited 2 files" },
 * ] as const;
 *
 * <>
 *   {ROWS.map((r) => <AgentStatus key={r.state} name="Apollo" model="apollo-deep" state={r.state} elapsedMs={r.elapsedMs} detail={"detail" in r ? r.detail : undefined} />)}
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/agent-status.md}
 */
export function AgentStatus(props: AgentStatusProps) {
  const demo = isDemo(props, ["compact"]);
  const { state = demo ? "acting" : "idle", name = demo ? "Apollo" : undefined, detail, elapsedMs, model = demo ? "apollo-deep" : undefined, compact, className, ref } = props;
  const live = LIVE[state];
  // The default detail describes work in progress; idle, error and done have nothing to say by default.
  const shownDetail = detail !== undefined ? detail : demo && (state === "thinking" || state === "acting" || state === "waiting") ? "Editing InvoiceService.kt" : undefined;
  const avatar = (
    <span aria-hidden="true" className={cn("relative inline-flex shrink-0", live && RING)}>
      <Avatar bot name={name} size={compact ? 20 : 32} />
      {state === "waiting" && <span data-state-badge="waiting" className={cn(BADGE, "size-2.5 bg-hz-warning")} />}
      {state === "error" && <span data-state-badge="error" className={cn(BADGE, "size-2.5 bg-hz-danger")} />}
      {state === "done" && <span data-state-badge="done" className={cn(BADGE, "size-3.5 bg-hz-success text-hz-on-fill")}><Icons.Check className="size-2.5" /></span>}
    </span>
  );
  const label = <span role="status" className={cn(live ? "hz-ai-shimmer" : "text-hz-fg-muted")}>{AGENT_STATE_TEXT[state]}</span>;
  const elapsed = elapsedMs !== undefined && <span className="shrink-0 text-hz-sm text-hz-fg-muted hz-tabular">{mmss(elapsedMs)}</span>;
  if (compact) {
    return (
      <div ref={ref} className={cn("flex h-6 items-center gap-2 text-hz-base", className)}>
        {avatar}
        <span className="font-medium text-hz-fg">{name}</span>
        {label}
        {shownDetail != null && <span className="min-w-0 flex-1 truncate text-hz-fg-muted">{shownDetail}</span>}
        {elapsed && <span className="ml-auto flex">{elapsed}</span>}
      </div>
    );
  }
  return (
    <div ref={ref} className={cn("flex items-center gap-3", className)}>
      {avatar}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 text-hz-base">
          <span className="font-medium text-hz-fg">{name}</span>
          {label}
          {model && <span className="font-hz-mono text-hz-xs text-hz-fg-muted">{model}</span>}
          {elapsed && <span className="ml-auto flex">{elapsed}</span>}
        </div>
        {shownDetail != null && <div className="truncate text-hz-sm text-hz-fg-muted">{shownDetail}</div>}
      </div>
    </div>
  );
}
