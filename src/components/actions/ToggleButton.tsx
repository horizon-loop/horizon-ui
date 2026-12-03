import { Toggle } from "radix-ui";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import { Button, type ButtonProps } from "./Button";
import { SELECTED_GHOST } from "./selected";
import { isDemo } from "../../lib/demo";

export interface ToggleButtonProps extends Omit<ButtonProps, "variant"> {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (v: boolean) => void;
}

/** A button that stays on: Radix Toggle semantics (`aria-pressed`).
 *
 * @example
 * ```tsx
 * <>
 *   <ToggleButton>Wrap</ToggleButton>
 *   <ToggleButton defaultPressed>Match case</ToggleButton>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/toggle-button.md}
 */
export function ToggleButton(props: ToggleButtonProps) {
  const demo = isDemo(props);
  const { pressed, defaultPressed, onPressedChange, className, children = demo ? "Wrap lines" : undefined, ...rest } = props;
  const [on, setOn] = useControllable<boolean>({ value: pressed, defaultValue: defaultPressed ?? false, onChange: onPressedChange });
  return (
    <Toggle.Root asChild pressed={on} onPressedChange={setOn}>
      <Button variant="ghost" className={cn(on && SELECTED_GHOST, className)} {...rest}>{children}</Button>
    </Toggle.Root>
  );
}
