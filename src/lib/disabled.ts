/* One disabled look everywhere (ruling R41): dimmed, never double-dimmed, no text colour change.
 * Literal strings only: Tailwind must see every class spelled out. */
/** For components that know they are disabled (a `disabled` prop). */
export const DISABLED = "opacity-45 cursor-not-allowed";
/** For native `disabled` elements that may be disabled by attribute (buttons). */
export const DISABLED_ATTR = "disabled:opacity-45 disabled:cursor-not-allowed";
/** For Radix parts that expose `data-disabled` instead of the attribute (menu and list rows). */
export const DISABLED_DATA = "data-[disabled]:opacity-45 data-[disabled]:cursor-not-allowed";
