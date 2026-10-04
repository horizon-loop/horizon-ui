import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

/** Renders a screen designed at a fixed size (the composed screens are 1440 × 900) shrunk to the available width with
 * CSS zoom, so it stays live and its menus and popovers still line up. Never enlarges. */
export function ScaledFrame({ width, height, children, className }: { width: number; height: number; children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useLayoutEffect(() => {
    const el = box.current!;
    const fit = () => setZoom(Math.min(1, el.clientWidth / width));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={box} className={className}>
      <div style={{ width, height, zoom }}>{children}</div>
    </div>
  );
}
