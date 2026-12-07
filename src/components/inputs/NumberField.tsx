import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { TextField } from "./TextField";
import type { TextFieldProps } from "./TextField";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { AgentPart, useAgentNode } from "../../lib/useAgentNode";
import { setRefs } from "../../lib/setRefs";

export interface NumberFieldProps extends Omit<TextFieldProps, "value" | "defaultValue" | "onChange" | "onValueChange" | "type"> {
  value?: number;
  defaultValue?: number;
  /** The committed number, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onValueChange?: (v: number, details: ChangeDetails) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Suffix shown after the number (for example `px`). */
  unit?: string;
}

const decimals = (n: number) => (String(n).split(".")[1] ?? "").length;

/** Numeric input with stacked stepper chevrons. ArrowUp/ArrowDown step, values clamp to min/max.
 *
 * @example
 * ```tsx
 * <>
 *   <NumberField defaultValue={12} unit="px" aria-label="Font size" />
 *   <NumberField defaultValue={4} aria-label="Indent" />
 *   <NumberField defaultValue={120} unit="ms" aria-label="Debounce" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/number-field.md}
 */
export function NumberField(props: NumberFieldProps) {
  const demo = isDemo(props);
  const {
    value: valueProp,
    min = 0,
    max = 100,
    step = 1,
    defaultValue = demo ? 4 : min,
    onValueChange,
    unit,
    mono: _mono,
    clearable: _clearable,
    onClear: _onClear,
    trailing,
    disabled,
    onBlur,
    onKeyDown,
    className,
    ...rest
  } = props;
  const [value, setValue] = useControllable<number>({ value: valueProp, defaultValue, onChange: onValueChange });
  const [draft, setDraft] = useState<string | null>(null);
  const precision = Math.max(decimals(step), decimals(min));
  const clamp = (n: number) => Math.min(max, Math.max(min, Number(n.toFixed(precision))));
  const input = useRef<HTMLInputElement>(null);
  useAgentNode(() => ({ kind: "NumberField", element: input, disabled, state: { value }, set: setValue, extra: { min, max } }));

  const commit = (n: number) => {
    setDraft(null);
    setValue(clamp(n));
  };
  const nudge = (dir: 1 | -1) => commit(value + dir * step);
  const commitDraft = () => {
    if (draft == null) return;
    const n = Number(draft);
    if (draft.trim() === "" || Number.isNaN(n)) setDraft(null);
    else commit(n);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const base = draft != null && !Number.isNaN(Number(draft)) && draft.trim() !== "" ? clamp(Number(draft)) : value;
      setDraft(null);
      setValue(clamp(base + (e.key === "ArrowUp" ? step : -step)));
    } else if (e.key === "Enter") {
      commitDraft();
    }
  };

  const stepper = "flex h-3.5 w-5 items-center justify-center rounded-hz-chip text-hz-fg-subtle hz-transition hover:bg-hz-hover hover:text-hz-fg disabled:pointer-events-none";
  return (
    // The inner TextField is this field's part: only the NumberField registers with an agent bridge.
    <AgentPart.Provider value>
    <TextField
      {...rest}
      ref={setRefs(input, rest.ref)}
      role="spinbutton"
      type="text"
      inputMode="decimal"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      disabled={disabled}
      value={draft ?? String(value)}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={(e) => {
        commitDraft();
        onBlur?.(e);
      }}
      onKeyDown={handleKeyDown}
      className={cn("hz-tabular pr-1.5", className)}
      trailing={
        <>
          {unit && <span className="shrink-0 text-hz-sm text-hz-fg-subtle">{unit}</span>}
          {trailing}
          <span className="flex shrink-0 flex-col">
            <button type="button" tabIndex={-1} aria-label="Increase" disabled={disabled || value >= max} onClick={() => nudge(1)} className={cn(stepper, !disabled && "disabled:opacity-45")}>
              <Icons.ChevronUp aria-hidden="true" className="size-3" />
            </button>
            <button type="button" tabIndex={-1} aria-label="Decrease" disabled={disabled || value <= min} onClick={() => nudge(-1)} className={cn(stepper, !disabled && "disabled:opacity-45")}>
              <Icons.ChevronDown aria-hidden="true" className="size-3" />
            </button>
          </span>
        </>
      }
    />
    </AgentPart.Provider>
  );
}
