import { useLayoutEffect, useState } from "react";
import type { RefObject } from "react";

export interface SlidingBox { left: number; top: number; width: number; height: number }

/** Measures the active item of a container so one indicator element can slide to it (SegmentedControl, Tabs).
 * `selector` matches the active item inside `rootRef`; `deps` re-measure when the selection or layout inputs change.
 * `animate` turns true only after the first position has painted, so the indicator never glides in from nowhere.
 * Spec the indicator with `style={{ left, top, width, height }}` and add the transition class while `animate`. */
export function useSlidingBox(rootRef: RefObject<HTMLElement | null>, selector: string, deps: readonly unknown[]) {
  const [box, setBox] = useState<SlidingBox | null>(null);
  const [animate, setAnimate] = useState(false);

  useLayoutEffect(() => {
    const measure = () => {
      const el = rootRef.current?.querySelector<HTMLElement>(selector);
      setBox(el ? { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight } : null);
    };
    measure();
    const root = rootRef.current;
    if (typeof ResizeObserver === "undefined" || !root) return;
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    // The active item resizes on its own too (a font swap in a full-width list leaves the root's size unchanged).
    const active = root.querySelector<HTMLElement>(selector);
    if (active) ro.observe(active);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rootRef, selector, ...deps]);

  useLayoutEffect(() => {
    if (box && !animate) {
      const id = requestAnimationFrame(() => setAnimate(true));
      return () => cancelAnimationFrame(id);
    }
  }, [box, animate]);

  return { box, animate };
}
