import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import type { Tone } from "../../lib/types";
import { TONE_RING, TONE_TEXT, TONE_TINT, toneIcon } from "../../lib/tone";
import { isDemo } from "../../lib/demo";

export interface InlineAlertProps {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  icon?: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** A tinted callout placed inside content. `danger` is announced as an alert, other tones as status.
 *
 * @example
 * ```tsx
 * <InlineAlert />
 * ```
 * @see {@link https://horizonui.dev/docs/components/inline-alert.md}
 */
export function InlineAlert(props: InlineAlertProps) {
  const demo = isDemo(props);
  const {
    tone = "warning", title = demo ? "Unsaved changes" : undefined, children = demo ? "3 files have changes that aren't committed." : undefined, icon, className, ref,
  } = props;
  return (
    <div
      ref={ref}
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex items-start gap-2.5 rounded-hz-card p-3 text-hz-base ring-1", TONE_TINT[tone], TONE_RING[tone], className)}
    >
      <span aria-hidden="true" className={cn("mt-0.5 shrink-0 [&_svg]:size-4", tone === "ai" && TONE_TEXT.ai)}>{icon ?? toneIcon(tone)}</span>
      <div className="min-w-0">
        {title && <div className="font-semibold">{title}</div>}
        {children && <div className={cn(title && "mt-0.5")}>{children}</div>}
      </div>
    </div>
  );
}
