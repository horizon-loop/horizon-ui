import { useFormField } from "./FormField";
import type { Validation } from "./well";

export interface FieldWiringInput {
  id?: string;
  validation?: Validation;
  required?: boolean;
  "aria-describedby"?: string;
}

/** Merges a control's own id, description, validation and required with the surrounding FormField (ruling R39). Neutral outside one. */
export function useFieldWiring({ id, validation, required, "aria-describedby": describedBy }: FieldWiringInput) {
  const field = useFormField();
  const resolved = validation ?? field.validation;
  return {
    id: id ?? field.id,
    /** Id of the FormField label element, for controls a native label cannot name. */
    labelId: field.labelId,
    describedBy: [describedBy, field.describedBy].filter(Boolean).join(" ") || undefined,
    validation: resolved,
    required: required ?? (field.required || undefined),
    "aria-invalid": resolved === "error" || undefined,
  };
}
