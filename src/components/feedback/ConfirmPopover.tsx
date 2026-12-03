import { useId } from "react";
import { Popover } from "radix-ui";
import { LAYER, ignoreToaster } from "../../lib/layers";
import { cn } from "../../lib/cn";
import { Button } from "../actions/Button";
import { Portal } from "../foundations/Portal";
import { isDemo } from "../../lib/demo";

export interface ConfirmPopoverProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "accent";
  onConfirm?: () => void;
  /** The trigger element. */
  children?: React.ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

const overlaySurface = "bg-hz-overlay text-hz-fg rounded-hz-card shadow-hz-3 hz-overlay-motion";

/** Compact "are you sure" popover anchored to its trigger. Content renders through Portal.
 *
 * @example
 * ```tsx
 * <ConfirmPopover defaultOpen />
 * ```
 * @see {@link https://horizonui.dev/docs/components/confirm-popover.md}
 */
export function ConfirmPopover(props: ConfirmPopoverProps) {
  const demo = isDemo(props);
  const {
    title = demo ? "Delete branch feature/rate-table?" : undefined, description = demo ? "This can't be undone." : undefined,
    confirmLabel = demo ? "Delete" : "Confirm", cancelLabel = "Cancel", tone = "danger", onConfirm,
    children = demo ? <Button variant="ghost" className="text-hz-danger-fg hover:text-hz-danger-fg">Delete branch</Button> : undefined,
    open, defaultOpen, onOpenChange, className,
  } = props;
  const titleId = useId();
  return (
    <Popover.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <Popover.Trigger asChild>{children}</Popover.Trigger>
      <Portal>
        <Popover.Content onPointerDownOutside={ignoreToaster} onInteractOutside={ignoreToaster} align="start" sideOffset={6} aria-labelledby={titleId} className={cn(LAYER.overlay, "w-[280px] p-3", overlaySurface, className)}>
          <div id={titleId} className="text-hz-md font-medium">{title}</div>
          {description && <div className="mt-1 text-hz-sm text-hz-fg-muted">{description}</div>}
          <div className="mt-3 flex justify-end gap-2">
            <Popover.Close asChild><Button variant="ghost" size="sm">{cancelLabel}</Button></Popover.Close>
            <Popover.Close asChild><Button variant={tone === "danger" ? "danger" : "accent"} size="sm" onClick={onConfirm}>{confirmLabel}</Button></Popover.Close>
          </div>
        </Popover.Content>
      </Portal>
    </Popover.Root>
  );
}
