/**
 * Stacking scale. One place so layers never get compared by guesswork.
 * Written as full utility strings so the stylesheet scan finds them.
 *
 *   overlay (50): dialogs, sheets, popovers, menus, tooltips, the command palette, floating bars
 *   toast   (60): the toast region, always above overlays
 *
 * Overlays treat pointer and focus events inside `[data-hz-toaster]` as inside themselves (see `ignoreToaster`).
 */
export const LAYER = {
  overlay: "z-50",
  toast: "z-[60]",
} as const;

/** Attribute on the toast region. */
export const TOASTER_ATTR = "data-hz-toaster";

/** For an overlay's `onPointerDownOutside` / `onInteractOutside`: clicking a toast must not dismiss the overlay. */
export function ignoreToaster(e: { target: EventTarget | null; preventDefault: () => void; detail?: { originalEvent?: Event } }): void {
  const t = e.target;
  if (t instanceof Element && t.closest(`[${TOASTER_ATTR}]`)) e.preventDefault();
}
