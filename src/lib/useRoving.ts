import { useState } from "react";
import type { KeyboardEvent, RefObject } from "react";

/** What useRoving needs: the items' ids in order, their container and the attribute that names each item. */
export interface RovingOptions {
  /** Every item id in visual order, disabled ones included. */
  ids: string[];
  /** Disabled items are skipped by every key and never take the tab stop. */
  disabled?: (id: string) => boolean;
  /** The element that holds the items. */
  containerRef: RefObject<HTMLElement | null>;
  /** Attribute carrying each item's id, e.g. `data-item-id`. */
  attr: string;
  /** Arrow keys wrap past the ends. Default false: they clamp (ruling R59). */
  wrap?: boolean;
  /** Takes the tab stop until focus moves, so the selected item is where Tab lands. */
  selectedId?: string;
  /** `vertical` (default) moves with ArrowUp/Down, `horizontal` with ArrowLeft/Right (tablists). Home and End work in both. */
  orientation?: "vertical" | "horizontal";
  /** Called with the id keyboard navigation moved to (Tree and selection-follows-focus lists use it to select). */
  onMove?: (id: string) => void;
}

/** Roving tabindex for lists, trees, grids and tablists: one tab stop, arrow keys along the orientation, Home/End, disabled items skipped. */
export function useRoving({ ids, disabled, containerRef, attr, wrap = false, selectedId, onMove, orientation = "vertical" }: RovingOptions) {
  const [focusId, setFocusId] = useState<string | undefined>();
  const enabled = ids.filter((id) => !disabled?.(id));
  const tabId = [focusId, selectedId].find((id) => id !== undefined && enabled.includes(id)) ?? enabled[0];

  /** Moves the tab stop and DOM focus to an item. */
  const focusItem = (id: string) => {
    setFocusId(id);
    containerRef.current?.querySelector<HTMLElement>(`[${attr}="${CSS.escape(id)}"]`)?.focus();
  };
  /** Call from each item's focus and click handlers so the stop follows the user. */
  const onItemFocus = (id: string) => { if (!disabled?.(id)) setFocusId(id); };

  /** The item an event concerns. Focus resting on a disabled item acts from the tab stop. */
  const currentId = (e: { target: EventTarget }) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>(`[${attr}]`)?.getAttribute(attr) ?? undefined;
    return id !== undefined && enabled.includes(id) ? id : tabId;
  };

  const NEXT = orientation === "horizontal" ? "ArrowRight" : "ArrowDown";
  const PREV = orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";
  /** Handles the orientation's two arrow keys, Home and End; returns true when the key was consumed. */
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || ![NEXT, PREV, "Home", "End"].includes(e.key)) return false;
    const id = currentId(e);
    const cur = id === undefined ? -1 : enabled.indexOf(id);
    if (cur < 0) return false;
    e.preventDefault();
    const last = enabled.length - 1;
    const step = e.key === NEXT ? cur + 1 : cur - 1;
    const to = e.key === "Home" ? 0 : e.key === "End" ? last : wrap ? (step + enabled.length) % enabled.length : Math.min(last, Math.max(0, step));
    focusItem(enabled[to]);
    onMove?.(enabled[to]);
    return true;
  };

  return { tabId, focusItem, onKeyDown, onItemFocus, currentId };
}
