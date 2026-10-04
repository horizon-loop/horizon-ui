import { ScrollArea as RScrollArea } from "radix-ui";
import { cn } from "../../lib/cn";

export interface ScrollAreaProps {
  className?: string;
  viewportClassName?: string;
  children?: React.ReactNode;
  maxHeight?: number | string;
  ref?: React.Ref<HTMLDivElement>;
}

/** Radix scroll area with a thin overlay thumb that fades in on hover. */
export function ScrollArea({ className, viewportClassName, children, maxHeight, ref }: ScrollAreaProps) {
  const bar = "flex touch-none select-none p-0.5 opacity-0 transition-opacity duration-150 data-[state=visible]:opacity-100";
  return (
    <RScrollArea.Root ref={ref} type="hover" className={cn("relative overflow-hidden", className)}>
      <RScrollArea.Viewport className={cn("size-full rounded-[inherit]", viewportClassName)} style={maxHeight !== undefined ? { maxHeight } : undefined}>
        {children}
      </RScrollArea.Viewport>
      <RScrollArea.Scrollbar forceMount orientation="vertical" className={cn(bar, "w-2.5 flex-col")}>
        <RScrollArea.Thumb className="relative flex-1 rounded-full bg-hz-fg/20 hover:bg-hz-fg/35" />
      </RScrollArea.Scrollbar>
      <RScrollArea.Scrollbar forceMount orientation="horizontal" className={cn(bar, "h-2.5 flex-row")}>
        <RScrollArea.Thumb className="relative flex-1 rounded-full bg-hz-fg/20 hover:bg-hz-fg/35" />
      </RScrollArea.Scrollbar>
      <RScrollArea.Corner />
    </RScrollArea.Root>
  );
}
