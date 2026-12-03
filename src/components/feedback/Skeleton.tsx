import type { Ref } from "react";
import { cn } from "../../lib/cn";

export interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  radius?: "chip" | "control" | "card" | "full";
  /** Rows of placeholder text; the last is 60% wide. Default 3, or 1 when a width or height is given. */
  lines?: number;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const RADIUS: Record<NonNullable<SkeletonProps["radius"]>, string> = {
  chip: "rounded-hz-chip",
  control: "rounded-hz-control",
  card: "rounded-hz-card",
  full: "rounded-full",
};

/** Loading placeholder. Decorative (`aria-hidden`): label the busy region itself.
 *
 * @example
 * ```tsx
 * <Skeleton />
 * ```
 * @see {@link https://horizonui.dev/docs/components/skeleton.md}
 */
export function Skeleton({ width, height, radius = "chip", lines, className, ref }: SkeletonProps) {
  const n = Math.max(1, lines ?? (width !== undefined || height !== undefined ? 1 : 3));
  if (n === 1) {
    return (
      <div
        ref={ref}
        aria-hidden="true"
        className={cn("hz-animate-skeleton", height === undefined && "h-2.5", RADIUS[radius], className)}
        style={{ width: width ?? "100%", height }}
      />
    );
  }
  return (
    <div ref={ref} aria-hidden="true" className={cn("flex flex-col gap-2", className)} style={{ width: width ?? "100%" }}>
      {Array.from({ length: n }, (_, i) => (
        <div
          key={i}
          className={cn("hz-animate-skeleton", height === undefined && "h-2.5", RADIUS[radius])}
          style={{ width: i === n - 1 ? "60%" : "100%", height }}
        />
      ))}
    </div>
  );
}
