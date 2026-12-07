import { useRef } from "react";
import type { ReactElement, ReactNode, Ref } from "react";
import { Popover as RPopover } from "radix-ui";
import { cn } from "../../lib/cn";
import { LAYER, ignoreToaster } from "../../lib/layers";
import { ownsEscape } from "../../lib/ownsEscape";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { IconButton } from "../actions/IconButton";
import { Button } from "../actions/Button";
import { Checkbox } from "../inputs/Checkbox";
import { FormField } from "../inputs/FormField";
import { Select } from "../inputs/Select";
import { Portal } from "../foundations/Portal";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { AgentPart, useAgentNode } from "../../lib/useAgentNode";

export interface PopoverProps {
  open?: boolean;
  defaultOpen?: boolean;
  /** Open or closed, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  /** Element that toggles the popover; default is a "Filter" icon button. */
  trigger?: ReactElement;
  children?: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  /** Show a pointer toward the trigger. Default false. */
  arrow?: boolean;
  /** Content width in px. Default 280. */
  width?: number;
  /** Accessible name of the dialog. Default "Options". */
  "aria-label"?: string;
  /** Merged onto the content element. */
  className?: string;
  /** The content element. */
  ref?: Ref<HTMLDivElement>;
  /** Portal target. Defaults to the document body; a transformed element keeps the popover inside it (docs, mocks). The
   * container is also the collision boundary: inside a mock the popover avoids the mock's edges (and the viewport's). */
  container?: HTMLElement | null;
  /** Default true: flips and shifts to stay inside the collision boundary and the viewport. `false` keeps the declared side
   * and alignment, for a popover pinned open in a mock. */
  avoidCollisions?: boolean;
}

const SURFACE = "bg-hz-overlay text-hz-fg rounded-hz-card shadow-hz-3 hz-overlay-motion";

/** Anchored panel opened from a trigger. Content renders through Portal; `ref` is the content element.
 *
 * @example
 * ```tsx
 * <Popover defaultOpen side="right" />
 * ```
 * @see {@link https://horizonui.dev/docs/components/popover.md}
 */
export function Popover(props: PopoverProps) {
  const demo = isDemo(props, ["arrow", "width", "container", "avoidCollisions"]);
  const {
    open, defaultOpen, onOpenChange,
    trigger = demo ? <IconButton variant="secondary" icon={<Icons.Filter />} label="Filter" /> : undefined,
    children = demo ? (
      <div className="flex flex-col gap-3">
        <FormField label="Status">
          <Select defaultValue="open" options={[{ value: "open", label: "Open" }, { value: "closed", label: "Closed" }]} />
        </FormField>
        <Checkbox defaultChecked>Assigned to me</Checkbox>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm">Reset</Button>
          <Button variant="primary" size="sm">Apply</Button>
        </div>
      </div>
    ) : undefined,
    side = "bottom", align = "start", arrow = false, width = 280, className, ref, container, avoidCollisions = true, "aria-label": ariaLabel = "Options",
  } = props;
  const [isOpen, setOpen] = useControllable<boolean>({ value: open, defaultValue: defaultOpen ?? false, onChange: onOpenChange });
  // Open on its first render (docs, mocks, a page load): focus stays where it is, so it neither jumps the page nor closes
  // another open popover. Opened by the user, it moves focus into the content as usual.
  const startedOpen = useRef(isOpen);
  const onOpenAutoFocus = (e: Event) => { if (startedOpen.current) e.preventDefault(); startedOpen.current = false; };
  const triggerEl = useRef<HTMLButtonElement>(null);
  useAgentNode(() => ({ kind: "Popover", element: triggerEl, state: { open: isOpen }, set: setOpen }));
  if (!trigger) return null; // nothing to anchor to
  return (
    <RPopover.Root open={isOpen} onOpenChange={(o) => setOpen(o)}>
      {/* The trigger is the popover's part: the popover registers with an agent bridge, not its button. */}
      <AgentPart.Provider value>
        <RPopover.Trigger asChild ref={triggerEl}>{trigger}</RPopover.Trigger>
      </AgentPart.Provider>
      <Portal container={container}>
        <RPopover.Content ref={ref} aria-label={ariaLabel} side={side} align={align} sideOffset={arrow ? 8 : 6} collisionPadding={8} collisionBoundary={container ?? undefined} avoidCollisions={avoidCollisions} onOpenAutoFocus={onOpenAutoFocus} onEscapeKeyDown={(e) => { if (ownsEscape(e)) e.preventDefault(); }} onPointerDownOutside={ignoreToaster} onInteractOutside={ignoreToaster} style={{ width }} className={cn(LAYER.overlay, "p-3 text-hz-md", SURFACE, className)}>
          {children}
          {arrow && <RPopover.Arrow data-hz-arrow="" width={14} height={7} className="fill-hz-overlay" />}
        </RPopover.Content>
      </Portal>
    </RPopover.Root>
  );
}
