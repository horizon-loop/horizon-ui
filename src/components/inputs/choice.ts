import { DISABLED } from "../../lib/disabled";
import type { ControlState } from "../../lib/types";

/* Shared look of the checkbox / radio / switch family. Literal strings only (Tailwind must see them).
 * Focus is the shared outline (hz-focus-ring, ruling R37): one indicator on keyboard focus, none after a mouse click. */
export const CHOICE_OFF = "hz-well ring-1 ring-hz-line-strong";
/** Radio: the hairline belongs to the unchecked state only (checked wears the ink fill). */
export const CHOICE_OFF_ATTR = "hz-well data-[state=unchecked]:ring-1 data-[state=unchecked]:ring-hz-line-strong";
export const CHOICE_ON = "bg-hz-ink-fill text-hz-on-ink shadow-hz-fill";
export const CHOICE_FOCUS = "hz-focus-ring";
export const CHOICE_DISABLED = DISABLED;

/* Live hover and pressed twins of the static looks below. Off controls darken the well toward the foreground (visible in
 * both themes; brightness filters vanish on a near-black well); on controls brighten the fill. */
export const CHOICE_LIVE_OFF = "hover:bg-[color-mix(in_oklch,var(--color-hz-well)_88%,var(--color-hz-fg))] active:scale-90";
export const CHOICE_LIVE_OFF_ATTR = "data-[state=unchecked]:hover:bg-[color-mix(in_oklch,var(--color-hz-well)_88%,var(--color-hz-fg))] active:scale-90";
export const CHOICE_LIVE_ON = "hover:brightness-110 active:scale-90";
export const CHOICE_LIVE_ON_ATTR = "data-[state=checked]:hover:brightness-110 active:scale-90";

/** Static state looks for mocks and docs (same looks as the live twins). */
export function choiceState(state: ControlState | undefined, on = false) {
  return {
    "data-hz-focused": state === "focused" ? "" : undefined,
    className:
      state === "hover"
        ? on ? "brightness-110" : "bg-[color-mix(in_oklch,var(--color-hz-well)_88%,var(--color-hz-fg))]"
        : state === "pressed" ? "scale-90" : "",
  };
}

export const CHOICE_ROW = "inline-flex items-start gap-2 text-hz-md text-hz-fg";
export const CHOICE_DESCRIPTION = "text-hz-sm text-hz-fg-subtle";
