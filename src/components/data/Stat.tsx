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

/** A headline metric: caps label, large value, optional change pill and trend.
 *
 * @example
 * ```tsx
 * <>
 *   <Card title={null} description={null}><Stat label="p95 latency" value="182" unit="ms" delta={-4.2} spark={[22, 21, 23, 20, 19, 21, 18, 17, 18, 16, 15, 14]} /></Card>
 *   <Card title={null} description={null}><Stat label="Apollo runs" value="512" delta={22.5} spark={[3, 5, 4, 8, 7, 11, 10, 14, 13, 17, 16, 21, 20, 24, 23, 28]} /></Card>
 *   <Card title={null} description={null}><Stat label="Error rate" value="0.8" unit="%" delta={3.1} tone="danger" spark={[2, 3, 2, 4, 3, 5, 4, 6, 5, 7]} /></Card>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/stat.md}
 */
export function Stat(props: StatProps) {
  const demo = isDemo(props);
  const { label = demo ? "Tokens today" : undefined, value = demo ? "184,203" : "—", delta = demo ? 8.1 : undefined, unit, spark = demo ? SPARK_SERIES : undefined, tone, icon, className, ref } = props;
  const sparkTone = tone ?? ((delta ?? 0) >= 0 ? "success" : "danger");
  return (
    <div ref={ref} className={cn("flex min-w-0 flex-col gap-2", className)}>
      <div className="flex items-center gap-1.5 hz-caps text-hz-xs text-hz-fg-subtle">
        {icon && <span className="inline-flex shrink-0 [&_svg]:size-3.5">{icon}</span>}
        <span className="truncate">{label}</span>
      </div>
      {/* Narrow (three stats in a row): the delta wraps under the value instead of overlapping the unit. */}
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-hz-2xl font-semibold text-hz-fg hz-tabular">{value}</span>
        {unit && <span className="text-hz-sm text-hz-fg-muted">{unit}</span>}
        {delta != null && <DeltaPill value={null} delta={delta} tone={tone} className="ml-auto" />}
      </div>
      {spark && spark.length > 1 && <Sparkline data={spark} tone={sparkTone} width="100%" aria-hidden />}
    </div>
  );
}
