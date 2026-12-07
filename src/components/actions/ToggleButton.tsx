import { Toggle } from "radix-ui";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import { Button, type ButtonProps } from "./Button";
import { SELECTED_GHOST } from "./selected";
import { isDemo } from "../../lib/demo";
import { useRef } from "react";
import type { ChangeDetails } from "../../lib/changeDetails";
import { AgentPart, useAgentNode } from "../../lib/useAgentNode";

export interface ToggleButtonProps extends Omit<ButtonProps, "variant"> {
  pressed?: boolean;
  defaultPressed?: boolean;
  /** Pressed or not, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onPressedChange?: (v: boolean, details: ChangeDetails) => void;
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
  const self = useRef<HTMLButtonElement>(null);
  useAgentNode(() => ({ kind: "ToggleButton", element: self, disabled: !!rest.disabled, state: { pressed: on }, set: setOn }));
  return (
    // The inner Button is this toggle's part: only the ToggleButton registers with an agent bridge.
    <AgentPart.Provider value>
      <Toggle.Root asChild pressed={on} onPressedChange={(v) => setOn(v)} ref={self}>
        <Button variant="ghost" className={cn(on && SELECTED_GHOST, className)} {...rest}>{children}</Button>
      </Toggle.Root>
    </AgentPart.Provider>
  );
}
