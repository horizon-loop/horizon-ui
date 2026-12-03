import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { FILL_TEXT, TONE_FILL, TONE_TINT } from "../../lib/tone";
import { isDemo } from "../../lib/demo";

export interface CounterProps {
  count?: number;
  /** Counts above this show as `<max>+`. */
  max?: number;
  tone?: "neutral" | "accent" | "danger";
  className?: string;
  ref?: Ref<HTMLSpanElement>;
}

const TONE = {
  neutral: TONE_TINT.neutral,
  accent: `${TONE_FILL.accent} ${FILL_TEXT.accent}`,
  danger: `${TONE_FILL.danger} ${FILL_TEXT.danger}`,
} as const;

/** Compact count bubble for tabs, lists and notifications.
 *
 * @example
 * ```tsx
 * <>
 *   <Counter count={3} tone="neutral" />
 *   <Counter count={12} tone="accent" />
 *   <Counter count={7} tone="danger" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/counter.md}
 */
export function Counter(props: CounterProps) {
  const demo = isDemo(props);
  const { count = demo ? 3 : 0, max = 99, tone = "neutral", className, ref } = props;
  return (
    <span ref={ref} className={cn("inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none hz-tabular", TONE[tone], className)}>
      {count > max ? `${max}+` : count}
    </span>
  );
}
