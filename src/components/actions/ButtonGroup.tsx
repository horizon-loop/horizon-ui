import { isDemo } from "../../lib/demo";
import { cn } from "../../lib/cn";
import { Button } from "./Button";

export interface ButtonGroupProps { children?: React.ReactNode; attached?: boolean; className?: string; ref?: React.Ref<HTMLDivElement> }

/** Attached: shared hairline, inner corners squared. Each button overlaps its predecessor by 1px (`-ml-px`), and the
 * next ring covers 2px of a button's trailing edge, so every labelled button but the last moves 1px of padding from
 * its start to its end: the label sits centred between its hairlines (Sm 11/11, Md 13/13, Lg 17/17; GPUI `trim_start`).
 * Square icon buttons (`px-0`) are left alone. */
const ATTACHED =
  "[&>*:not(:first-child)]:rounded-l-none [&>*:not(:last-child)]:rounded-r-none [&>*:not(:first-child)]:-ml-px [&>*:hover]:z-10 [&>*:focus-visible]:z-10 " +
  "[&>.h-hz-control-sm:not(:last-child):not(.px-0)]:ps-[11px] [&>.h-hz-control-sm:not(:last-child):not(.px-0)]:pe-[13px] " +
  "[&>.h-hz-control-md:not(:last-child):not(.px-0)]:ps-[13px] [&>.h-hz-control-md:not(:last-child):not(.px-0)]:pe-[15px] " +
  "[&>.h-hz-control-lg:not(:last-child):not(.px-0)]:ps-[17px] [&>.h-hz-control-lg:not(:last-child):not(.px-0)]:pe-[19px]";

/** Groups related buttons; `attached` joins them into one segmented bar.
 *
 * @example
 * ```tsx
 * <>
 *   <ButtonGroup attached>
 *     <Button>Day</Button>
 *     <Button>Week</Button>
 *     <Button>Month</Button>
 *   </ButtonGroup>
 *   <ButtonGroup attached>
 *     <Button size="sm" leading={<Icons.Undo />}>Undo</Button>
 *     <Button size="sm" leading={<Icons.Redo />}>Redo</Button>
 *   </ButtonGroup>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/button-group.md}
 */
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
