import { cn } from "../../lib/cn";

export interface GrooveProps {
  orientation?: "vertical" | "horizontal";
  className?: string;
  ref?: React.Ref<HTMLSpanElement>;
}

/** Engraved separator between groups inside a Tray. */
export function Groove({ orientation = "vertical", className, ref }: GrooveProps) {
  return orientation === "vertical" ? (
    <span ref={ref} role="separator" aria-orientation="vertical" className={cn("block h-6 w-0.5 shrink-0 rounded-full bg-hz-groove", className)} />
  ) : (
    <span ref={ref} role="separator" aria-orientation="horizontal" className={cn("block h-0.5 w-full shrink-0 bg-hz-groove-h", className)} />
  );
}
