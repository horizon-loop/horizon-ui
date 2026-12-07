import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, FocusEvent, PointerEvent, RefObject } from "react";
import { useMotionReduced } from "./useMotionReduced";

/** Which rows of the container the useGlide highlight can land on. */
export interface GlideOptions {
  /** Matches the rows the highlight can land on. Default `[data-glide-row]`. */
  selector?: string;
}

interface Box { top: number; left: number; width: number; height: number }

const isDisabled = (el: Element) => el.getAttribute("aria-disabled") === "true" || el.hasAttribute("data-disabled");

/** One absolutely-positioned highlight that glides to the hovered or focused row of a container (menus, Tree, TrackList, Sidebar).
 * The container must be `position: relative`. Render a child with `style={glide.style}`, spread `glide.handlers` on the container,
 * and keep the rows above the highlight (`relative`). Disabled rows (`aria-disabled="true"` or `data-disabled`) are ignored.
 *
 * The highlight follows its row when layout changes: it re-measures after every render of the host component, when the container
 * resizes (ResizeObserver, where available), when its subtree gains or loses nodes, and when a transition or animation ends inside the container. It hides if the row
 * leaves the DOM.
 *
 * When the pointer leaves the container the highlight hides even if keyboard focus remains on a row; only the focus ring shows then.
 *
 * `moveTo(element)` places the highlight on any element inside the container, for rows that are not reached through the
 * handlers, for example a portalled submenu trigger or a programmatic target. `hide()` clears it. */
export function useGlide(containerRef: RefObject<HTMLElement | null>, { selector = "[data-glide-row]" }: GlideOptions = {}) {
  const reduced = useMotionReduced();
  const [box, setBox] = useState<Box | null>(null);
  const [visible, setVisible] = useState(false);
  const [glides, setGlides] = useState(false);
  const wasVisible = useRef(false);
  const rowRef = useRef<Element | null>(null);
  const boxRef = useRef<Box | null>(null);

  const hide = useCallback(() => {
    wasVisible.current = false;
    rowRef.current = null;
    setVisible(false);
  }, []);

  const measure = useCallback((row: Element): Box | null => {
    const c = containerRef.current;
    if (!c) return null;
    const cr = c.getBoundingClientRect();
    const rr = row.getBoundingClientRect();
    return { top: rr.top - cr.top - c.clientTop + c.scrollTop, left: rr.left - cr.left - c.clientLeft + c.scrollLeft, width: rr.width, height: rr.height };
  }, [containerRef]);

  const moveTo = useCallback((row: Element | null) => {
    const c = containerRef.current;
    if (!c || !row || !c.contains(row) || isDisabled(row)) return hide();
    const prevRow = rowRef.current;
    rowRef.current = row;
    const next = measure(row);
    if (!next) return hide();
    const prev = boxRef.current;
    // Same row, same place, already showing: nothing to update (pointermove fires continuously inside a row).
    if (wasVisible.current && row === prevRow && prev && prev.top === next.top && prev.left === next.left && prev.width === next.width && prev.height === next.height) return;
    boxRef.current = next;
    setBox(next);
    // A highlight that was hidden appears in place; only a visible one glides.
    setGlides(wasVisible.current);
    wasVisible.current = true;
    setVisible(true);
  }, [containerRef, hide, measure]);

  /** Re-measure the current row; hide if it left the DOM. */
  const refresh = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    if (!row.isConnected) return hide();
    const next = measure(row);
    if (!next) return;
    const prev = boxRef.current;
    if (prev && prev.top === next.top && prev.left === next.left && prev.width === next.width && prev.height === next.height) return;
    boxRef.current = next;
    setBox(next);
    setGlides(true);
  }, [hide, measure]);

  // Layout may have changed in the render that just committed (expand, collapse, controlled props).
  useLayoutEffect(() => { refresh(); });

  useEffect(() => {
    const c = containerRef.current;
    if (!c) return;
    const ro = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => refresh());
    ro?.observe(c);
    // Rows mounting or unmounting inside the container (a collapsible removing its content) move the rows below them.
    const mo = typeof MutationObserver === "undefined" ? undefined : new MutationObserver(() => refresh());
    mo?.observe(c, { childList: true, subtree: true });
    c.addEventListener("transitionend", refresh);
    c.addEventListener("animationend", refresh);
    return () => {
      ro?.disconnect();
      mo?.disconnect();
      c.removeEventListener("transitionend", refresh);
      c.removeEventListener("animationend", refresh);
    };
  }, [containerRef, refresh]);

  const rowOf = (target: EventTarget) => (target instanceof Element ? target.closest(selector) : null);

  const handlers = {
    onPointerMove: (e: PointerEvent<HTMLElement>) => moveTo(rowOf(e.target)),
    onPointerLeave: () => hide(),
    onFocus: (e: FocusEvent<HTMLElement>) => {
      const row = rowOf(e.target);
      if (row) moveTo(row);
    },
    onBlur: (e: FocusEvent<HTMLElement>) => {
      if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) hide();
    },
  };

  const move = "transform var(--hz-dur-2) var(--hz-ease-out), height var(--hz-dur-2) var(--hz-ease-out)";
  const style: CSSProperties = {
    position: "absolute",
    top: 0,
    left: box?.left ?? 0,
    width: box?.width ?? 0,
    height: box?.height ?? 0,
    transform: `translateY(${box?.top ?? 0}px)`,
    opacity: visible ? 1 : 0,
    pointerEvents: "none",
    transition: reduced ? "none" : `${glides ? `${move}, ` : ""}opacity var(--hz-dur-2) var(--hz-ease-out)`,
  };

  return { style, handlers, moveTo, hide };
}
