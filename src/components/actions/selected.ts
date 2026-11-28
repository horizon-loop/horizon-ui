/* Toggled-on look for non-keycap controls: the sunken ghost (ruling R38). Keycaps (secondary) get theirs from hz-key's
 * [aria-pressed="true"] / [data-pressed] selectors. Stays sunken on hover and press. Literal string only. */
export const SELECTED_GHOST = "bg-hz-key-down shadow-hz-key-down text-hz-fg hover:bg-hz-key-down active:bg-hz-key-down";
/* Highlighted / current item in a list, tab strip or bar (HorizonUI 1.1, decision 9): raised with the keycap recipe,
 * the SegmentedControl thumb's look. Pressed keys and toggled-on keycaps keep key-down. Literal string only. */
export const HIGHLIGHT = "bg-hz-key shadow-hz-key text-hz-fg";
