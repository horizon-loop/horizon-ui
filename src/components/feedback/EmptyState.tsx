import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { Button } from "../actions/Button";
import { isDemo } from "../../lib/demo";

export interface EmptyStateProps {
  icon?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  /** Pass `null` to omit the default action. */
  actions?: ReactNode;
  size?: "sm" | "md";
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const SIZE = { sm: "gap-2 px-4 py-6", md: "gap-3 px-6 py-12" } as const;

/** Centred placeholder for a view with nothing to show.
 *
 * @example
 * ```tsx
 * <EmptyState />
 * ```
 * @see {@link https://horizonui.dev/docs/components/empty-state.md}
 */
export function EmptyState(props: EmptyStateProps) {
  const demo = isDemo(props);
  const {
    icon = demo ? <Icons.Inbox /> : undefined, title = demo ? "No problems found" : undefined, description = demo ? "Run checks to analyze the project." : undefined,
    actions = demo ? <Button variant="primary">Run checks</Button> : undefined, size = "md", className, ref,
  } = props;
  return (
    <div ref={ref} className={cn("flex flex-col items-center text-center hz-animate-slide-up", SIZE[size], className)}>
      {icon && <div aria-hidden="true" className="grid size-10 place-items-center rounded-hz-card bg-hz-hover-2 text-hz-fg-muted [&_svg]:size-5">{icon}</div>}
      {title && <div className="text-hz-md font-semibold text-hz-fg">{title}</div>}
      {description && <div className="max-w-xs text-hz-base text-hz-fg-muted">{description}</div>}
      {actions && <div className="mt-1 flex items-center gap-2">{actions}</div>}
    </div>
  );
}
