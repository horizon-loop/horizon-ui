import { useRef, useState } from "react";
import type { HTMLAttributes, KeyboardEvent, Ref } from "react";
import { cn } from "../../lib/cn";
import { DISABLED } from "../../lib/disabled";
import type { ControlState } from "../../lib/types";
import { useControllable } from "../../lib/useControllable";
import { Kbd } from "../foundations/Kbd";
import { useFieldWiring } from "./field";
import { WELL_BASE, WELL_HEIGHT, WELL_VALIDATION, wellState } from "./well";
import type { Validation } from "./well";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { useAgentNode } from "../../lib/useAgentNode";
import { setRefs } from "../../lib/setRefs";

export interface ShortcutInputProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> {
  value?: string[];
  defaultValue?: string[];
  /** The new shortcut, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onValueChange?: (keys: string[], details: ChangeDetails) => void;
  placeholder?: string;
  disabled?: boolean;
  validation?: Validation;
  /** Renders a hover or focused look statically (mocks, docs). */
  state?: ControlState;
  /** Accessible name. Defaults to the surrounding FormField label, else "Keyboard shortcut". */
  "aria-label"?: string;
  ref?: Ref<HTMLDivElement>;
}

const NAMED: Record<string, string> = {
  " ": "Space", ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", Enter: "↵", Tab: "⇥", Delete: "⌦",
};

const PUNCT: Record<string, string> = {
  Comma: ",", Period: ".", Slash: "/", BracketLeft: "[", BracketRight: "]", Semicolon: ";", Quote: "'",
  Backquote: "`", Minus: "-", Equal: "=", Backslash: "\\",
};

/** The physical key, not the modified character (Option+P types a different glyph). */
function keyLabel(e: { key: string; code: string }) {
  const c = e.code;
  if (/^Key[A-Z]$/.test(c)) return c.slice(3);
  if (/^Digit[0-9]$/.test(c)) return c.slice(5);
  if (PUNCT[c]) return PUNCT[c];
  return NAMED[e.key] ?? (e.key.length === 1 ? e.key.toUpperCase() : e.key);
}

function modifiers(e: { metaKey: boolean; altKey: boolean; ctrlKey: boolean; shiftKey: boolean }) {
  const mods: string[] = [];
  if (e.metaKey) mods.push("⌘");
  if (e.altKey) mods.push("⌥");
  if (e.ctrlKey) mods.push("⌃");
  if (e.shiftKey) mods.push("⇧");
  return mods;
}

/** Records a keyboard shortcut. Focus to record; Backspace clears; Tab moves on.
 *
 * @example
 * ```tsx
 * const row = "flex items-center justify-between gap-3 text-hz-sm text-hz-fg";
 *
 * <>
 *   <div className={row}>Find action <ShortcutInput defaultValue={["⌘", "⇧", "A"]} /></div>
 *   <div className={row}>Run tests <ShortcutInput defaultValue={["⌃", "R"]} /></div>
 *   <div className={row}>Ask Apollo <ShortcutInput defaultValue={["⌘", "J"]} /></div>
 *   <div className={row}>Toggle terminal <ShortcutInput defaultValue={[]} /></div>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/shortcut-input.md}
 */
export function ShortcutInput(props: ShortcutInputProps) {
  const demo = isDemo(props);
  const {
    value: valueProp, defaultValue = demo ? ["⌘", "⇧", "P"] : [], onValueChange, placeholder = "Not set", disabled, validation: validationProp, state, className,
    id: idProp, "aria-describedby": describedByProp, "aria-label": ariaLabel, ref, onFocus, onBlur, onKeyDown: onKeyDownProp, onKeyUp, ...rest
  } = props;
  const [value, setValue] = useControllable<string[]>({ value: valueProp, defaultValue, onChange: onValueChange });
  const self = useRef<HTMLDivElement>(null);
  useAgentNode(() => ({ kind: "ShortcutInput", element: self, disabled: rest["aria-disabled"] === true, state: { value }, set: setValue }));
  const field = useFieldWiring({ id: idProp, validation: validationProp, "aria-describedby": describedByProp });
  const ws = wellState(state);
  const [focused, setFocused] = useState(false);
  const [held, setHeld] = useState<string[]>([]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDownProp?.(e);
    // Overlays preventDefault() Escape in the capture phase when this field owns it (R68), so handle a bare Escape
    // before the defaultPrevented guard or recording could never end inside a Dialog/Popover.
    if (e.key === "Escape" && modifiers(e).length === 0 && !disabled) return e.currentTarget.blur();
    if (e.defaultPrevented || disabled) return;
    if (e.key === "Tab") return;
    e.preventDefault();
    const mods = modifiers(e);
    if (["Meta", "Alt", "Control", "Shift"].includes(e.key)) {
      setHeld(mods);
      return;
    }
    if (e.key === "Backspace" && mods.length === 0) return setValue([]);
    const key = keyLabel(e);
    setHeld([]);
    setValue([...mods, key]);
  };

  const shown = held.length ? held : value;
  return (
    <div
      {...rest}
      ref={setRefs(self, ref)}
      id={field.id}
      role="textbox"
      aria-label={ariaLabel ?? (field.labelId ? undefined : "Keyboard shortcut")}
      aria-labelledby={ariaLabel ? undefined : field.labelId}
      aria-readonly="true"
      data-hz-owns-escape={focused && !disabled ? "" : undefined}
      aria-disabled={disabled || undefined}
      aria-invalid={field["aria-invalid"]}
      aria-describedby={field.describedBy}
      tabIndex={disabled ? undefined : 0}
      data-hz-focused={ws["data-hz-focused"]}
      data-hz-hover={ws["data-hz-hover"]}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        setHeld([]);
        onBlur?.(e);
      }}
      onKeyDown={onKeyDown}
      onKeyUp={(e) => {
        onKeyUp?.(e);
        setHeld(modifiers(e).length ? modifiers(e) : []);
      }}
      className={cn(
        WELL_BASE,
        WELL_HEIGHT.md,
        "inline-flex min-w-40 cursor-pointer items-center outline-none",
        WELL_VALIDATION[field.validation],
        disabled && DISABLED,
        className,
      )}
    >
      {focused && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] text-hz-accent hz-animate-ring-pulse" />
      )}
      {shown.length ? (
        <Kbd keys={shown} size="md" />
      ) : (
        <span className={focused ? "text-hz-fg-muted" : "text-hz-fg-subtle"}>{focused ? "Press keys…" : placeholder}</span>
      )}
    </div>
  );
}
