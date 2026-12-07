import { useRef, useState } from "react";
import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import type { ControlSize, ControlState } from "../../lib/types";
import * as Icons from "../../icons/index";
import { useFieldWiring } from "./field";
import { FIELD_BARE, WELL_BASE, WELL_DISABLED, WELL_HEIGHT, WELL_VALIDATION, focusField, setRefs, wellState } from "./well";
import type { Validation } from "./well";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { useAgentText } from "../../lib/useAgentText";

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "prefix"> {
  size?: ControlSize;
  /** Renders a hover or focused look statically (mocks, docs). */
  state?: ControlState;
  /** Ring colour. Falls back to the surrounding FormField's validation. */
  validation?: Validation;
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Shown instead of nothing while the field is empty (e.g. a shortcut hint). */
  emptyTrailing?: ReactNode;
  /** Clear button while the field has a value. */
  clearable?: boolean;
  onClear?: () => void;
  mono?: boolean;
  /** The new text on every change, with who made it (`details.source`: "user" or "agent"). `details.cancel()` keeps the
   * old text, and `onChange` doesn't fire. */
  onValueChange?: (value: string, details: ChangeDetails) => void;
  ref?: Ref<HTMLInputElement>;
}

const isFilled = (v: unknown) => v != null && String(v) !== "";

/** Single-line text input in a sunken well. Reads id, aria-describedby and validation from FormField.
 *
 * @example
 * ```tsx
 * <>
 *   <TextField defaultValue="feature/rate-table" aria-label="Branch name" />
 *   <TextField placeholder="Search files" leading={<Icons.Search />} aria-label="Search files" />
 *   <TextField mono defaultValue="src/billing/RateTable.kt" aria-label="Path" />
 *   <TextField clearable defaultValue="rate table" aria-label="Filter" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/text-field.md}
 */
export function TextField(props: TextFieldProps) {
  const demo = isDemo(props);
  const {
    size = "md",
    state,
    validation: validationProp,
    leading,
    trailing,
    emptyTrailing,
    clearable,
    onClear,
    mono,
    className,
    placeholder = demo ? "Project name" : undefined,
    disabled,
    ref,
    id: idProp,
    value,
    defaultValue,
    onChange,
    onValueChange,
    "aria-describedby": describedByProp,
    required: requiredProp,
    ...rest
  } = props;
  const field = useFieldWiring({ id: idProp, validation: validationProp, required: requiredProp, "aria-describedby": describedByProp });
  const validation = field.validation;
  const inputRef = useRef<HTMLInputElement>(null);
  const [innerFilled, setInnerFilled] = useState(isFilled(defaultValue));
  const filled = value !== undefined ? isFilled(value) : innerFilled;
  const ws = wellState(state);
  const changed = useAgentText(rest.type === "search" ? "SearchField" : "TextField", inputRef, onValueChange, disabled);

  const clear = () => {
    const el = inputRef.current;
    if (el) {
      // Native setter + input event so React's onChange fires for controlled and uncontrolled fields.
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, "");
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.focus();
    }
    onClear?.();
  };

  return (
    <div
      data-hz-focused={ws["data-hz-focused"]}
      data-hz-hover={ws["data-hz-hover"]}
      onMouseDown={focusField}
      className={cn(
        WELL_BASE,
        "flex items-center gap-2",
        WELL_HEIGHT[size],
        WELL_VALIDATION[validation],
        disabled && WELL_DISABLED,
        className,
      )}
    >
      {leading && <span className="flex shrink-0 items-center text-hz-fg-subtle [&_svg]:size-4">{leading}</span>}
      <input
        ref={setRefs(inputRef, ref)}
        id={field.id}
        disabled={disabled}
        placeholder={placeholder}
        required={field.required}
        aria-invalid={field["aria-invalid"]}
        aria-describedby={field.describedBy}
        value={value}
        defaultValue={defaultValue}
        onChange={(e) => {
          if (!changed(e.target.value)) return;
          setInnerFilled(isFilled(e.target.value));
          onChange?.(e);
        }}
        className={cn(FIELD_BARE, mono && "font-hz-mono", rest.type === "search" && "[&::-webkit-search-cancel-button]:hidden")}
        {...rest}
      />
      {clearable && filled && !disabled && (
        <button
          type="button"
          aria-label="Clear"
          onClick={clear}
          className="flex size-5 shrink-0 items-center justify-center rounded-full text-hz-fg-subtle hz-transition hover:bg-hz-hover hover:text-hz-fg hz-focus-ring"
        >
          <Icons.Close aria-hidden="true" className="size-3" />
        </button>
      )}
      {!filled && emptyTrailing}
      {trailing}
    </div>
  );
}
