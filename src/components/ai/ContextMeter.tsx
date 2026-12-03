import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { CAT_BG } from "../data/cat";
import { ProgressRing } from "../feedback/Progress";
import { HoverCard } from "../overlays/HoverCard";
import { formatTokens } from "./format";
import { isDemo } from "../../lib/demo";

type MeterTone = "cat-1" | "cat-2" | "cat-3" | "cat-4" | "cat-5" | "cat-6";
export interface ContextBreakdown { label: string; tokens: number; tone: MeterTone }

export interface ContextMeterProps {
  used?: number;
  limit?: number;
  /** What the tokens are spent on. Without it, a given `used` draws one "Used" segment; with neither, the demo breakdown. */
  breakdown?: ContextBreakdown[];
  /** A 16px ring with the percentage; the breakdown opens in a hover card. */
  compact?: boolean;
  /** Opens the compact breakdown card at first render (docs, mocks). */
  defaultOpen?: boolean;
  className?: string;
  /** The meter's root element; in `compact` mode, the focusable trigger button. */
  ref?: Ref<HTMLElement>;
}

const DEFAULT_USED = 84_200;
const DEFAULT_BREAKDOWN: ContextBreakdown[] = [
  { label: "System", tokens: 6_000, tone: "cat-1" },
  { label: "Files", tokens: 52_000, tone: "cat-2" },
  { label: "Chat", tokens: 22_000, tone: "cat-3" },
  { label: "Tools", tokens: 4_200, tone: "cat-4" },
];

type Level = "ok" | "warn" | "full";
const LEVEL_TEXT: Record<Level, string> = { ok: "text-hz-fg-muted", warn: "text-hz-warning-fg", full: "text-hz-danger-fg" };
const LEVEL_NOTE: Record<Level, string> = { ok: "", warn: "Context is nearly full", full: "Almost out of context" };
const RING_TONE = { ok: "ink", warn: "warning", full: "danger" } as const;

const levelOf = (pct: number): Level => (pct >= 95 ? "full" : pct >= 80 ? "warn" : "ok");

/** Context window usage: a segmented bar by category, a "used / limit" label that warns from 80% and turns danger from 95%.
 *
 * @example
 * ```tsx
 * <ContextMeter />
 * ```
 * @see {@link https://horizonui.dev/docs/components/context-meter.md}
 */
export function ContextMeter(props: ContextMeterProps) {
  const demo = isDemo(props, ["compact", "defaultOpen"]);
  const { used: usedProp, limit = demo ? 200_000 : 0, breakdown, compact = false, defaultOpen, className, ref } = props;
  const used = usedProp ?? (demo ? DEFAULT_USED : 0);
  const parts = breakdown ?? (demo ? DEFAULT_BREAKDOWN : used > 0 ? [{ label: "Used", tokens: used, tone: "cat-1" as const }] : []);
  const pct = limit > 0 ? (used / limit) * 100 : 0;
  const level = levelOf(pct);
  const label = limit > 0 ? `${formatTokens(used)} / ${formatTokens(limit)} tokens` : `${formatTokens(used)} tokens`;

  const full = (
    <div ref={compact ? undefined : (ref as Ref<HTMLDivElement>)} className={cn("flex w-full min-w-0 flex-col gap-2", compact ? undefined : className)}>
      <div className="flex items-baseline justify-between gap-3 text-hz-sm">
        <span className="text-hz-fg-muted">Context</span>
        <span className={cn("hz-tabular", LEVEL_TEXT[level])}>{label}</span>
        {LEVEL_NOTE[level] && <span className="sr-only">{LEVEL_NOTE[level]}</span>}
      </div>
      <div
        role="meter"
        aria-label="Context window"
        aria-valuemin={0}
        aria-valuemax={limit > 0 ? limit : Math.max(used, 1)}
        aria-valuenow={used}
        aria-valuetext={label}
        className="flex h-2 w-full gap-px overflow-hidden rounded-full bg-hz-hover-2"
      >
        {parts.map((p) => (
          <div key={p.label} className={cn("h-full", CAT_BG[p.tone])} style={{ width: `${Math.min(100, (p.tokens / (limit > 0 ? limit : Math.max(used, 1))) * 100)}%`, transition: "width 260ms var(--hz-ease-out)" }} />
        ))}
      </div>
      <ul aria-label="Breakdown" className="m-0 flex list-none flex-wrap gap-x-3 gap-y-1 p-0 text-hz-xs text-hz-fg-muted">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={cn("size-2 rounded-full", CAT_BG[p.tone])} />
            <span>{p.label}</span>
            <span className="text-hz-fg-subtle hz-tabular">{formatTokens(p.tokens)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
  if (!compact) return full;

  return (
    <HoverCard
      side="top"
      defaultOpen={defaultOpen}
      trigger={
        <button ref={ref as Ref<HTMLButtonElement>} type="button" aria-label={limit > 0 ? `Context ${Math.round(pct)}% used, ${formatTokens(used)} of ${formatTokens(limit)} tokens` : `Context ${formatTokens(used)} tokens`} className={cn("inline-flex h-6 items-center gap-1.5 rounded-full px-1.5 text-hz-sm hz-focus-ring", LEVEL_TEXT[level], className)}>
          <ProgressRing value={pct} size={16} stroke={2} tone={RING_TONE[level]} label="Context used">{null}</ProgressRing>
          <span className="hz-tabular">{Math.round(pct)}%</span>
        </button>
      }
    >
      {full}
    </HoverCard>
  );
}
