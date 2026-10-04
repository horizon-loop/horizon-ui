import { useEffect, useState } from "react";
import type { RefObject } from "react";

/** True once the element has come within `margin` of the viewport; stays true. Used to start demos when the visitor
 * reaches them and to mount heavy specimens lazily. */
export function useSeen(ref: RefObject<Element | null>, margin = "0px 0px -15% 0px"): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen || !ref.current) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); }
    }, { rootMargin: margin });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen, ref, margin]);
  return seen;
}
