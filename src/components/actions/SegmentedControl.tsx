import { ToggleGroup } from "radix-ui";
import { useRef } from "react";
import { cn } from "../../lib/cn";
import { DISABLED, DISABLED_ATTR } from "../../lib/disabled";
import type { ControlSize, ControlState } from "../../lib/types";
import { useControllable } from "../../lib/useControllable";
import { setRefs } from "../../lib/setRefs";
import { useSlidingBox } from "../../lib/useSlidingBox";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { itemsOf, useAgentNode } from "../../lib/useAgentNode";

export interface SegmentedOption { value: string; label: React.ReactNode; icon?: React.ReactNode; disabled?: boolean }

export interface SegmentedControlProps {
  options?: SegmentedOption[];
  value?: string;
  defaultValue?: string;
  /** The chosen value, with who chose it (`details.source`); `details.cancel()` keeps the current one. */
  onValueChange?: (v: string, details: ChangeDetails) => void;
  size?: ControlSize;
  disabled?: boolean;
  /** Renders a hover, pressed or focused look statically (mocks, docs): hover and pressed act on the sliding key. */
  state?: ControlState;
  className?: string;
  "aria-label"?: string;
  ref?: React.Ref<HTMLDivElement>;
}

const DEFAULT_OPTIONS: SegmentedOption[] = [
  { value: "code", label: "Code" },
  { value: "split", label: "Split" },
  { value: "preview", label: "Preview" },
];

const ITEM: Record<ControlSize, string> = {
  sm: "h-5 px-2.5 text-hz-xs [&_svg]:size-3",
  md: "h-6 px-3 text-hz-sm [&_svg]:size-3.5",
  lg: "h-[30px] px-4 text-hz-base [&_svg]:size-4",
};

/** Exclusive choice in a pill well; a raised keycap slides to the selection.
 *
 * @example
 * ```tsx
 * const OPTIONS = [{ value: "code", label: "Code" }, { value: "split", label: "Split" }, { value: "preview", label: "Preview" }];
 *
 * <>
 *   <SegmentedControl options={OPTIONS} size="sm" defaultValue="code" aria-label="View small" />
 *   <SegmentedControl options={OPTIONS} defaultValue="split" aria-label="View" />
 *   <SegmentedControl options={OPTIONS} size="lg" defaultValue="preview" aria-label="View large" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/segmented-control.md}
 */
export function SegmentedControl(props: SegmentedControlProps) {
  const demo = isDemo(props);
  const {
    options = demo ? DEFAULT_OPTIONS : [],
    value,
    defaultValue,
    onValueChange,
    size = "md",
    disabled,
    state,
    className,
    "aria-label": ariaLabel,
    ref,
  } = props;
  const [current, setCurrent] = useControllable<string>({ value, defaultValue: defaultValue ?? options[0]?.value ?? "", onChange: onValueChange });
  const root = useRef<HTMLDivElement>(null);
  useAgentNode(() => ({
    kind: "SegmentedControl", element: root, disabled, state: { value: current }, items: itemsOf(options),
    actions: { setValue: (v: string) => setCurrent(v, "agent") },
  }));
  const { box, animate } = useSlidingBox(root, '[data-state="on"]', [current, options, size]);

  return (
    <ToggleGroup.Root
      ref={setRefs(root, ref)}
      type="single"
      value={current}
      onValueChange={(v) => v && setCurrent(v)}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn("hz-well relative inline-flex items-center rounded-full p-[3px]", className)}
    >
      {box && (
        <span
          aria-hidden="true"
          style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
          className={cn(
            "pointer-events-none absolute rounded-full bg-hz-key shadow-hz-key",
            disabled && DISABLED,
            state === "hover" && "bg-hz-key-hover",
            state === "pressed" && "bg-hz-key-down shadow-hz-key-down",
            animate && "transition-[left,width] duration-[var(--hz-dur-3)] ease-[var(--hz-ease-out)]",
          )}
        />
      )}
      {options.map((o) => (
        <ToggleGroup.Item
          key={o.value}
          value={o.value}
          disabled={o.disabled}
          data-hz-focused={state === "focused" && o.value === current ? "" : undefined}
          className={cn(
            "relative z-10 inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium hz-focus-ring hz-transition [&_svg]:shrink-0",
            DISABLED_ATTR,
            ITEM[size],
            o.value === current ? "text-hz-fg" : "text-hz-fg-muted hover:text-hz-fg",
          )}
        >
          {o.icon}
          {o.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
