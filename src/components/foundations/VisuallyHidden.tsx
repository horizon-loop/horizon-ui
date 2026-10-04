import { cn } from "../../lib/cn";
import { isDemo } from "../../lib/demo";

export function VisuallyHidden(props: { children?: React.ReactNode; className?: string; ref?: React.Ref<HTMLSpanElement> }) {
  const { children = isDemo(props) ? "Hidden label" : undefined, className, ref } = props;
  return <span ref={ref} className={cn("sr-only", className)}>{children}</span>;
}
