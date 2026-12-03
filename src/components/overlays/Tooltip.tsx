import { Tooltip as RTooltip } from "radix-ui";
import { cn } from "../../lib/cn";
import { Portal } from "../foundations/Portal";
import { IconButton } from "../actions/IconButton";
import * as Icons from "../../icons/index";
import { isDemo } from "../../lib/demo";

export interface TooltipProps {
  content?: React.ReactNode;
  /** Keys shown muted after the text, e.g. `["⌘", "R"]`. Default `["⌘", "R"]` only for the zero-prop demo. */
  shortcut?: string[];
  side?: "top" | "right" | "bottom" | "left";
  /** The trigger. Must accept a ref and DOM props. */
  children?: React.ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  /** Open delay in ms; defaults to the provider's. */
  delay?: number;
  onOpenChange?: (open: boolean) => void;
  /** Merged onto the bubble. */
  className?: string;
}

/** Hover and focus label. Needs HorizonProvider (it owns the single Tooltip.Provider).
 *
 * @example
 * ```tsx
 * <Tooltip defaultOpen />
 * ```
 * @see {@link https://horizonui.dev/docs/components/tooltip.md}
 */
export function Tooltip(props: TooltipProps) {
  const demo = isDemo(props, ["side", "open", "defaultOpen", "delay"]);
  const {
    content,
    shortcut,
    side = "top",
    children = demo ? <IconButton tooltip={false} icon={<Icons.Play />} label="Run tests" /> : undefined,
    open,
    defaultOpen,
    delay,
    onOpenChange,
    className,
  } = props;
  // Zero-prop demo: "Run tests ⌘R". An explicit `content` carries a shortcut only when one is passed.
  const text = demo ? "Run tests" : content;
  const keys = shortcut ?? (demo ? ["⌘", "R"] : []);
  if (!children) return null; // nothing to anchor to
  return (
    <RTooltip.Root open={open} defaultOpen={defaultOpen} delayDuration={delay} onOpenChange={onOpenChange}>
      <RTooltip.Trigger asChild>{children}</RTooltip.Trigger>
      <Portal>
        <RTooltip.Content
          side={side}
          sideOffset={6}
          className={cn("z-50 inline-flex items-center gap-2 rounded-hz-control bg-hz-tooltip px-2.5 py-1.5 text-hz-sm text-hz-tooltip-fg shadow-hz-3 hz-overlay-motion", className)}
        >
          {text}
          {keys.length > 0 && (
            <span className="inline-flex gap-0.5 font-hz-mono opacity-60">
              {keys.map((k, i) => <span key={`${k}-${i}`}>{k}</span>)}
            </span>
          )}
        </RTooltip.Content>
      </Portal>
    </RTooltip.Root>
  );
}
