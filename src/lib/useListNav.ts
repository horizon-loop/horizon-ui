import { useId, useState } from "react";
import type { KeyboardEvent } from "react";

/** What useListNav needs: how many options show, which are disabled, and the list's open state. */
export interface ListNavOptions {
  /** Number of options currently shown. */
  count: number;
  /** Disabled options are skipped. */
  isDisabled?: (index: number) => boolean;
  /** Whether the list shows. */
  open: boolean;
  /** Called to open or close the list: an arrow key opens it, Escape closes it. */
  onOpenChange: (open: boolean) => void;
  /** Extra work when Escape closes the list (reset a draft, mark dismissed). */
  onEscape?: () => void;
}

/** Active-descendant navigation for filterable lists (Combobox, TagInput): active index, wrap, skip disabled, option ids, ArrowUp/Down/Escape. Enter stays with the caller. */
export function useListNav({ count, isDisabled, open, onOpenChange, onEscape }: ListNavOptions) {
  const uid = useId();
  const [active, setActive] = useState(-1);
  const listId = `${uid}-list`;
  const optionId = (i: number) => `${uid}-opt-${i}`;
  const reset = () => setActive(-1);

  const move = (dir: 1 | -1) => {
    if (!count || Array.from({ length: count }, (_, i) => i).every((i) => isDisabled?.(i))) return false;
    setActive((a) => {
      let i = a;
      do i = i < 0 ? (dir === 1 ? 0 : count - 1) : (i + dir + count) % count;
      while (isDisabled?.(i));
      return i;
    });
    return true;
  };

  /** Handles ArrowDown, ArrowUp and Escape; returns true when the key was consumed. */
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!count) return false;
      e.preventDefault();
      onOpenChange(true);
      move(e.key === "ArrowDown" ? 1 : -1);
      return true;
    }
    if (e.key === "Escape" && open) {
      e.preventDefault();
      onOpenChange(false);
      reset();
      onEscape?.();
      return true;
    }
    return false;
  };

  return { active, setActive, reset, move, onKeyDown, listId, optionId, activeId: open && active >= 0 ? optionId(active) : undefined };
}
