import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { TONE_FILL, TONE_STROKE } from "../../lib/tone";
import { isDemo } from "../../lib/demo";

export interface LoaderProps {
  variant?: "wave" | "dots" | "orbit" | "arc";
  label?: React.ReactNode;
  tone?: "accent" | "ai";
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const BG = { accent: TONE_FILL.accent, ai: TONE_FILL.ai } as const;
const STROKE = { accent: TONE_STROKE.accent, ai: TONE_STROKE.ai } as const;
const BAR_DELAY = ["0ms", "120ms", "240ms", "360ms"];
const DOT_DELAY = ["0ms", "160ms", "320ms"];

function Graphic({ variant, tone }: { variant: NonNullable<LoaderProps["variant"]>; tone: "accent" | "ai" }) {
  if (variant === "wave") {
    return (
      <span className="flex h-3.5 items-center gap-[3px]">
        {BAR_DELAY.map((d) => <span key={d} className={cn("h-3.5 w-[3px] rounded-full hz-animate-wave", BG[tone])} style={{ animationDelay: d }} />)}
      </span>
    );
  }
  if (variant === "dots") {
    return (
      <span className="flex items-center gap-1">
        {DOT_DELAY.map((d) => <span key={d} className={cn("size-1.5 rounded-full hz-animate-pulse-dot", BG[tone])} style={{ animationDelay: d }} />)}
      </span>
    );
  }
  if (variant === "orbit") {
    return (
      <span className="relative inline-block size-[18px] rounded-full ring-1 ring-hz-line-strong">
        <span className="absolute inset-0 hz-animate-spin">
          <span className={cn("absolute left-1/2 top-0 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full", BG[tone])} />
          <span className={cn("absolute bottom-0 left-1/2 size-1.5 -translate-x-1/2 translate-y-1/2 rounded-full opacity-60", BG[tone])} />
        </span>
      </span>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="hz-animate-spin">
      <circle cx="9" cy="9" r="7.25" strokeWidth="2" className="stroke-hz-hover-2" />
      <circle cx="9" cy="9" r="7.25" strokeWidth="2" strokeLinecap="round" pathLength={100} strokeDasharray="75 25" className={STROKE[tone]} />
    </svg>
  );
}

/** HorizonUI's own busy indicators with a shimmering label.
 *
 * @example
 * ```tsx
 * <>
 *   <Loader variant="wave" label="Loading files" />
 *   <Loader variant="dots" label="Connecting" />
 *   <Loader variant="orbit" label="Indexing" />
 *   <Loader variant="arc" label="Building" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/loader.md}
 */
export function Loader(props: LoaderProps) {
  const demo = isDemo(props);
  const { variant = "wave", label = demo ? "Loading workspace" : undefined, tone = "accent", className, ref } = props;
  return (
    <div ref={ref} role="status" aria-busy="true" className={cn("inline-flex items-center gap-2.5 text-hz-sm", className)}>
      <span aria-hidden="true" className="inline-flex shrink-0 items-center"><Graphic variant={variant} tone={tone} /></span>
      {label && <span className={tone === "ai" ? "hz-ai-shimmer" : "hz-shimmer-text"}>{label}</span>}
    </div>
  );
}
