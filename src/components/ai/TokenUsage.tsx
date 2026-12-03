import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { Card } from "../data/Card";
import { Sparkline } from "../data/Sparkline";
import { ProgressBar } from "../feedback/Progress";
import { formatTokens } from "./format";
import { DEMO_TOKEN_HISTORY } from "./fixtures";
import { isDemo } from "../../lib/demo";

export interface TokenUsageProps {
  input?: number;
  output?: number;
  cached?: number;
  cost?: number;
  /** ISO currency code. An unknown code falls back to "CODE 0.00". */
  currency?: string;
  period?: string;
  /** Per-day totals for the trend; empty hides it. */
  history?: number[];
  /** Spending limit in `currency`. 0 hides the budget bar; the bar turns warning from 80%. */
  budget?: number;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

function money(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

/** Spend and token totals for a period: cost, budget bar, input / output / cached and a trend.
 *
 * @example
 * ```tsx
 * <TokenUsage />
 * ```
 * @see {@link https://horizonui.dev/docs/components/token-usage.md}
 */
export function TokenUsage(props: TokenUsageProps) {
  const demo = isDemo(props);
  const {
    input = demo ? 1_240_000 : undefined, output = demo ? 182_000 : undefined, cached = demo ? 640_000 : undefined, cost = demo ? 18.42 : undefined, currency = "USD", period = demo ? "Today" : undefined, history = demo ? DEMO_TOKEN_HISTORY : [], budget = demo ? 50 : undefined, className, ref,
  } = props;
  const stats = [["Input", input], ["Output", output], ["Cached", cached]] as const;
  const ratio = budget && budget > 0 && cost !== undefined ? cost / budget : 0;
  return (
    <Card ref={ref} className={cn("w-full max-w-sm", className)} title="Token usage" description={period}>
      <div className="flex flex-col gap-1">
        <span className="hz-caps text-hz-xs text-hz-fg-subtle">Cost</span>
        <span className="text-hz-2xl font-semibold text-hz-fg hz-tabular">{cost === undefined ? "—" : money(cost, currency)}</span>
      </div>
      {budget !== undefined && budget > 0 && <ProgressBar value={cost ?? 0} max={budget} tone={ratio >= 0.8 ? "warning" : "ink"} label={`Budget ${money(budget, currency)}`} />}
      <dl className="m-0 grid grid-cols-3 gap-2">
        {stats.map(([label, n]) => (
          <div key={label} className="flex flex-col gap-0.5">
            <dt className="hz-caps text-hz-xs text-hz-fg-subtle">{label}</dt>
            <dd className="m-0 text-hz-md font-medium text-hz-fg hz-tabular">{n === undefined ? "—" : formatTokens(n)}</dd>
          </div>
        ))}
      </dl>
      {history.length > 1 && <Sparkline data={history} tone="neutral" width="100%" height={36} aria-label={`Token usage over the last ${history.length} days`} />}
    </Card>
  );
}
