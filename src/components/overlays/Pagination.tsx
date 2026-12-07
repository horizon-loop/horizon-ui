import { useEffect, useRef } from "react";
import type { Ref } from "react";
import { setRefs } from "../../lib/setRefs";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { IconButton } from "../actions/IconButton";
import { HIGHLIGHT } from "../actions/selected";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { AgentPart, useAgentNode } from "../../lib/useAgentNode";

export interface PaginationProps {
  /** Current page, 1-based (controlled / uncontrolled). Default 3. */
  page?: number;
  defaultPage?: number;
  /** Default 12. */
  pageCount?: number;
  /** The new page, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onPageChange?: (p: number, details: ChangeDetails) => void;
  /** Pages shown on each side of the current one. Default 1. */
  siblings?: number;
  className?: string;
  ref?: Ref<HTMLElement>;
}

type Entry = number | "gap-start" | "gap-end";

const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

/** Page numbers with the first and last page always present and "…" where pages are skipped. */
function entries(page: number, count: number, siblings: number): Entry[] {
  if (count <= siblings * 2 + 5) return range(1, count);
  const left = Math.max(page - siblings, 1);
  const right = Math.min(page + siblings, count);
  // A gap that would hide a single page shows that page instead.
  const dotsLeft = left > 3;
  const dotsRight = right < count - 2;
  const edge = 3 + siblings * 2;
  if (!dotsLeft) return [...range(1, edge), "gap-end", count];
  if (!dotsRight) return [1, "gap-start", ...range(count - edge + 1, count)];
  return [1, "gap-start", ...range(left, right), "gap-end", count];
}

const PAGE = "grid h-hz-control-md min-w-hz-control-md place-items-center rounded-hz-control px-2 text-hz-base hz-tabular hz-focus-ring hz-transition";

/** Page navigation with previous and next keys. The current page is raised like any other highlighted item.
 *
 * @example
 * ```tsx
 * <Pagination />
 * ```
 * @see {@link https://horizonui.dev/docs/components/pagination.md}
 */
export function Pagination(props: PaginationProps) {
  const demo = isDemo(props, ["siblings"]);
  const { page, defaultPage = demo ? 3 : 1, pageCount = demo ? 12 : 1, onPageChange, siblings = 1, className, ref } = props;
  const [value, setValue] = useControllable<number>({ value: page, defaultValue: defaultPage, onChange: onPageChange });
  const current = Math.min(Math.max(1, value), Math.max(1, pageCount));
  useAgentNode(() => ({
    kind: "Pagination", element: nav, label: "Pagination", state: { value: current }, set: setValue, extra: { min: 1, max: pageCount }, reveals: true,
    items: Array.from({ length: pageCount }, (_, i) => ({ value: String(i + 1), label: `page ${i + 1}` })),
  }));
  const nav = useRef<HTMLElement>(null);
  // Page that Previous or Next was heading to when it will disable itself there. Controlled parents may ignore the change,
  // so the refocus applies only when `current` actually arrives at that page, and any other interaction cancels it.
  const refocus = useRef<number | null>(null);
  useEffect(() => {
    const target = refocus.current;
    refocus.current = null;
    if (target === current) nav.current?.querySelector<HTMLElement>('[aria-current="page"]')?.focus();
  }, [current]);
  const step = (to: number) => { go(to); if (to >= 1 && to <= pageCount && to !== current && (to <= 1 || to >= pageCount)) refocus.current = to; };
  const go = (p: number) => { refocus.current = null; if (p >= 1 && p <= pageCount && p !== current) setValue(p); };
  return (
    <nav ref={setRefs(nav, ref)} aria-label="Pagination" className={cn("flex items-center gap-1", className)}>
      {/* Its buttons are the pagination's parts: an agent sets the page on the Pagination itself. */}
      <AgentPart.Provider value>
      <IconButton label="Previous page" icon={<Icons.ChevronLeft />} disabled={current <= 1} onClick={() => step(current - 1)} />
      {entries(current, pageCount, Math.max(0, siblings)).map((e) =>
        typeof e === "number" ? (
          <button
            key={e}
            type="button"
            aria-label={`Page ${e}`}
            aria-current={e === current ? "page" : undefined}
            onClick={() => go(e)}
            className={cn(PAGE, e === current ? HIGHLIGHT : "text-hz-fg-muted hover:bg-hz-hover-2 hover:text-hz-fg")}
          >
            {e}
          </button>
        ) : (
          <span key={e} aria-hidden="true" className="grid h-hz-control-md min-w-6 place-items-center text-hz-base text-hz-fg-subtle">…</span>
        ),
      )}
      <IconButton label="Next page" icon={<Icons.ChevronRight />} disabled={current >= pageCount} onClick={() => step(current + 1)} />
      </AgentPart.Provider>
    </nav>
  );
}
