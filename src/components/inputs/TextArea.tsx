import { useLayoutEffect, useRef } from "react";
import type { Ref, TextareaHTMLAttributes } from "react";
import { cn } from "../../lib/cn";
import type { ControlState } from "../../lib/types";
import { useFieldWiring } from "./field";
import { FIELD_BARE, WELL_BASE, WELL_DISABLED, WELL_VALIDATION, setRefs, wellState } from "./well";
import type { Validation } from "./well";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { useAgentText } from "../../lib/useAgentText";

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Grow with content between `minRows` and `maxRows`. */
  autoGrow?: boolean;
  minRows?: number;
  maxRows?: number;
  validation?: Validation;
  mono?: boolean;
  /** No well chrome: a bare textarea for hosts that draw their own surface (a prompt composer). */
  bare?: boolean;
  state?: ControlState;
  /** The new text on every change, with who made it (`details.source`: "user" or "agent"). `details.cancel()` keeps the
   * old text, and `onChange` doesn't fire. */
  onValueChange?: (value: string, details: ChangeDetails) => void;
  ref?: Ref<HTMLTextAreaElement>;
}

const LINE = 20; // text-hz-md line height in px
/** Vertical padding of a bare textarea, cancelled by equal negative margins: the one-line box is 24px tall (a WCAG 2.5.8
 *  target) while the text and the layout stay where they were. */
const BARE_PAD = 2;

/** Multi-line text input in a sunken well.
 *
 * @example
 * ```tsx
 * <>
 *   <TextArea placeholder="Describe the change…" aria-label="Description" />
 *   <TextArea defaultValue={"Refactor InvoiceService to use RateTable.\nRate lookup moves out of the service layer."} aria-label="Commit message" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/text-area.md}
 */
export function TextArea(props: TextAreaProps) {
  const demo = isDemo(props);
  const {
    autoGrow = true,
    minRows = 3,
    maxRows = 12,
    validation: validationProp,
    mono,
    bare,
    state,
    className,
    placeholder = demo ? "Describe the change…" : undefined,
    disabled,
    id: idProp,
    onChange,
    onValueChange,
    "aria-describedby": describedByProp,
    required: requiredProp,
    ref,
    ...rest
  } = props;
  const field = useFieldWiring({ id: idProp, validation: validationProp, required: requiredProp, "aria-describedby": describedByProp });
  const validation = field.validation;
  const innerRef = useRef<HTMLTextAreaElement>(null);
  const ws = wellState(state);
  const changed = useAgentText("TextArea", innerRef, onValueChange, disabled);

  const pad = bare ? 2 * BARE_PAD : 0;
  const grow = () => {
    const el = innerRef.current;
    if (!el || !autoGrow) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(Math.max(el.scrollHeight, minRows * LINE + pad), maxRows * LINE + pad)}px`;
  };
  useLayoutEffect(grow);

  return (
    <div
      data-hz-focused={ws["data-hz-focused"]}
      data-hz-hover={ws["data-hz-hover"]}
      onMouseDown={(e) => {
        if (!(e.target as HTMLElement).closest("textarea")) {
          e.preventDefault();
          innerRef.current?.focus();
        }
      }}
      className={bare ? cn("flex text-hz-md text-hz-fg", className) : cn(WELL_BASE, "flex py-2", WELL_VALIDATION[validation], disabled && WELL_DISABLED, className)}
    >
      <textarea
        ref={setRefs(innerRef, ref)}
        id={field.id}
        rows={minRows}
        disabled={disabled}
        placeholder={placeholder}
        required={field.required}
        aria-invalid={field["aria-invalid"]}
        aria-describedby={field.describedBy}
        onChange={(e) => {
          if (!changed(e.target.value)) return;
          grow();
          onChange?.(e);
        }}
        style={{ minHeight: minRows * LINE + pad, maxHeight: autoGrow ? maxRows * LINE + pad : undefined }}
        className={cn(FIELD_BARE, "leading-5", bare && "-my-[2px] py-[2px]", autoGrow ? "resize-none overflow-y-auto" : "resize-y", mono && "font-hz-mono")}
        {...rest}
      />
    </div>
  );
}
