import { isDemo } from "../../lib/demo";
import { cn } from "../../lib/cn";
import { Button } from "./Button";

export interface ButtonGroupProps { children?: React.ReactNode; attached?: boolean; className?: string; ref?: React.Ref<HTMLDivElement> }

/** Attached: shared hairline, inner corners squared. */
const ATTACHED =
  "[&>*:not(:first-child)]:rounded-l-none [&>*:not(:last-child)]:rounded-r-none [&>*:not(:first-child)]:-ml-px [&>*:hover]:z-10 [&>*:focus-visible]:z-10";

/** Groups related buttons; `attached` joins them into one segmented bar. */
export function ButtonGroup(props: ButtonGroupProps) {
  const demo = isDemo(props, ["attached"]);
  const { children, attached, className, ref } = props;
  return (
    <div ref={ref} role="group" className={cn("inline-flex items-center", attached ? ATTACHED : "gap-2", className)}>
      {children ?? (demo ? (
        <>
          <Button>Day</Button>
          <Button>Week</Button>
          <Button>Month</Button>
        </>
      ) : null)}
    </div>
  );
}
