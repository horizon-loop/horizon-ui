import type { ReactElement, ReactNode, Ref } from "react";
import { HoverCard as RHoverCard } from "radix-ui";
import { cn } from "../../lib/cn";
import { LAYER } from "../../lib/layers";
import { useControllable } from "../../lib/useControllable";
import { ResourceChip } from "../data/ResourceChip";
import { Portal } from "../foundations/Portal";
import type { PopoverProps } from "./Popover";
import { isDemo } from "../../lib/demo";

export interface HoverCardProps {
  /** Element that reveals the card on hover or focus; default is a ResourceChip. */
  trigger?: ReactElement;
  children?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Delay before opening, in ms. Default 400. */
  openDelay?: number;
  side?: PopoverProps["side"];
  /** Merged onto the content element. */
  className?: string;
  /** The content element. */
  ref?: Ref<HTMLDivElement>;
  /** Portal target. Defaults to the document body. */
  container?: HTMLElement | null;
}

const SURFACE = "bg-hz-overlay text-hz-fg rounded-hz-card shadow-hz-3 hz-overlay-motion";

const STATS = [["Uptime", "99.98%"], ["Latency", "42 ms"], ["Deploys", "18"]] as const;

/** Rich preview shown on hover or focus of its trigger. Content renders through Portal; `ref` is the content element.
 *
 * @example
 * ```tsx
 * <HoverCard defaultOpen />
 * ```
 * @see {@link https://horizonui.dev/docs/components/hover-card.md}
 */
export function HoverCard(props: HoverCardProps) {
  const demo = isDemo(props, ["openDelay", "container"]);
  const {
    trigger = demo ? <ResourceChip name="payments-service" onClick={() => {}} /> : undefined,
    children = demo ? (
      <div className="flex flex-col gap-3">
        <div>
          <div className="text-hz-md font-semibold">payments-service</div>
          <div className="mt-0.5 text-hz-md text-hz-fg-muted">Handles invoices, refunds and ledger sync.</div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {STATS.map(([label, value]) => (
            <div key={label} data-hz-stat="" className="flex flex-col gap-0.5">
              <span className="text-hz-xs text-hz-fg-subtle">{label}</span>
              <span className="text-hz-md font-medium hz-tabular">{value}</span>
            </div>
          ))}
        </div>
      </div>
    ) : undefined,
    open, defaultOpen, onOpenChange, openDelay = 400, side = "bottom", className, ref, container,
  } = props;
  const [isOpen, setOpen] = useControllable<boolean>({ value: open, defaultValue: defaultOpen ?? false, onChange: onOpenChange });
  if (!trigger) return null; // nothing to anchor to
  return (
    <RHoverCard.Root open={isOpen} onOpenChange={setOpen} openDelay={openDelay} closeDelay={150}>
      <RHoverCard.Trigger asChild>{trigger}</RHoverCard.Trigger>
      <Portal container={container}>
        <RHoverCard.Content ref={ref} side={side} align="start" sideOffset={8} collisionPadding={8} className={cn(LAYER.overlay, "w-[300px] p-4", SURFACE, className)}>
          {children}
        </RHoverCard.Content>
      </Portal>
    </RHoverCard.Root>
  );
}
