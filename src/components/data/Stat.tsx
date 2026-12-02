import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import type { Tone } from "../../lib/types";
import { DeltaPill } from "./DeltaPill";
import { Sparkline } from "./Sparkline";
import { isDemo } from "../../lib/demo";

export interface StatProps {
  label?: string;
  value?: ReactNode;
  /** Change in percent, not a fraction (12.4 shows +12.4%), drawn as a DeltaPill. `null` hides the pill. */
  delta?: number | null;
  unit?: string;
  spark?: number[];
  /** Colours the sparkline and the delta. Defaults to the delta's sign. */
  tone?: Tone;
  icon?: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const SPARK_SERIES = [12, 14, 13, 16, 15, 18, 17, 20, 19, 22, 21, 24, 23, 26, 25, 29];

/** A headline metric: caps label, large value, optional change pill and trend. */
export function Stat(props: StatProps) {
  const demo = isDemo(props);
  const { label = demo ? "Tokens today" : undefined, value = demo ? "184,203" : "—", delta = demo ? 8.1 : undefined, unit, spark = demo ? SPARK_SERIES : undefined, tone, icon, className, ref } = props;
  const sparkTone = tone ?? ((delta ?? 0) >= 0 ? "success" : "danger");
  return (
    <div ref={ref} className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center gap-1.5 hz-caps text-hz-xs text-hz-fg-subtle">
        {icon && <span className="inline-flex shrink-0 [&_svg]:size-3.5">{icon}</span>}
        <span className="truncate">{label}</span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-hz-2xl font-semibold text-hz-fg hz-tabular">{value}</span>
        {unit && <span className="text-hz-sm text-hz-fg-muted">{unit}</span>}
        {delta != null && <DeltaPill value={null} delta={delta} tone={tone} className="ml-auto" />}
      </div>
      {spark && spark.length > 1 && <Sparkline data={spark} tone={sparkTone} width="100%" aria-hidden />}
    </div>
  );
}
