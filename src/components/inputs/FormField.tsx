import { createContext, useContext, useId } from "react";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import type { Validation } from "./well";
import { isDemo } from "../../lib/demo";

export type { Validation } from "./well";

export interface FormFieldProps {
  label?: ReactNode;
  hint?: ReactNode;
  message?: ReactNode;
  validation?: Validation;
  required?: boolean;
  /** Overrides the generated input id. */
  id?: string;
  children?: ReactNode;
  className?: string;
  orientation?: "vertical" | "horizontal";
}

export interface FormFieldContextValue { id?: string; labelId?: string; describedBy?: string; validation: Validation; required: boolean }

const FormFieldContext = createContext<FormFieldContextValue>({ validation: "none", required: false });

/** Reads the surrounding FormField (id, aria-describedby, validation, required). Neutral outside one. */
export function useFormField(): FormFieldContextValue {
  return useContext(FormFieldContext);
}

const MESSAGE_TONE: Record<Exclude<Validation, "none">, string> = {
  error: "text-hz-danger-fg",
  warning: "text-hz-warning-fg",
  success: "text-hz-success-fg",
};
const MESSAGE_ICON = { error: Icons.Error, warning: Icons.Warning, success: Icons.Success } as const;

/** Label, hint and validation message around an input; wires id and aria-describedby through context.
 *
 * @example
 * ```tsx
 * <>
 *   <FormField label="Branch name" message="Used as the git branch name">
 *     <TextField defaultValue="feature/rate-table" />
 *   </FormField>
 *   <FormField label="Branch name" message="A branch with this name already exists" validation="error" required>
 *     <TextField defaultValue="main" />
 *   </FormField>
 *   <FormField label="Branch name" message="Branch names are usually lowercase" validation="warning">
 *     <TextField defaultValue="Feature/Rate-Table" />
 *   </FormField>
 *   <FormField label="Branch name" message="Name is available" validation="success">
 *     <TextField defaultValue="feature/rates" />
 *   </FormField>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/form-field.md}
 */
export function FormField(props: FormFieldProps) {
  const demo = isDemo(props);
  const {
    label = demo ? "Branch name" : undefined,
    hint,
    message,
    validation = "none",
    required = false,
    id: idProp,
    children = demo ? <FormFieldPlaceholder /> : undefined,
    className,
    orientation = "vertical",
  } = props;
  const generated = useId();
  const id = idProp ?? generated;
  const hintId = hint != null ? `${id}-hint` : undefined;
  const messageId = message != null ? `${id}-message` : undefined;
  const describedBy = [messageId, hintId].filter(Boolean).join(" ") || undefined;
  const horizontal = orientation === "horizontal";
  const MessageIcon = validation === "none" ? null : MESSAGE_ICON[validation];
  return (
    <FormFieldContext value={{ id, labelId: label != null ? `${id}-label` : undefined, describedBy, validation, required }}>
      <div className={cn("flex min-w-0", horizontal ? "flex-row items-start gap-3" : "flex-col gap-1.5", className)}>
        {label != null && (
          <div className={cn("flex flex-col gap-0.5", horizontal && "w-36 shrink-0 pt-2")}>
            <label id={`${id}-label`} htmlFor={id} className="text-hz-sm font-medium text-hz-fg">
              {label}
              {required && <span aria-hidden="true" className="ml-0.5 text-hz-danger">*</span>}
            </label>
            {hint != null && <span id={hintId} className="text-hz-xs text-hz-fg-subtle">{hint}</span>}
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          {children}
          {label == null && hint != null && <span id={hintId} className="text-hz-xs text-hz-fg-subtle">{hint}</span>}
          {message != null && (
            <span id={messageId} className={cn("flex items-center gap-1 text-hz-xs", validation === "none" ? "text-hz-fg-muted" : MESSAGE_TONE[validation])}>
              {MessageIcon && <MessageIcon aria-hidden="true" className="size-3 shrink-0" />}
              {message}
            </span>
          )}
        </div>
      </div>
    </FormFieldContext>
  );
}

function FormFieldPlaceholder() {
  const { id } = useFormField();
  return <input id={id} placeholder="feature/rate-table" className="h-hz-field rounded-hz-field hz-well px-3 text-hz-md outline-none" />;
}
