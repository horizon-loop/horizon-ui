import { Checkbox as RCheckbox } from "radix-ui";
import { useId, useRef } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import type { ControlState } from "../../lib/types";
import { useControllable } from "../../lib/useControllable";
import { CHOICE_DESCRIPTION, CHOICE_DISABLED, CHOICE_FOCUS, CHOICE_LIVE_OFF, CHOICE_LIVE_ON, CHOICE_OFF, CHOICE_ON, CHOICE_ROW, choiceState } from "./choice";
import { useFieldWiring } from "./field";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { useAgentNode } from "../../lib/useAgentNode";
import { setRefs } from "../../lib/setRefs";

export type CheckedState = boolean | "indeterminate";

export interface CheckboxProps {
  checked?: CheckedState;
  defaultChecked?: CheckedState;
  /** The new state, with who changed it (`details.source`); `details.cancel()` keeps it as it was. */
  onCheckedChange?: (v: CheckedState, details: ChangeDetails) => void;
  disabled?: boolean;
  state?: ControlState;
  children?: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
  id?: string;
  /** Set -1 when a parent manages focus (e.g. a grid row). */
  tabIndex?: number;
  /** Ref to the checkbox button. */
  ref?: Ref<HTMLButtonElement>;
}

const DRAW = "[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-[180ms]";

/** Checkbox with a well box that turns to ink when checked; the check mark draws in.
 *
 * @example
 * ```tsx
 * <>
 *   <Checkbox>Optimize imports on the fly</Checkbox>
 *   <Checkbox defaultChecked description="Runs the formatter before every commit">Format on save</Checkbox>
 *   <Checkbox defaultChecked="indeterminate">Select all modules</Checkbox>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/checkbox.md}
 */
export function Checkbox(props: CheckboxProps) {
  const demo = isDemo(props);
  const {
    checked,
    defaultChecked,
    onCheckedChange,
    disabled,
    state,
    children = demo ? "Optimize imports on the fly" : undefined,
    description,
    className,
    id: idProp,
    tabIndex,
    ref,
  } = props;
  const auto = useId();
  const id = useFieldWiring({ id: idProp }).id ?? auto;
  const [current, setCurrent] = useControllable<CheckedState>({ value: checked, defaultValue: defaultChecked ?? false, onChange: onCheckedChange });
  const on = current !== false;
  const root = useRef<HTMLButtonElement>(null);
  useAgentNode(() => ({
    kind: "Checkbox", element: root, disabled, state: { checked: current },
    actions: { setChecked: (v: boolean) => setCurrent(v, "agent"), toggle: () => setCurrent(current !== true, "agent") },
  }));
  const cs = choiceState(state, on);
  return (
    <div className={cn(CHOICE_ROW, disabled && CHOICE_DISABLED, className)}>
      <RCheckbox.Root
        ref={setRefs(root, ref)}
        id={id}
        checked={current}
        onCheckedChange={(v) => setCurrent(v)}
        disabled={disabled}
        tabIndex={tabIndex}
        aria-describedby={description ? `${id}-desc` : undefined}
        data-hz-focused={cs["data-hz-focused"]}
        className={cn(
          "group mt-px flex size-4 shrink-0 items-center justify-center rounded-hz-chip hz-transition",
          on ? CHOICE_ON : CHOICE_OFF,
          on ? CHOICE_LIVE_ON : CHOICE_LIVE_OFF,
          CHOICE_FOCUS,
          cs.className,
        )}
      >
        <RCheckbox.Indicator forceMount asChild>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3">
            <path d="M3.5 8.5 6.5 11.5 12.5 4.5" pathLength="1" className={cn(DRAW, "group-data-[state=checked]:[stroke-dashoffset:0]")} />
            <path d="M4 8h8" pathLength="1" className={cn(DRAW, "group-data-[state=indeterminate]:[stroke-dashoffset:0]")} />
          </svg>
        </RCheckbox.Indicator>
      </RCheckbox.Root>
      <div className="flex flex-col gap-0.5">
        <label htmlFor={id} className={disabled ? "cursor-not-allowed" : "cursor-pointer"}>{children}</label>
        {description && <span id={`${id}-desc`} className={CHOICE_DESCRIPTION}>{description}</span>}
      </div>
    </div>
  );
}
