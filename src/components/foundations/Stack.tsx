import { cn } from "../../lib/cn";

type Gap = 0 | 1 | 2 | 3 | 4 | 6 | 8;
type Align = "start" | "center" | "end" | "stretch";

const GAP: Record<Gap, string> = {
  0: "gap-0", 1: "gap-1", 2: "gap-2", 3: "gap-3", 4: "gap-4", 6: "gap-6", 8: "gap-8",
};
const ALIGN: Record<Align, string> = {
  start: "items-start", center: "items-center", end: "items-end", stretch: "items-stretch",
};
const JUSTIFY = {
  start: "justify-start", center: "justify-center", end: "justify-end", between: "justify-between",
} as const;

export interface StackProps extends React.HTMLAttributes<HTMLDivElement> {
  gap?: Gap;
  align?: Align;
  ref?: React.Ref<HTMLDivElement>;
}

/** Vertical flex layout with a fixed gap scale.
 *
 * @example
 * ```tsx
 * <Stack gap={3}>
 *   <Stack gap={1}>
 *     <span className="text-hz-md font-medium text-hz-fg">Build #1284</span>
 *     <span className="text-hz-xs text-hz-fg-subtle">Succeeded in 14s</span>
 *   </Stack>
 *   <Inline gap={2} justify="between">
 *     <span className="text-hz-sm text-hz-fg-muted">Branch</span>
 *     <span className="font-hz-mono text-hz-sm text-hz-fg">feature/rate-table</span>
 *   </Inline>
 *   <Inline gap={2} justify="between">
 *     <span className="text-hz-sm text-hz-fg-muted">Tests</span>
 *     <span className="font-hz-mono text-hz-sm text-hz-fg">42 passed</span>
 *   </Inline>
 * </Stack>
 * ```
 * @see {@link https://horizonui.dev/docs/components/stack.md}
 */
export function Stack({ gap = 2, align = "stretch", className, ref, ...rest }: StackProps) {
  return <div ref={ref} className={cn("flex flex-col", GAP[gap], ALIGN[align], className)} {...rest} />;
}

export interface InlineProps extends StackProps {
  justify?: keyof typeof JUSTIFY;
  wrap?: boolean;
}

/** Horizontal flex layout; cross-axis alignment defaults to center.
 *
 * @example
 * ```tsx
 * const chip = "bg-hz-inset rounded-hz-chip px-2 py-1 text-hz-sm text-hz-fg";
 *
 * <Inline gap={2}>
 *   <span className={chip}>main</span>
 *   <span className={chip}>+12 −4</span>
 *   <span className={chip}>3 files</span>
 * </Inline>
 * ```
 * @see {@link https://horizonui.dev/docs/components/inline.md}
 */
export function Inline({ gap = 2, align = "center", justify = "start", wrap = false, className, ref, ...rest }: InlineProps) {
  return (
    <div
      ref={ref}
      className={cn("flex flex-row", GAP[gap], ALIGN[align], JUSTIFY[justify], wrap && "flex-wrap", className)}
      {...rest}
    />
  );
}
