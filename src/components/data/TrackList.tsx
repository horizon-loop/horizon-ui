import { useRef } from "react";
import type { KeyboardEvent, ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { setRefs } from "../../lib/setRefs";
import { DISABLED_DATA } from "../../lib/disabled";
import { useControllable } from "../../lib/useControllable";
import { useGlide } from "../../lib/useGlide";
import { useRoving } from "../../lib/useRoving";
import * as Icons from "../../icons/index";
import { isDemo } from "../../lib/demo";

export interface TrackItem { id: string; label: ReactNode; icon?: ReactNode; description?: ReactNode; trailing?: ReactNode; disabled?: boolean }
export interface TrackListProps {
  items?: TrackItem[];
  value?: string; defaultValue?: string; onValueChange?: (id: string) => void;
  onActivate?: (id: string) => void; className?: string; "aria-label"?: string; dense?: boolean; ref?: Ref<HTMLDivElement>;
}

export const DEFAULT_ITEMS: TrackItem[] = [
  { id: "kotlin-service", label: "kotlin-service", description: "~/work/kotlin-service" },
  { id: "web-console", label: "web-console", description: "~/work/web-console" },
  { id: "billing-api", label: "billing-api", description: "~/work/billing-api" },
  { id: "data-pipeline", label: "data-pipeline", description: "~/work/data/pipeline" },
  { id: "design-system", label: "design-system", description: "~/dev/design-system" },
  { id: "infra", label: "infra", description: "~/work/infra" },
];

/** Selectable list whose hover/focus highlight is one raised keycap gliding between rows. Roving focus; Enter selects and activates.
 *
 * @example
 * ```tsx
 * const PROJECTS = [
 *   { id: "kotlin-service", label: "kotlin-service", description: "~/work/kotlin-service" },
 *   { id: "web-console", label: "web-console", description: "~/work/web-console" },
 *   { id: "billing-api", label: "billing-api", description: "~/work/billing-api" },
 *   { id: "data-pipeline", label: "data-pipeline", description: "~/work/data/pipeline" },
 *   { id: "design-system", label: "design-system", description: "~/dev/design-system" },
 * ];
 *
 * <TrackList aria-label="Projects" items={PROJECTS} defaultValue="kotlin-service" />
 * ```
 * @see {@link https://horizonui.dev/docs/components/track-list.md}
 */
export function TrackList(props: TrackListProps) {
  const demo = isDemo(props, ["dense"]);
  const { items = demo ? DEFAULT_ITEMS : [], value, defaultValue, onValueChange, onActivate, className, "aria-label": ariaLabel = "List", dense, ref } = props;
  const [sel, setSel] = useControllable<string | undefined>({ value, defaultValue, onChange: (v) => v !== undefined && onValueChange?.(v) });
  const rootRef = useRef<HTMLDivElement>(null);
  const glide = useGlide(rootRef, { selector: "[role=option]" });
  const roving = useRoving({
    ids: items.map((i) => i.id), disabled: (id) => !!items.find((i) => i.id === id)?.disabled,
    containerRef: rootRef, attr: "data-item-id", selectedId: sel,
  });
  const tabId = roving.tabId;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (roving.onKeyDown(e)) return;
    if (e.key !== "Enter" && e.key !== " ") return;
    const id = roving.currentId(e);
    if (id === undefined) return;
    e.preventDefault();
    setSel(id);
    if (e.key === "Enter") onActivate?.(id);
  };

  return (
    <div
      ref={setRefs(rootRef, ref)}
      role="listbox"
      aria-label={ariaLabel}
      className={cn("relative flex flex-col font-hz-sans", className)}
      onKeyDown={onKeyDown}
      {...glide.handlers}
    >
      <div aria-hidden="true" data-glide-highlight="" style={glide.style} className="z-0 rounded-hz-key bg-hz-key shadow-hz-key" />
      {items.map((it) => (
        <div
          key={it.id}
          role="option"
          data-item-id={it.id}
          data-glide-row=""
          aria-selected={sel === it.id}
          aria-disabled={it.disabled || undefined}
          data-disabled={it.disabled ? "" : undefined}
          tabIndex={it.id === tabId ? 0 : -1}
          className={cn(
            "relative z-10 flex cursor-default select-none items-center gap-2.5 rounded-hz-key px-2.5 text-hz-md text-hz-fg outline-none hz-focus-ring hz-transition",
            dense ? "h-hz-row" : "h-hz-list-row",
            sel === it.id && "bg-hz-selected",
            DISABLED_DATA,
          )}
          onMouseDown={(e) => { if (it.disabled) e.preventDefault(); }}
          onClick={() => { if (it.disabled) return; roving.onItemFocus(it.id); setSel(it.id); }}
          onDoubleClick={() => !it.disabled && onActivate?.(it.id)}
          onFocus={() => roving.onItemFocus(it.id)}
        >
          {it.icon ?? <Icons.Folder size={16} className="shrink-0 text-hz-fg-subtle" />}
          <span className="min-w-0 truncate">{it.label}</span>
          {it.description != null && <span className="min-w-0 flex-1 truncate text-hz-sm text-hz-fg-subtle">{it.description}</span>}
          {it.description == null && <span className="flex-1" />}
          {it.trailing != null && <span className="shrink-0 text-hz-xs text-hz-fg-subtle">{it.trailing}</span>}
        </div>
      ))}
    </div>
  );
}
