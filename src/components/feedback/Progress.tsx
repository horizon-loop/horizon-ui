import { useId } from "react";
import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { TONE_FILL, TONE_STROKE } from "../../lib/tone";
import type { Tone } from "../../lib/types";
import { isDemo } from "../../lib/demo";

/** `ink` is the quiet default for determinate progress; indeterminate progress defaults to `accent` (ruling R60). */
type ProgressTone = "ink" | "accent" | "success" | "warning" | "danger" | "ai";
const toneKey = (tone: ProgressTone): Tone => (tone === "ink" ? "neutral" : tone);

export interface ProgressBarProps {
  value?: number;
  max?: number;
  indeterminate?: boolean;
  /** Default `ink`, or `accent` when indeterminate. */
  tone?: ProgressTone;
  size?: "xs" | "sm" | "md";
  label?: ReactNode;
  showValue?: boolean;
  /** Names the bar by another element's visible text when `label` is null. */
  "aria-labelledby"?: string;
  /** Names the bar when `label` is null and no visible element does. */
  "aria-label"?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const TRACK: Record<NonNullable<ProgressBarProps["size"]>, string> = { xs: "h-0.5", sm: "h-1", md: "h-1.5" };

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Determinate or indeterminate bar. The `ai` tone adds a shimmer sweep.
 *
 * @example
 * ```tsx
 * <>
 *   <ProgressBar />
 *   <ProgressBar indeterminate label="Resolving dependencies" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/progress-bar.md}
 */
export function ProgressBar(props: ProgressBarProps) {
  const demo = isDemo(props, ["max", "indeterminate", "showValue"]);
  const {
    value = demo ? 62 : 0, max = 100, indeterminate = false, tone: toneProp, size = "sm", label = demo ? "Analyzing…" : undefined, showValue = true, "aria-labelledby": labelledBy, "aria-label": ariaLabel, className, ref,
  } = props;
  const tone = toneProp ?? (indeterminate ? "accent" : "ink");
  const fillClass = TONE_FILL[toneKey(tone)];
  const labelId = useId();
  const v = clamp(value, 0, max);
  const pct = max > 0 ? Math.round((v / max) * 100) : 0;
  const hasLabel = label != null && label !== false;
  return (
    <div ref={ref} className={cn("flex w-full flex-col gap-1.5", className)}>
      {(hasLabel || (showValue && !indeterminate)) && (
        <div className="flex items-baseline justify-between gap-3 text-hz-sm">
          {hasLabel ? <span id={labelId} className="text-hz-fg-muted">{label}</span> : <span />}
          {showValue && !indeterminate && <span className="hz-tabular text-hz-fg-subtle">{pct}%</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-labelledby={hasLabel ? labelId : labelledBy}
        aria-label={hasLabel || labelledBy ? undefined : ariaLabel ?? "Progress"}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={indeterminate ? undefined : v}
        className={cn("relative w-full overflow-hidden rounded-full bg-hz-hover-2", TRACK[size])}
      >
        {indeterminate ? (
          <div className={cn("absolute inset-y-0 left-0 w-2/5 rounded-full hz-animate-indeterminate", fillClass)} />
        ) : (
          <div
            className={cn("relative h-full overflow-hidden rounded-full", fillClass)}
            style={{ width: `${max > 0 ? (v / max) * 100 : 0}%`, transition: "width 260ms var(--hz-ease-out)" }}
          >
            {tone === "ai" && <span aria-hidden="true" className="absolute inset-0 hz-animate-shimmer" />}
          </div>
        )}
        {indeterminate && tone === "ai" && <span aria-hidden="true" className="absolute inset-0 hz-animate-shimmer" />}
      </div>
    </div>
  );
}

export interface ProgressRingProps {
  value?: number;
  size?: number;
  stroke?: number;
  /** Default `ink`, or `accent` when indeterminate. */
  tone?: ProgressTone;
  indeterminate?: boolean;
  /** Accessible name. Default "Progress". */
  label?: string;
  /** Centre slot. Default is the percentage; pass `null` for an empty ring. */
  children?: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** Circular progress. Default 32px with a 3px stroke; the centre shows the percentage.
 *
 * @example
 * ```tsx
 * <ProgressRing />
 * ```
 * @see {@link https://horizonui.dev/docs/components/progress-ring.md}
 */
export function ProgressRing(props: ProgressRingProps) {
  const demo = isDemo(props, ["stroke", "indeterminate"]);
  const { value = demo ? 72 : 0, size = 32, stroke = 3, tone: toneProp, indeterminate = false, label = "Progress", children, className, ref } = props;
  const tone = toneProp ?? (indeterminate ? "accent" : "ink");
  const gradId = useId();
  const v = clamp(value, 0, 100);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const center = children === undefined ? (indeterminate ? null : `${Math.round(v)}%`) : children;
  return (
    <div
      ref={ref}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indeterminate ? undefined : v}
      className={cn("relative inline-grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" aria-hidden="true" className={cn("-rotate-90", indeterminate && "hz-animate-spin")}>
        {tone === "ai" && (
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--color-hz-ai-1)" />
              <stop offset="0.55" stopColor="var(--color-hz-ai-2)" />
              <stop offset="1" stopColor="var(--color-hz-ai-3)" />
            </linearGradient>
          </defs>
        )}
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className="stroke-hz-hover-2" />
        <circle
          cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} strokeLinecap="round"
          className={tone === "ai" ? undefined : TONE_STROKE[toneKey(tone)]}
          stroke={tone === "ai" ? `url(#${gradId})` : undefined}
          strokeDasharray={c}
          strokeDashoffset={indeterminate ? c * 0.75 : c * (1 - v / 100)}
          style={{ transition: "stroke-dashoffset 260ms var(--hz-ease-out)" }}
        />
      </svg>
      {center != null && <span className="absolute inset-0 grid place-items-center font-medium hz-tabular text-hz-fg" style={{ fontSize: Math.max(9, Math.min(13, size * 0.3)) }}>{center}</span>}
    </div>
  );
}
