import { RadioGroup } from "radix-ui";
import { useRef, type Ref } from "react";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import type { ControlState } from "../../lib/types";
import { CHOICE_DISABLED } from "./choice";
import type { ChangeDetails } from "../../lib/changeDetails";
import { useAgentNode } from "../../lib/useAgentNode";
import { setRefs } from "../../lib/setRefs";

export interface ColorSwatchPickerProps {
  /** Categorical token names ("cat-1".."cat-8"). */
  colors?: string[];
  /** Accessible names by token name; overrides the defaults. */
  labels?: Record<string, string>;
  value?: string;
  defaultValue?: string;
  /** The chosen colour, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onValueChange?: (c: string, details: ChangeDetails) => void;
  disabled?: boolean;
  /** Static look for mocks, applied to the selected swatch. */
  state?: ControlState;
  className?: string;
  "aria-label"?: string;
  ref?: Ref<HTMLDivElement>;
}

const CATEGORICAL = ["cat-1", "cat-2", "cat-3", "cat-4", "cat-5", "cat-6", "cat-7", "cat-8"];
/* Literal map: Tailwind must see every class spelled out. */
const FILL: Record<string, string> = {
  "cat-1": "bg-hz-cat-1",
  "cat-2": "bg-hz-cat-2",
  "cat-3": "bg-hz-cat-3",
  "cat-4": "bg-hz-cat-4",
  "cat-5": "bg-hz-cat-5",
  "cat-6": "bg-hz-cat-6",
  "cat-7": "bg-hz-cat-7",
  "cat-8": "bg-hz-cat-8",
};
/* Names for the default hues (tokens.ts: blue 256, violet 295, pink 350, orange 50, amber 85, green 150, teal 195, slate 264). */
const NAMES: Record<string, string> = {
  "cat-1": "Blue", "cat-2": "Violet", "cat-3": "Pink", "cat-4": "Orange", "cat-5": "Amber", "cat-6": "Green", "cat-7": "Teal", "cat-8": "Slate",
};
const STATE_LOOK = { hover: "brightness-[0.95]", pressed: "scale-90", focused: "outline-offset-4" } as const;

/** Radiogroup of categorical colour swatches; the value is the token name.
 *
 * @example
 * ```tsx
 * <ColorSwatchPicker aria-label="Label colour" defaultValue="cat-3" />
 * ```
 * @see {@link https://horizonui.dev/docs/components/color-swatch-picker.md}
 */
export function ColorSwatchPicker({ colors = CATEGORICAL, labels, value, defaultValue, onValueChange, disabled, state, className, "aria-label": ariaLabel, ref }: ColorSwatchPickerProps) {
  const [current, setCurrent] = useControllable<string>({ value, defaultValue: defaultValue ?? "", onChange: onValueChange });
  const root = useRef<HTMLDivElement>(null);
  useAgentNode(() => ({ kind: "ColorSwatchPicker", element: root, disabled, state: { value: current }, items: colors.map((c) => ({ value: c, label: labels?.[c] ?? NAMES[c] ?? c })), set: setCurrent }));
  return (
    <RadioGroup.Root ref={setRefs(root, ref)} value={current} onValueChange={(v) => setCurrent(v)} disabled={disabled} aria-label={ariaLabel} className={cn("inline-flex flex-wrap items-center gap-2", disabled && CHOICE_DISABLED, className)}>
      {colors.map((c) => (
        <RadioGroup.Item
          key={c}
          value={c}
          aria-label={labels?.[c] ?? NAMES[c] ?? c}
          data-hz-focused={current === c && state === "focused" ? "" : undefined}
          className={cn(
            "size-5 rounded-full hz-focus-ring hz-transition hover:brightness-[0.95] active:scale-90",
            "focus-visible:outline-offset-4",
            FILL[c],
            current === c && "ring-2 ring-hz-fg ring-offset-2 ring-offset-hz-surface",
            current === c && state && STATE_LOOK[state],
          )}
        />
      ))}
    </RadioGroup.Root>
  );
}
