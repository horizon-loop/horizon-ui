import { Switch as RSwitch } from "radix-ui";
import { useId, useRef } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import type { ControlState } from "../../lib/types";
import { CHOICE_DISABLED, CHOICE_FOCUS, CHOICE_LIVE_OFF, CHOICE_LIVE_ON, choiceState } from "./choice";
import { useFieldWiring } from "./field";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { useAgentNode } from "../../lib/useAgentNode";
import { setRefs } from "../../lib/setRefs";

export interface SwitchProps {
  checked?: boolean;
  defaultChecked?: boolean;
  /** The new state, with who changed it (`details.source`); `details.cancel()` keeps it as it was. */
  onCheckedChange?: (v: boolean, details: ChangeDetails) => void;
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

/* E2 "grip key, oval": a pill track (W×H, inset 2) and a pill knob (K+4)×K that travels W − 2·inset − (K+4). */
const TRACK = { sm: "h-4 w-7", md: "h-5 w-9" } as const;
const THUMB = {
  sm: "h-3 w-4 data-[state=checked]:translate-x-2",
  md: "h-4 w-5 data-[state=checked]:translate-x-3",
} as const;
/* Two 1px grip ridges centred on the knob (left edges at centre−2 and centre+1) over its middle 40%. The knob is light in
 * both themes, so the ridge colour is fixed, never the theme fg. */
const GRIP =
  "before:absolute before:inset-y-[30%] before:left-[calc(50%-2px)] before:w-px before:rounded-full before:bg-[oklch(23%_0.01_264/0.28)] before:content-[''] " +
  "after:absolute after:inset-y-[30%] after:left-[calc(50%+1px)] after:w-px after:rounded-full after:bg-[oklch(23%_0.01_264/0.28)] after:content-['']";

/** On/off switch: a round well track that fills with the raised accent when on, and a pill key with two grip ridges that slides on a spring.
 *
 * @example
 * ```tsx
 * <>
 *   <Switch>Auto-save</Switch>
 *   <Switch defaultChecked>Power save mode</Switch>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/switch.md}
 */
export function Switch(props: SwitchProps) {
  const demo = isDemo(props);
  const { checked, defaultChecked, onCheckedChange, size = "md", disabled, children = demo ? "Auto-save" : undefined, state, className, id: idProp, "aria-label": ariaLabel, ref } = props;
  const auto = useId();
  const id = useFieldWiring({ id: idProp }).id ?? auto;
  const [current, setCurrent] = useControllable<boolean>({ value: checked, defaultValue: defaultChecked ?? false, onChange: onCheckedChange });
  const root = useRef<HTMLButtonElement>(null);
  useAgentNode(() => ({
    kind: "Switch", element: root, disabled, state: { checked: current },
    actions: { setChecked: (v: boolean) => setCurrent(v, "agent"), toggle: () => setCurrent(!current, "agent") },
  }));
  const cs = choiceState(state, current);
  return (
    <div className={cn("inline-flex items-center gap-2 text-hz-md text-hz-fg", disabled && CHOICE_DISABLED, className)}>
      <RSwitch.Root
        ref={setRefs(root, ref)}
        id={id}
        checked={current}
        onCheckedChange={(v) => setCurrent(v)}
        disabled={disabled}
        aria-label={ariaLabel}
        data-hz-focused={cs["data-hz-focused"]}
        className={cn(
          "relative flex shrink-0 items-center rounded-full p-0.5 hz-transition",
          TRACK[size],
          current ? "bg-hz-accent-fill shadow-hz-fill" : "hz-well ring-1 ring-hz-line-strong",
          current ? CHOICE_LIVE_ON : CHOICE_LIVE_OFF,
          CHOICE_FOCUS,
          cs.className,
        )}
      >
        <RSwitch.Thumb
          className={cn(
            "relative block rounded-full bg-hz-thumb shadow-hz-thumb transition-transform duration-[260ms] ease-[var(--hz-ease-spring)]",
            THUMB[size],
            GRIP,
          )}
        />
      </RSwitch.Root>
      {children && <label htmlFor={id} className={disabled ? "cursor-not-allowed" : "cursor-pointer"}>{children}</label>}
    </div>
  );
}
