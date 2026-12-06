import { useRef, useState } from "react";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import { isDemo } from "../../lib/demo";

export interface SplitPaneProps {
  orientation?: "horizontal" | "vertical";
  defaultSize?: number;
  size?: number;
  onSizeChange?: (px: number) => void;
  min?: number;
  max?: number;
  /** Which pane `size` belongs to; the other fills the rest. Default `first`. */
  fixed?: "first" | "second";
  /** Floating-panel layout: no pane padding or text styling, and the divider is a 6px transparent gap that shows a line on hover, focus and drag. Either way the divider's pointer target is 24px across, centred on the line. */
  bare?: boolean;
  /** Hides the sized pane (size 0, no divider) while keeping the tree stable; with `animated` it slides open and shut. */
  collapsed?: boolean;
  /** Transition the sized pane's width or height when it changes (collapse, keyboard step). Not applied during drags; motion-reduced globally. */
  animated?: boolean;
  first?: React.ReactNode;
  second?: React.ReactNode;
  /** Accessible name of the divider (the separator), e.g. "Resize sidebar". */
  "aria-label"?: string;
  className?: string;
  ref?: React.Ref<HTMLDivElement>;
}

/** Two resizable panes with a 1px divider and a 24px hit area centred on it (WCAG 2.5.8); arrow keys resize by 16px.
 * `size` belongs to the `fixed` pane (first by default); with `fixed="second"` the divider moves opposite to the arrow keys' direction of growth.
 * `bare` is the floating-panel layout: unpadded panes and a 6px transparent divider that shows a line on hover and drag and a focus ring on keyboard focus.
 * `collapsed` hides the fixed pane and its divider (keeping the tree stable); with `animated` the size change transitions.
 *
 * @example
 * ```tsx
 * const Explorer = () => (
 *   <div className="p-3 text-hz-sm text-hz-fg-muted">
 *     <div className="hz-caps text-hz-xs text-hz-fg-subtle mb-2">Explorer</div>
 *     <div>InvoiceService.kt</div>
 *     <div>RateTable.kt</div>
 *     <div>TaxRule.kt</div>
 *   </div>
 * );
 *
 * const Editor = () => (
 *   <div className="p-3 font-hz-mono text-hz-sm text-hz-fg">
 *     <div>class InvoiceService(</div>
 *     <div>&nbsp;&nbsp;private val rates: RateTable,</div>
 *     <div>)</div>
 *   </div>
 * );
 *
 * <SplitPane defaultSize={150} min={80} max={260} aria-label="Resize explorer" first={<Explorer />} second={<Editor />} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/split-pane.md}
 */
export function SplitPane(props: SplitPaneProps) {
  const demo = isDemo(props, ["defaultSize", "size", "min", "max", "fixed", "bare", "collapsed", "animated"]);
  const {
    orientation = "horizontal",
    defaultSize,
    size,
    onSizeChange,
    min = 160,
    max = 640,
    fixed = "first",
    bare = false,
    collapsed = false,
    animated = false,
    first = demo ? "Explorer" : undefined,
    second = demo ? "Editor" : undefined,
    "aria-label": ariaLabel,
    className,
    ref,
  } = props;
  const [value, setValue] = useControllable({ value: size, defaultValue: defaultSize ?? 280, onChange: onSizeChange });
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const current = clamp(value);
  const horizontal = orientation === "horizontal";
  const [dragging, setDragging] = useState(false);
  const start = useRef({ pos: 0, size: 0 });
  const sign = fixed === "second" ? -1 : 1;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    start.current = { pos: horizontal ? e.clientX : e.clientY, size: current };
    setDragging(true);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const delta = (horizontal ? e.clientX : e.clientY) - start.current.pos;
    setValue(clamp(start.current.size + sign * delta));
  };
  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    setDragging(false);
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = current + 16 * sign;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = current - 16 * sign;
    else if (e.key === "Home") next = min;
    else if (e.key === "End") next = max;
    if (next === null) return;
    e.preventDefault();
    setValue(clamp(next));
  };

  const sized = collapsed ? 0 : current;
  const sizeStyle: React.CSSProperties = {
    ...(horizontal ? { width: sized } : { height: sized }),
    ...(animated && !dragging ? { transition: `${horizontal ? "width" : "height"} var(--hz-dur-2) var(--hz-ease-out)` } : null),
  };
  const PANE = bare ? "flex min-h-0 min-w-0 [&>*]:min-w-0 [&>*]:flex-1" : "min-h-0 min-w-0 overflow-auto text-hz-sm text-hz-fg-muted p-3";
  const pane = (which: "first" | "second", node: React.ReactNode) => (
    <div
      aria-hidden={collapsed && which === fixed ? true : undefined}
      className={cn(PANE, which === fixed ? "shrink-0" : "flex-1", bare && "overflow-hidden")}
      style={which === fixed ? sizeStyle : undefined}
    >
      {node}
    </div>
  );

  return (
    <div ref={ref} className={cn("flex size-full min-h-0 min-w-0", horizontal ? "flex-row" : "flex-col", className)}>
      {pane("first", first)}
      {!collapsed && (
      /* The separator is the pointer target, a fixed 24px across at every spacing scale; negative margins keep its layout
         footprint at the visible width (the 1px line, or the 1.5-unit bare gap), and the line is drawn in place (a
         pseudo-element, or the bare accent span). */
      <div
        role="separator"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-orientation={horizontal ? "vertical" : "horizontal"}
        aria-valuenow={current}
        aria-valuemin={min}
        aria-valuemax={max}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
        className={cn(
          "relative z-10 shrink-0 touch-none outline-none",
          horizontal ? "w-[24px] cursor-col-resize" : "h-[24px] cursor-row-resize",
          bare
            ? cn("group", horizontal ? "mx-[calc(var(--spacing)*0.75_-_12px)]" : "my-[calc(var(--spacing)*0.75_-_12px)]")
            : cn(
              "before:absolute",
              horizontal ? "-mx-[11.5px] before:inset-y-0 before:left-[11.5px] before:w-px" : "-my-[11.5px] before:inset-x-0 before:top-[11.5px] before:h-px",
              dragging ? "before:bg-hz-accent" : "before:bg-hz-line focus-visible:before:bg-hz-accent hover:before:bg-hz-accent",
            ),
        )}
      >
        {bare && (
          <span
            className={cn(
              "absolute rounded-full bg-hz-accent opacity-0 hz-transition group-hover:opacity-100 group-focus-visible:opacity-100",
              horizontal ? "inset-y-0 left-1/2 w-0.5 -translate-x-1/2" : "inset-x-0 top-1/2 h-0.5 -translate-y-1/2",
              dragging && "opacity-100",
            )}
          />
        )}
      </div>
      )}
      {pane("second", second)}
    </div>
  );
}
