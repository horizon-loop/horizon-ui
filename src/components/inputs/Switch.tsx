import { Switch as RSwitch } from "radix-ui";
import { useId } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import type { ControlState } from "../../lib/types";
import { CHOICE_DISABLED, CHOICE_FOCUS, CHOICE_LIVE_OFF, CHOICE_LIVE_ON, choiceState } from "./choice";
import { useFieldWiring } from "./field";
import { isDemo } from "../../lib/demo";

export interface SwitchProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (v: boolean) => void;
  size?: "sm" | "md";
  disabled?: boolean;
  children?: React.ReactNode;
  state?: ControlState;
  className?: string;
  id?: string;
  "aria-label"?: string;
  /** Ref to the switch button. */
  ref?: Ref<HTMLButtonElement>;
}

const TRACK = { sm: "h-4 w-7", md: "h-5 w-9" } as const;
const THUMB = {
  sm: "size-3 data-[state=checked]:translate-x-3",
  md: "size-4 data-[state=checked]:translate-x-4",
} as const;

/** On/off switch: a well track with a keycap thumb that slides on a spring. */
export function Switch(props: SwitchProps) {
  const demo = isDemo(props);
  const { checked, defaultChecked, onCheckedChange, size = "md", disabled, children = demo ? "Auto-save" : undefined, state, className, id: idProp, "aria-label": ariaLabel, ref } = props;
  const auto = useId();
  const id = useFieldWiring({ id: idProp }).id ?? auto;
  const [current, setCurrent] = useControllable<boolean>({ value: checked, defaultValue: defaultChecked ?? false, onChange: onCheckedChange });
  const cs = choiceState(state, current);
  return (
    <div className={cn("inline-flex items-center gap-2 text-hz-md text-hz-fg", disabled && CHOICE_DISABLED, className)}>
      <RSwitch.Root
        ref={ref}
        id={id}
        checked={current}
        onCheckedChange={setCurrent}
        disabled={disabled}
        aria-label={ariaLabel}
        data-hz-focused={cs["data-hz-focused"]}
        className={cn(
          "relative flex shrink-0 items-center rounded-full p-0.5 hz-transition",
          TRACK[size],
          current ? "bg-hz-accent shadow-hz-well" : "hz-well ring-1 ring-hz-line-strong",
          current ? CHOICE_LIVE_ON : CHOICE_LIVE_OFF,
          CHOICE_FOCUS,
          cs.className,
        )}
      >
        <RSwitch.Thumb
          className={cn(
            "block rounded-full bg-hz-thumb shadow-hz-thumb transition-transform duration-[260ms] ease-[var(--hz-ease-spring)]",
            THUMB[size],
          )}
        />
      </RSwitch.Root>
      {children && <label htmlFor={id} className={disabled ? "cursor-not-allowed" : "cursor-pointer"}>{children}</label>}
    </div>
  );
}
