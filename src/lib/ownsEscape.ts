/** Attribute a field sets on itself while it has its own use for Escape (cancelling an edit, recording a key chord). */
export const OWNS_ESCAPE_ATTR = "data-hz-owns-escape";

/**
 * True when the Escape keydown came from inside an element that owns Escape. Overlays call this in `onEscapeKeyDown`
 * and `preventDefault()` on a match: Radix listens on the document, so stopping propagation in the field cannot work.
 */
export function ownsEscape(e: { target: EventTarget | null }): boolean {
  return e.target instanceof Element && e.target.closest(`[${OWNS_ESCAPE_ATTR}]`) !== null;
}
