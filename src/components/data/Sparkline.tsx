import { useId } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { TONE_TEXT } from "../../lib/tone";
import type { Tone } from "../../lib/types";
import { useMotionReduced } from "../../lib/useMotionReduced";
import { isDemo } from "../../lib/demo";

export interface SparklineProps {
  data?: number[];
  /** Pixels, or `"100%"` to fill the parent (the line stretches, its stroke stays 1.5px). */
  width?: number | "100%";
  height?: number;
  tone?: Tone;
  /** Fill under the line fading to transparent. Default true. */
  area?: boolean;
  /** Draw the line in over 600ms. Skipped under reduced motion and for `width="100%"`. Default true. */
  animate?: boolean;
  /** Accessible name. Default "Trend". */
  "aria-label"?: string;
  /** Mark as decorative when a nearby value already says it. */
  "aria-hidden"?: boolean;
  className?: string;
  ref?: Ref<SVGSVGElement>;
}

const DEFAULT_DATA = [4, 6, 5, 8, 7, 9, 8, 11, 10, 9, 12, 14, 13, 12, 15, 14, 17, 16, 19, 21];
const PAD = 3;
/** Drawing width behind a fluid (`"100%"`) sparkline. */
const FLUID_W = 160;

/** Minimal trend line: one SVG path, optional area fill, and a dot on the last point.
 *
 * @example
 * ```tsx
 * const cell = { display: "flex", flexDirection: "column", gap: 4 } as const;
 *
 * const UP = [4, 6, 5, 8, 7, 9, 8, 11, 10, 9, 12, 14, 13, 12, 15, 14, 17, 16, 19, 21];
 *
 * const DOWN = [22, 21, 23, 20, 19, 21, 18, 17, 18, 16, 15, 14];
 *
 * const SPIKY = [3, 4, 3, 9, 4, 3, 5, 12, 4, 3, 4, 8, 3];
 *
 * const L = ({ t }: { t: string }) => <span className="text-hz-xs text-hz-fg-subtle">{t}</span>;
 *
 * <>
 *   <div style={cell}><L t="Requests" /><Sparkline data={UP} tone="accent" animate={false} /></div>
 *   <div style={cell}><L t="Uptime" /><Sparkline data={UP} tone="success" animate={false} /></div>
 *   <div style={cell}><L t="Errors" /><Sparkline data={SPIKY} tone="danger" animate={false} /></div>
 *   <div style={cell}><L t="Apollo runs" /><Sparkline data={UP} tone="ai" animate={false} /></div>
 *   <div style={cell}><L t="Queue" /><Sparkline data={DOWN} tone="neutral" animate={false} /></div>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/sparkline.md}
 */
export function Sparkline(props: SparklineProps) {
  const demo = isDemo(props, ["width", "height", "area", "animate"]);
  const { data = demo ? DEFAULT_DATA : [], width: widthProp = 120, height = 32, tone = "accent", area = true, animate = true, "aria-label": ariaLabel = "Trend", "aria-hidden": ariaHidden, className, ref } = props;
  const uid = useId();
  const fluid = widthProp === "100%";
  const width = fluid ? FLUID_W : widthProp;
  const reduced = useMotionReduced();
  const lineId = `${uid}-line`;
  const areaId = `${uid}-area`;
  const min = data.length ? Math.min(...data) : 0;
  const max = data.length ? Math.max(...data) : 0;
  const span = max - min || 1;
  const step = data.length > 1 ? (width - PAD * 2) / (data.length - 1) : 0;
  const pts = data.map((v, i) => [PAD + i * step, PAD + (1 - (v - min) / span) * (height - PAD * 2)] as const);
  const f = (n: number) => +n.toFixed(2);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`).join(" ");
  const last = pts.at(-1);
  const a11y = ariaHidden ? { "aria-hidden": true as const } : { role: "img" as const, "aria-label": ariaLabel };
  const stroke = tone === "ai" ? `url(#${lineId})` : "currentColor";
  // Dashes are measured in screen space under non-scaling-stroke, so the draw-in only runs on fixed-width sparklines.
  const draw = animate && !reduced && !fluid;
  return (
    <svg
      ref={ref} width={fluid ? "100%" : width} height={height} viewBox={`0 0 ${width} ${height}`} {...a11y}
      preserveAspectRatio={fluid ? "none" : undefined}
      className={cn(fluid ? "min-w-0" : "shrink-0", "overflow-visible", TONE_TEXT[tone], className)}
    >
      <defs>
        {tone === "ai" && (
          <linearGradient id={lineId} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={width} y2={0}>
            <stop offset="0%" style={{ stopColor: "var(--color-hz-ai-1)" }} />
            <stop offset="55%" style={{ stopColor: "var(--color-hz-ai-2)" }} />
            <stop offset="100%" style={{ stopColor: "var(--color-hz-ai-3)" }} />
          </linearGradient>
        )}
        {area && (
          <linearGradient id={areaId} x1={0} y1={0} x2={0} y2={1}>
            {tone === "ai" ? (
              <>
                <stop offset="0%" style={{ stopColor: "var(--color-hz-ai-2)", stopOpacity: 0.28 }} />
                <stop offset="100%" style={{ stopColor: "var(--color-hz-ai-2)", stopOpacity: 0 }} />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="currentColor" stopOpacity={0.28} />
                <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
              </>
            )}
          </linearGradient>
        )}
      </defs>
      {area && last && pts.length > 1 && (
        <path d={`${line} L${f(last[0])} ${height} L${f(pts[0][0])} ${height} Z`} fill={`url(#${areaId})`} stroke="none" />
      )}
      {last && <path
        d={line} fill="none" stroke={stroke} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"
        pathLength={1}
        vectorEffect={fluid ? "non-scaling-stroke" : undefined}
        className={draw ? "hz-animate-draw" : undefined}
        style={draw ? { strokeDasharray: 1, strokeDashoffset: 1, animationDuration: "600ms" } : undefined}
      />}
      {last && (fluid ? (
        // A zero-length round-capped stroke stays a circle however the viewBox is stretched.
        <path d={`M${f(last[0])} ${f(last[1])}h0`} fill="none" stroke={tone === "ai" ? "var(--color-hz-ai-3)" : "currentColor"} strokeWidth={5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      ) : (
        <circle cx={f(last[0])} cy={f(last[1])} r={2.5} fill={tone === "ai" ? "var(--color-hz-ai-3)" : "currentColor"} />
      ))}
    </svg>
  );
}
