import { cn } from "../../lib/cn";

/** 2px streaming caret. Solid while text arrives; `idle` blinks (waiting for the first token). Decorative. */
export function Caret({ idle, className }: { idle?: boolean; className?: string }) {
  return <span data-hz-caret="" aria-hidden="true" className={cn("ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 bg-hz-ai-2", idle && "hz-animate-caret", className)} />;
}
