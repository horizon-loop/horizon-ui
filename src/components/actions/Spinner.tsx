import type { Ref } from "react";
import { cn } from "../../lib/cn";

export interface SpinnerProps {
  /** Edge length in px. Default 14. */
  size?: number;
  className?: string;
  /** `current` inherits the surrounding text colour. */
  tone?: "current" | "accent" | "ai";
  ref?: Ref<SVGSVGElement>;
}

const TONE: Record<NonNullable<SpinnerProps["tone"]>, string> = {
  current: "text-current",
  accent: "text-hz-accent",
  ai: "text-hz-ai-2",
};

/** Indeterminate 270 degree arc. Decorative: pair it with a labelled, `aria-busy` parent.
 *
 * @example
 * ```tsx
 * <>
 *   <span className="text-hz-fg-muted"><Spinner size={20} /></span>
 *   <Spinner size={20} tone="accent" />
 *   <Spinner size={20} tone="ai" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/spinner.md}
 */
export function Spinner({ size = 14, className, tone = "current", ref }: SpinnerProps) {
  return (
    <svg
      ref={ref}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={cn("hz-animate-spin shrink-0", TONE[tone], className)}
    >
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" />
      <path d="M8 2a6 6 0 0 1 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
