import { DISABLED } from "../../lib/disabled";
import type { ControlSize, ControlState } from "../../lib/types";

export type Validation = "none" | "error" | "warning" | "success";

/* Literal maps only: Tailwind must see every class spelled out. hz-field owns the rest look, the hover twin and the
 * focus-within / [data-hz-focused] lift; validation rings stack on its inset shadow (rulings R17, R37). */
export const WELL_BASE = "hz-field relative rounded-hz-field px-3 text-hz-md text-hz-fg hz-transition";

export const WELL_HEIGHT: Record<ControlSize, string> = {
  sm: "h-hz-control-sm",
  md: "h-hz-field",
  lg: "h-hz-field-lg",
};

export const WELL_VALIDATION: Record<Validation, string> = {
  none: "",
  error: "ring-2 ring-hz-danger",
  warning: "ring-2 ring-hz-warning",
  success: "ring-2 ring-hz-success",
};

export const WELL_DISABLED = DISABLED;

/** Class for the bare input/textarea inside a well. */
export const FIELD_BARE =
  "min-w-0 flex-1 bg-transparent text-inherit outline-none placeholder:text-hz-fg-subtle disabled:cursor-not-allowed";

/** Static state attributes for mocks: hz-field answers to [data-hz-hover] like it does to :hover (live twin). */
export function wellState(state: ControlState | undefined) {
  return {
    "data-hz-focused": state === "focused" ? "" : undefined,
    "data-hz-hover": state === "hover" ? "" : undefined,
  };
}

/** Focus the field when the well's padding or an adornment is pressed. */
export function focusField(e: React.MouseEvent<HTMLElement>) {
  const t = e.target as HTMLElement;
  if (t.closest("input,textarea,button")) return;
  const field = e.currentTarget.querySelector<HTMLElement>("input,textarea");
  if (field) {
    e.preventDefault();
    field.focus();
  }
}

export { setRefs } from "../../lib/setRefs";
