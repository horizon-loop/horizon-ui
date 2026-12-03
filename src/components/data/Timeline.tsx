import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { STEP_STATUS_TEXT } from "../../lib/stepStatus";
import { VisuallyHidden } from "../foundations/VisuallyHidden";
import { isDemo } from "../../lib/demo";

export interface TimelineItem { id: string; title: ReactNode; time?: string; description?: ReactNode; status?: "done" | "active" | "pending" | "error"; icon?: ReactNode }
export interface TimelineProps { items?: TimelineItem[]; className?: string; ref?: Ref<HTMLOListElement> }

export const DEFAULT_ITEMS: TimelineItem[] = [
  { id: "checkout", title: "Checkout", time: "12:01:04", description: "Cloned main at 9f3c2a1", status: "done" },
  { id: "build", title: "Build", time: "12:01:19", description: "Compiled 214 modules", status: "done" },
  { id: "test", title: "Test", time: "12:02:41", description: "1,284 tests passed", status: "done" },
  { id: "deploy", title: "Deploy", time: "12:03:05", description: "Rolling out to 3 of 8 regions", status: "active" },
  { id: "smoke", title: "Smoke test", description: "Waiting for deploy", status: "pending" },
];

/* The text colour feeds the active pulse ring (it uses currentColor). */
const NODE = {
  done: "bg-hz-success text-hz-on-fill",
  active: "bg-hz-accent text-hz-accent hz-animate-ring-pulse",
  error: "bg-hz-danger text-hz-on-fill",
  pending: "bg-hz-surface ring-1 ring-hz-line-strong text-hz-fg-subtle",
} as const;

/** Vertical event list on a 1px rail. Nodes show status; the active node pulses.
 *
 * @example
 * ```tsx
 * const DEPLOY = [
 *   { id: "checkout", title: "Checkout", time: "12:01:04", description: "Cloned main at 9f3c2a1", status: "done" as const },
 *   { id: "build", title: "Build", time: "12:01:19", description: "Compiled 214 modules", status: "done" as const },
 *   { id: "test", title: "Test", time: "12:02:41", description: "1,284 tests passed", status: "done" as const },
 *   { id: "deploy", title: "Deploy", time: "12:03:05", description: "Rolling out to 3 of 8 regions", status: "active" as const },
 *   { id: "smoke", title: "Smoke test", description: "Waiting for deploy", status: "pending" as const },
 * ];
 *
 * <Timeline items={DEPLOY} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/timeline.md}
 */
export function Timeline(props: TimelineProps) {
  const demo = isDemo(props);
  const { items = demo ? DEFAULT_ITEMS : [], className, ref } = props;
  return (
    <ol ref={ref} className={cn("relative m-0 flex list-none flex-col p-0", className)}>
      {items.map((it, i) => {
        const status = it.status ?? "pending";
        const glyph = it.icon ?? (status === "done" ? <Icons.Check size={10} strokeWidth={2.4} className="text-hz-on-fill" /> : status === "error" ? <Icons.Close size={10} strokeWidth={2.4} className="text-hz-on-fill" /> : null);
        return (
          <li
            key={it.id} data-status={status} aria-current={status === "active" ? "step" : undefined}
            className="relative flex gap-3 pb-5 last:pb-0 hz-animate-slide-up"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            {i < items.length - 1 && <span aria-hidden="true" className="absolute left-2 top-4 -bottom-0 w-px -translate-x-1/2 bg-hz-line" />}
            <span aria-hidden="true" className={cn("relative z-10 mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full", NODE[status])}>
              {glyph}
            </span>
            <div className="min-w-0 flex-1">
              <VisuallyHidden>{STEP_STATUS_TEXT[status]}</VisuallyHidden>
              <div className="flex items-baseline justify-between gap-3">
                <span className={cn("text-hz-md font-medium", status === "pending" ? "text-hz-fg-muted" : "text-hz-fg")}>{it.title}</span>
                {it.time && <span className="shrink-0 font-hz-mono text-hz-xs hz-tabular text-hz-fg-subtle">{it.time}</span>}
              </div>
              {it.description && <div className="text-hz-sm text-hz-fg-muted">{it.description}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
