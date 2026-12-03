import { ScrollArea as RScrollArea } from "radix-ui";
import { cn } from "../../lib/cn";

export interface ScrollAreaProps {
  className?: string;
  viewportClassName?: string;
  children?: React.ReactNode;
  maxHeight?: number | string;
  ref?: React.Ref<HTMLDivElement>;
}

/** Radix scroll area with a thin overlay thumb that fades in on hover.
 *
 * @example
 * ```tsx
 * const FILES = [
 *   "billing/InvoiceService.kt", "billing/RateTable.kt", "billing/RateTableTest.kt", "billing/TaxRule.kt",
 *   "billing/Currency.kt", "billing/LineItem.kt", "billing/Discount.kt", "billing/InvoiceRepository.kt",
 *   "billing/PaymentGateway.kt", "billing/Refund.kt", "billing/Statement.kt", "billing/Ledger.kt",
 *   "billing/Proration.kt", "billing/Subscription.kt", "billing/Webhook.kt", "billing/Audit.kt",
 * ];
 *
 * <>
 *   <ScrollArea className="rounded-hz-field bg-hz-inset" maxHeight={140}>
 *     <div className="p-3">
 *       {FILES.map((f) => (
 *         <div key={f} className="flex items-center gap-2 py-0.5">
 *           <FileIcon kind="kotlin" size={14} />
 *           <span className="font-hz-mono text-hz-sm text-hz-fg-muted">{f}</span>
 *         </div>
 *       ))}
 *     </div>
 *   </ScrollArea>
 *   <div className="text-hz-xs text-hz-fg-subtle mt-2">16 files · maxHeight 140, scrollbar appears on hover</div>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/scroll-area.md}
 */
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
