import { cn } from "../../lib/cn";

export interface DividerProps {
  orientation?: "horizontal" | "vertical";
  /** Line style of a plain horizontal divider. Default solid. */
  variant?: "solid" | "dashed";
  label?: React.ReactNode;
  className?: string;
  ref?: React.Ref<HTMLDivElement>;
}

/** 1px hairline; with a label the line splits around the text.
 *
 * @example
 * ```tsx
 * <Stack gap={3}>
 *   <span className="text-hz-sm text-hz-fg">InvoiceService.kt</span>
 *   <Divider />
 *   <span className="text-hz-sm text-hz-fg-muted">RateTable.kt</span>
 * </Stack>
 * ```
 * @see {@link https://horizonui.dev/docs/components/divider.md}
 */
export function Divider({ orientation = "horizontal", variant = "solid", label, className, ref }: DividerProps) {
  if (orientation === "vertical") {
    return <div ref={ref} role="separator" aria-orientation="vertical" className={cn("w-px self-stretch shrink-0 bg-hz-line", className)} />;
  }
  if (label != null) {
    return (
      <div ref={ref} role="separator" aria-label={typeof label === "string" ? label : undefined} className={cn("flex items-center gap-3", className)}>
        <span className="h-px flex-1 bg-hz-line" />
        <span className="text-hz-xs text-hz-fg-subtle uppercase tracking-wide">{label}</span>
        <span className="h-px flex-1 bg-hz-line" />
      </div>
    );
  }
  if (variant === "dashed") return <div ref={ref} role="separator" className={cn("w-full shrink-0 border-t border-dashed border-hz-line-strong", className)} />;
  return <div ref={ref} role="separator" className={cn("h-px w-full shrink-0 bg-hz-line", className)} />;
}
