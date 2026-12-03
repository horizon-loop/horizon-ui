import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { TONE_FG, TONE_TINT } from "../../lib/tone";
import * as Icons from "../../icons/index";
import { Spinner } from "../actions/Spinner";
import { ProgressBar } from "../feedback/Progress";
import { DEMO_PLAN } from "./fixtures";
import type { PlanItem } from "./types";
import { isDemo } from "../../lib/demo";

type Status = PlanItem["status"];
export interface PlanChecklistProps {
  items?: PlanItem[];
  title?: string;
  variant?: "list" | "capsules";
  /** Makes each row a button that reports its id. The host decides what a toggle means. */
  onToggle?: (id: string) => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const STATUS_TEXT: Record<Status, string> = { pending: "Pending", active: "In progress", done: "Done", skipped: "Skipped", failed: "Failed" };
const LABEL: Record<Status, string> = {
  pending: "text-hz-fg-muted", active: "hz-ai-shimmer", done: "text-hz-fg", skipped: "text-hz-fg-subtle line-through", failed: "text-hz-fg",
};
const PILL: Record<Status, string> = {
  pending: "bg-hz-hover-2 text-hz-fg-muted", active: TONE_TINT.ai, done: TONE_TINT.success, skipped: "bg-hz-hover-2 text-hz-fg-subtle line-through", failed: TONE_TINT.danger,
};
const ROW = "flex w-full min-w-0 items-start gap-2.5 rounded-hz-key py-1 text-left text-hz-base";

/** A check whose stroke draws in on mount (Lucide paths carry no pathLength, so this one is drawn here). */
function DrawCheck({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M5 12.5 9.5 17 19 7.5" pathLength={1} className="[stroke-dasharray:1] [stroke-dashoffset:1] hz-animate-draw" />
    </svg>
  );
}

/** The round status mark. Re-keyed per status so a change plays its entrance (the check draws in). */
function Mark({ status, size }: { status: Status; size: "sm" | "md" }) {
  const box = size === "md" ? "size-5" : "size-4";
  const glyph = size === "md" ? "size-3" : "size-2.5";
  let inner: ReactNode;
  if (status === "done") inner = <span className={cn("hz-animate-pop-in flex items-center justify-center rounded-full bg-hz-success text-hz-on-fill", box)}><DrawCheck className={glyph} /></span>;
  else if (status === "active") inner = <Spinner tone="ai" size={size === "md" ? 16 : 14} />;
  else if (status === "failed") inner = <Icons.Error className={cn(box, TONE_FG.danger, "hz-animate-pop-in")} />;
  else if (status === "skipped") inner = <span className={cn("flex items-center justify-center rounded-full border border-hz-line-strong text-hz-fg-subtle", box)}><Icons.Minus className={glyph} /></span>;
  else inner = <span className={cn("rounded-full border border-hz-line-strong", box)} />;
  return <span key={status} aria-hidden="true" className={cn("flex shrink-0 items-center justify-center", box)}>{inner}</span>;
}

function Row({ item, depth, onToggle }: { item: PlanItem; depth: number; onToggle?: (id: string) => void }) {
  const body = (
    <>
      <span className="mt-px"><Mark status={item.status} size="md" /></span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cn("hz-transition", LABEL[item.status])}><span className="sr-only">{STATUS_TEXT[item.status]}: </span>{item.label}</span>
        {item.detail && <span className="text-hz-sm text-hz-fg-muted">{item.detail}</span>}
      </span>
    </>
  );
  return (
    <li data-status={item.status} className="flex flex-col">
      {onToggle ? <button type="button" onClick={() => onToggle(item.id)} className={cn(ROW, "hz-transition hover:bg-hz-hover-2 hz-focus-ring", depth > 0 && "pl-1")}>{body}</button> : <div className={cn(ROW, depth > 0 && "pl-1")}>{body}</div>}
      {item.children && item.children.length > 0 && (
        <ol className="ml-2.5 flex flex-col border-l border-hz-line-strong pl-3">
          {item.children.map((c) => <Row key={c.id} item={c} depth={depth + 1} onToggle={onToggle} />)}
        </ol>
      )}
    </li>
  );
}

function Capsule({ item, onToggle }: { item: PlanItem; onToggle?: (id: string) => void }) {
  const cls = cn("inline-flex h-7 max-w-64 items-center gap-1.5 rounded-full pl-2 pr-3 text-hz-sm hz-transition", PILL[item.status]);
  const body = (
    <>
      <Mark status={item.status} size="sm" />
      <span className={cn("truncate", item.status === "active" && "hz-ai-shimmer")}><span className="sr-only">{STATUS_TEXT[item.status]}: </span>{item.label}</span>
    </>
  );
  return (
    <li data-status={item.status}>
      {onToggle ? <button type="button" onClick={() => onToggle(item.id)} className={cn(cls, "hz-focus-ring hover:brightness-95")}>{body}</button> : <span className={cls}>{body}</span>}
    </li>
  );
}

/** A plan as a checklist: progress header, then rows (or horizontal capsules) whose status marks animate as they change.
 *
 * @example
 * ```tsx
 * <PlanChecklist />
 * ```
 * @see {@link https://horizonui.dev/docs/components/plan-checklist.md}
 */
export function PlanChecklist(props: PlanChecklistProps) {
  const demo = isDemo(props);
  const { items = demo ? DEMO_PLAN : [], title = demo ? "Plan" : undefined, variant = "list", onToggle, className, ref } = props;
  const resolved = items.filter((i) => i.status === "done" || i.status === "skipped").length;
  const live = items.some((i) => i.status === "active");
  return (
    <div ref={ref} className={cn("flex flex-col gap-2.5 font-hz-sans", className)}>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="flex items-center gap-1.5 text-hz-base font-medium text-hz-fg"><Icons.ListChecks aria-hidden="true" className="size-4 text-hz-fg-muted" />{title}</h3>
          <span className="text-hz-sm text-hz-fg-muted hz-tabular">{resolved} of {items.length}</span>
        </div>
        <ProgressBar size="xs" tone={live ? "ai" : "ink"} value={resolved} max={Math.max(1, items.length)} label={null} showValue={false} aria-label={`${title} progress`} />
      </div>
      {variant === "capsules" ? (
        <ol aria-label={title} className="flex flex-wrap gap-1.5">{items.map((i) => <Capsule key={i.id} item={i} onToggle={onToggle} />)}</ol>
      ) : (
        <ol aria-label={title} className="flex flex-col">{items.map((i) => <Row key={i.id} item={i} depth={0} onToggle={onToggle} />)}</ol>
      )}
    </div>
  );
}
