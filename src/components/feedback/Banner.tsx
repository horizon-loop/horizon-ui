import { useEffect, useState } from "react";
import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { TONE_TEXT, TONE_TINT, toneIcon } from "../../lib/tone";
import type { Tone } from "../../lib/types";
import { useControllable } from "../../lib/useControllable";
import { useReducedMotion } from "../../lib/useReducedMotion";
import { useHorizon } from "../foundations/HorizonProvider";
import { IconButton } from "../actions/IconButton";
import * as Icons from "../../icons/index";
import { isDemo } from "../../lib/demo";

export interface BannerProps {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  /** Visible state (controlled / uncontrolled). Dismissing collapses the strip, then unmounts it. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Sugar for `onOpenChange(false)`: called when the user dismisses. */
  onDismiss?: () => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const COLLAPSE_MS = 200;

/** Full-width status strip. Dismissing collapses it out of the layout, then unmounts it.
 *
 * @example
 * ```tsx
 * <Banner />
 * ```
 * @see {@link https://horizonui.dev/docs/components/banner.md}
 */
export function Banner(props: BannerProps) {
  const demo = isDemo(props);
  const {
    tone = "info", title = demo ? "Sync paused" : undefined, children = demo ? "Updating project dependencies. Some features are limited." : undefined,
    action, open: openProp, defaultOpen = true, onOpenChange, onDismiss, className, ref,
  } = props;
  const [open, setOpen] = useControllable<boolean>({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  const closing = !open;
  const [gone, setGone] = useState(!open);
  const { reducedMotion } = useHorizon();
  const reduced = useReducedMotion() || reducedMotion;
  useEffect(() => {
    if (!closing) { setGone(false); return; }
    const t = setTimeout(() => setGone(true), reduced ? 0 : COLLAPSE_MS);
    return () => clearTimeout(t);
  }, [closing, reduced]);
  if (gone) return null;
  return (
    <div
      ref={ref}
      role={tone === "danger" ? "alert" : "status"}
      className={cn("grid transition-[grid-template-rows] duration-[var(--hz-dur-2)] ease-[var(--hz-ease-out)]", closing ? "grid-rows-[0fr]" : "grid-rows-[1fr]", className)}
    >
      <div className="min-h-0 overflow-hidden">
        <div className={cn("flex w-full items-center gap-3 px-4 py-2 text-hz-base", TONE_TINT[tone])}>
          <span aria-hidden="true" className={cn("shrink-0 [&_svg]:size-4", tone === "ai" && TONE_TEXT.ai)}>{toneIcon(tone)}</span>
          <div className="min-w-0 flex-1">
            {title && <span className="font-semibold">{title}</span>}
            {title && children && " "}
            {children && <span>{children}</span>}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
          <IconButton
            variant="ghost" size="sm" tooltip={false} label="Dismiss" icon={<Icons.Close />}
            className="shrink-0 text-current hover:text-current"
            onClick={() => { onDismiss?.(); setOpen(false); }}
          />
        </div>
      </div>
    </div>
  );
}
