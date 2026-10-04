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

/** Vertical flex layout with a fixed gap scale. */
export function Stack({ gap = 2, align = "stretch", className, ref, ...rest }: StackProps) {
  return <div ref={ref} className={cn("flex flex-col", GAP[gap], ALIGN[align], className)} {...rest} />;
}

export interface InlineProps extends StackProps {
  justify?: keyof typeof JUSTIFY;
  wrap?: boolean;
}

/** Horizontal flex layout; cross-axis alignment defaults to center. */
export function Inline({ gap = 2, align = "center", justify = "start", wrap = false, className, ref, ...rest }: InlineProps) {
  return (
    <div
      ref={ref}
      className={cn("flex flex-row", GAP[gap], ALIGN[align], JUSTIFY[justify], wrap && "flex-wrap", className)}
      {...rest}
    />
  );
}
