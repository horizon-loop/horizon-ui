import { useEffect, useRef, useState } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { isComposing } from "../../lib/ime";
import { DISABLED } from "../../lib/disabled";
import { setRefs } from "../../lib/setRefs";
import type { ControlState } from "../../lib/types";
import { useControllable } from "../../lib/useControllable";
import { useFieldWiring } from "./field";
import type { Validation } from "./well";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { useAgentNode } from "../../lib/useAgentNode";

export interface InlineEditProps {
  value?: string;
  defaultValue?: string;
  /** The committed text, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onValueChange?: (v: string, details: ChangeDetails) => void;
  placeholder?: string;
  disabled?: boolean;
  validation?: Validation;
  id?: string;
  "aria-describedby"?: string;
  /** Renders a hover, pressed or focused look statically (mocks, docs). */
  state?: ControlState;
  className?: string;
  /** Ref to the focusable control: the text button, or the input while editing. */
  ref?: Ref<HTMLButtonElement | HTMLInputElement>;
}

const STATE_LOOK = { hover: "bg-hz-hover", pressed: "bg-hz-pressed", focused: "" } as const;

/** Text that turns into an input on click or Enter. Enter (or blur) commits, Escape cancels.
 *
 * @example
 * ```tsx
 * const line = "flex items-center gap-3 text-hz-sm text-hz-fg-muted";
 *
 * <>
 *   <div className={line}>Branch <InlineEdit defaultValue="feature/rate-table" /></div>
 *   <div className={line}>Run configuration <InlineEdit defaultValue="InvoiceServiceTest" /></div>
 *   <div className={line}>Scratch file <InlineEdit defaultValue="" placeholder="Untitled" /></div>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/inline-edit.md}
 */
export function InlineEdit(props: InlineEditProps) {
  const demo = isDemo(props);
  const {
    value: valueProp, defaultValue = demo ? "feature/rate-table" : "", onValueChange, placeholder = "Untitled", disabled, validation: validationProp,
    id: idProp, "aria-describedby": describedByProp, state, className, ref,
  } = props;
  const [value, setValue] = useControllable<string>({ value: valueProp, defaultValue, onChange: onValueChange });
  const field = useFieldWiring({ id: idProp, validation: validationProp, "aria-describedby": describedByProp });
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const done = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useAgentNode(() => ({ kind: "InlineEdit", element: () => buttonRef.current ?? document.getElementById(field.id ?? ""), disabled, state: { value }, set: setValue }));
  const refocus = useRef(false);

  const start = () => {
    if (disabled) return;
    done.current = false;
    setDraft(value);
    setEditing(true);
  };
  useEffect(() => {
    if (!editing && refocus.current) {
      refocus.current = false;
      buttonRef.current?.focus();
    }
  }, [editing]);
  const finish = (commit: boolean, restoreFocus = false) => {
    if (done.current) return;
    done.current = true;
    refocus.current = restoreFocus;
    setEditing(false);
    if (commit && draft !== value) setValue(draft);
  };

  if (editing && !disabled) {
    return (
      <input
        ref={ref as Ref<HTMLInputElement>}
        autoFocus
        data-hz-owns-escape=""
        id={field.id}
        aria-label={field.labelId ? undefined : placeholder}
        aria-labelledby={field.labelId}
        aria-invalid={field["aria-invalid"]}
        aria-describedby={field.describedBy}
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => finish(true)}
        onKeyDown={(e) => {
          if (isComposing(e)) return;
          if (e.key === "Enter") {
            e.preventDefault(); // else the keypress lands on the re-focused button and reopens the editor
            finish(true, true);
          }
          else if (e.key === "Escape") finish(false, true);
        }}
        style={{ width: `${Math.max(draft.length, 6) + 2}ch` }}
        className={cn("hz-field rounded-hz-chip h-hz-control-sm px-1.5 text-hz-md text-hz-fg outline-none placeholder:text-hz-fg-subtle", className)}
      />
    );
  }
  return (
    <button
      ref={setRefs<HTMLButtonElement>(buttonRef, ref as Ref<HTMLButtonElement>)}
      id={field.id}
      type="button"
      disabled={disabled}
      aria-invalid={field["aria-invalid"]}
      aria-describedby={field.describedBy}
      data-hz-focused={state === "focused" ? "" : undefined}
      onClick={start}
      className={cn(
        "inline-flex h-hz-control-sm max-w-full cursor-text items-center rounded-hz-chip px-1.5 text-left text-hz-md hz-transition hover:bg-hz-hover hz-focus-ring",
        value ? "text-hz-fg" : "text-hz-fg-subtle",
        state && STATE_LOOK[state],
        disabled && DISABLED,
        className,
      )}
    >
      <span className="truncate">{value || placeholder}</span>
    </button>
  );
}
