import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { TONE_FILL, TONE_TEXT } from "../../lib/tone";
import type { Tone } from "../../lib/types";

export interface StatusDotProps {
  /** `syncing` is the amber working state (the same hue as StatusPill's syncing). */
  status?: "idle" | "running" | "success" | "warning" | "error" | "ai" | "syncing";
  /** Pulsing ring. Only live statuses (running, ai, syncing) animate. */
  pulse?: boolean;
  label?: string;
  className?: string;
  ref?: Ref<HTMLSpanElement>;
}

const TONE: Record<NonNullable<StatusDotProps["status"]>, Tone> = {
  idle: "neutral", running: "accent", success: "success", warning: "warning", error: "danger", ai: "ai", syncing: "warning",
};
/* The text colour feeds the pulse ring (it uses currentColor). Idle is a quiet grey, not the neutral `ink` fill. */
const dot = (status: NonNullable<StatusDotProps["status"]>) =>
  status === "idle" ? "bg-hz-fg-subtle text-hz-fg-subtle" : `${TONE_FILL[TONE[status]]} ${TONE_TEXT[TONE[status]]}`;

/** 8px status indicator with an optional label. Without a label the dot names itself.
 *
 * @example
 * ```tsx
 * <>
 *   <StatusDot status="running" label="Running" pulse={false} />
 *   <StatusDot status="success" label="Deployed" />
 *   <StatusDot status="warning" label="Slow" />
 *   <StatusDot status="error" label="Failed" />
 *   <StatusDot status="ai" label="Apollo" pulse={false} />
 *   <StatusDot status="syncing" label="Syncing" pulse={false} />
 *   <StatusDot status="idle" label="Idle" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/status-dot.md}
 */
export function StatusDot({ status = "running", pulse = true, label, className, ref }: StatusDotProps) {
  const live = pulse && (status === "running" || status === "ai" || status === "syncing");
  return (
    <span ref={ref} className={cn("inline-flex items-center gap-1.5", className)} {...(label ? {} : { role: "img", "aria-label": status })}>
      <span aria-hidden="true" data-status={status} className={cn("size-2 shrink-0 rounded-full", dot(status), live && "hz-animate-ring-pulse")} />
      {label && <span className="text-hz-sm text-hz-fg-muted">{label}</span>}
    </span>
  );
}
