import { useEffect, useRef, useState } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { setRefs } from "../../lib/setRefs";
import { useControllable } from "../../lib/useControllable";
import type { Tone } from "../../lib/types";
import * as Icons from "../../icons/index";
import { Button } from "../actions/Button";
import { Card } from "../data/Card";
import { Stat } from "../data/Stat";
import { DEMO_INSIGHTS } from "./fixtures";
import { useMotionReduced } from "../../lib/useMotionReduced";
import { isDemo } from "../../lib/demo";

export interface Insight { id: string; title: string; value?: string; delta?: number; body?: string; series?: number[]; tone?: Tone }
export interface InsightCarouselProps {
  insights?: Insight[];
  /** Cards per page. Default 3. */
  pageSize?: number;
  /** Zero-based page. Controlled when set. */
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const PAGER_BUTTON = "w-hz-control-sm px-0";
const DOT = "grid size-hz-control-sm place-items-center rounded-full hz-focus-ring";

/** Metric cards a page at a time, with previous and next buttons, one dot per page and a "Page N of M" status.
 *
 * @example
 * ```tsx
 * <InsightCarousel />
 * ```
 * @see {@link https://horizonui.dev/docs/components/insight-carousel.md}
 */
export function InsightCarousel(props: InsightCarouselProps) {
  const demo = isDemo(props, ["pageSize"]);
  const { insights = demo ? DEMO_INSIGHTS : [], pageSize = 3, page, defaultPage = 0, onPageChange, className, ref } = props;
  const [current, setCurrent] = useControllable<number>({ value: page, defaultValue: defaultPage, onChange: onPageChange });
  const [moved, setMoved] = useState(false);
  const reduced = useMotionReduced();
  const rootRef = useRef<HTMLDivElement>(null);
  const size = Math.max(1, Math.floor(pageSize));
  const pages = Math.max(1, Math.ceil(insights.length / size));
  const at = Math.min(Math.max(0, current), pages - 1);
  // The button that was pressed to change the page; focus is repaired only if that very button is now disabled.
  const pressed = useRef<HTMLElement | null>(null);
  const go = (n: number, from?: HTMLElement) => {
    const to = Math.min(Math.max(0, n), pages - 1);
    if (to === at) return;
    pressed.current = from ?? null;
    setMoved(true);
    setCurrent(to);
  };
  // Pressing Previous or Next can disable it (first or last page); focus would be lost, so it moves to the current dot.
  useEffect(() => {
    if (!moved) return;
    const from = pressed.current as HTMLButtonElement | null;
    pressed.current = null;
    if (!from || !from.disabled) return;
    const active = document.activeElement;
    if (active && active !== document.body && active !== from) return;
    rootRef.current?.querySelector<HTMLElement>('[aria-current="true"]')?.focus();
  }, [at, moved]);
  const visible = insights.slice(at * size, at * size + size);
  return (
    <div ref={setRefs(rootRef, ref)} role="group" aria-label="Insights" className={cn("flex flex-col gap-3 font-hz-sans", className)}>
      <div
        key={at} data-page-body=""
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        className={cn("grid gap-3", moved && !reduced && "hz-animate-slide-up")}
      >
        {visible.map((i) => (
          <Card key={i.id} role="article" aria-label={i.title} title={null} description={null} className="min-w-0">
            <Stat label={i.title} value={i.value ?? "n/a"} delta={i.delta ?? null} tone={i.tone} spark={i.series ?? []} />
            {i.body && <p className="text-hz-sm text-hz-fg-muted">{i.body}</p>}
          </Card>
        ))}
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-center gap-1">
          <Button variant="ghost" size="sm" aria-label="Previous page" className={PAGER_BUTTON} leading={<Icons.ChevronLeft />} children={null} disabled={at === 0} onClick={(e) => go(at - 1, e.currentTarget)} />
          <div role="group" aria-label="Pages" className="flex items-center">
            {Array.from({ length: pages }, (_, n) => (
              <button
                key={n} type="button" aria-label={`Go to page ${n + 1}`} aria-current={n === at ? "true" : undefined}
                onClick={(e) => go(n, e.currentTarget)} className={DOT}
              >
                <span aria-hidden="true" className={cn("h-1.5 rounded-full hz-transition", n === at ? "w-4 bg-hz-ink-fill" : "w-1.5 bg-hz-line-strong")} />
              </button>
            ))}
          </div>
          <Button variant="ghost" size="sm" aria-label="Next page" className={PAGER_BUTTON} leading={<Icons.ChevronRight />} children={null} disabled={at === pages - 1} onClick={(e) => go(at + 1, e.currentTarget)} />
          <span role="status" className="ml-2 text-hz-sm text-hz-fg-muted hz-tabular">Page {at + 1} of {pages}</span>
        </div>
      )}
    </div>
  );
}
