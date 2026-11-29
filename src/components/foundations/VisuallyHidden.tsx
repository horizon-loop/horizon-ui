import { cn } from "../../lib/cn";
import { isDemo } from "../../lib/demo";

/** Text for screen readers only: kept in the accessibility tree, hidden on screen (an icon-only control's label, a state a colour already shows). */
export function VisuallyHidden(props: { children?: React.ReactNode; className?: string; ref?: React.Ref<HTMLSpanElement> }) {
  const { children = isDemo(props) ? "Hidden label" : undefined, className, ref } = props;
  return <span ref={ref} className={cn("sr-only", className)}>{children}</span>;
}
