import type { Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { TONE_FG, TONE_TEXT } from "../../lib/tone";
import type { Tone } from "../../lib/types";
import { VisuallyHidden } from "../foundations/VisuallyHidden";
import { isDemo } from "../../lib/demo";

export interface DeltaPillProps {
  value?: React.ReactNode;
  /** Change in percent, not a fraction: 12.4 shows +12.4%. Colour follows the sign unless `tone` is set; zero is neutral with no arrow. */
  delta?: number;
  tone?: Tone;
  className?: string;
  ref?: Ref<HTMLSpanElement>;
}

/** A metric value with its change: mono value plus an arrow and percentage.
 *
 * @example
 * ```tsx
 * <>
 *   <DeltaPill value="1.2M" delta={12.4} />
 *   <DeltaPill value="342ms" delta={-8.1} />
 *   <DeltaPill value="4" delta={0} />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/delta-pill.md}
 */
export function DeltaPill(props: DeltaPillProps) {
  const demo = isDemo(props);
  const { value = demo ? "1.2k" : undefined, delta = demo ? 12.4 : 0, tone, className, ref } = props;
  const flat = delta === 0;
  const up = delta > 0;
  const Arrow = up ? Icons.ArrowUp : Icons.ArrowDown;
  return (
    <span ref={ref} className={cn("inline-flex h-5 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-hz-hover px-2 text-hz-xs", className)}>
      {value != null && value !== "" && <span className="font-hz-mono hz-tabular text-hz-fg">{value}</span>}
      <span className={cn("inline-flex items-center gap-0.5 font-medium hz-tabular", TONE_FG[tone ?? (flat ? "neutral" : up ? "success" : "danger")])}>
        {!flat && <VisuallyHidden>{up ? "up" : "down"}</VisuallyHidden>}
        {!flat && <Arrow aria-hidden="true" size={12} className={tone === "ai" ? TONE_TEXT.ai : undefined} />}
        {Math.abs(delta).toFixed(1)}%
      </span>
    </span>
  );
}
