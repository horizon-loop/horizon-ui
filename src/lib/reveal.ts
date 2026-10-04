/**
 * Scrolls `scroller` (and nothing else) the least amount that brings `item` fully into view along one axis. Unlike
 * `scrollIntoView`, it never scrolls the page or any other ancestor, so a component that keeps its selection visible
 * does not yank the window when it mounts below the fold.
 */
export function revealIn(scroller: HTMLElement, item: HTMLElement, axis: "x" | "y"): void {
  const box = scroller.getBoundingClientRect();
  const r = item.getBoundingClientRect();
  const [start, end, viewStart, viewEnd] = axis === "x" ? [r.left, r.right, box.left, box.right] : [r.top, r.bottom, box.top, box.bottom];
  const delta = start < viewStart ? start - viewStart : end > viewEnd ? end - viewEnd : 0;
  if (delta === 0) return;
  if (axis === "x") scroller.scrollLeft += delta;
  else scroller.scrollTop += delta;
}
