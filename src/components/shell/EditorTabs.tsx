import { useEffect, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { HIGHLIGHT } from "../actions/selected";
import { setRefs } from "../../lib/setRefs";
import { revealIn } from "../../lib/reveal";
import { useControllable } from "../../lib/useControllable";
import { useRoving } from "../../lib/useRoving";
import * as Icons from "../../icons/index";
import { FileIcon, fileKindFromName } from "../../icons/fileTypes";
import type { FileKind } from "../../icons/fileTypes";
import { DEMO_TABS } from "./fixtures";
import { isDemo } from "../../lib/demo";

export interface EditorTab {
  id: string;
  label: string;
  /** File icon kind; derived from the label's extension when omitted. */
  kind?: FileKind;
  /** Unsaved changes: a 6px dot that turns into the close button on hover. */
  dirty?: boolean;
  /** Pinned tabs show a pin and cannot be closed. */
  pinned?: boolean;
  /** Preview tabs (opened by a single click) are italic. */
  preview?: boolean;
}
export interface EditorTabsProps {
  /** Default: four demo files (dirty, plain, preview, pinned). */
  tabs?: EditorTab[];
  active?: string;
  defaultActive?: string;
  onActiveChange?: (id: string) => void;
  /** Called by the close button, or by Delete or Backspace on the focused tab. */
  onClose?: (id: string) => void;
  /** Trailing slot after the tabs (split, overflow menu). */
  actions?: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const TAB = "relative inline-flex h-[30px] shrink-0 select-none items-center gap-[7px] rounded-hz-control pl-3 pr-7 text-hz-base hz-focus-ring hz-transition [&_svg]:size-3.5";
const TAB_ON = HIGHLIGHT;
const TAB_OFF = "text-hz-fg-muted hover:bg-hz-hover-2 hover:text-hz-fg";
const SLOT = "absolute right-1.5 top-1/2 grid size-4 -translate-y-1/2 place-items-center rounded-hz-chip";
/** The fade is always on the scroller; its two widths are set through custom properties (0 when nothing is clipped). */
const FADE = "[mask-image:linear-gradient(to_right,transparent,oklch(0%_0_0)_var(--hz-fade-l),oklch(0%_0_0)_calc(100%_-_var(--hz-fade-r)),transparent)]";

/** The open-files strip above the editor. A roving tablist: arrows move focus, Delete or Backspace closes the focused tab.
 *
 * @example
 * ```tsx
 * const shell = "overflow-hidden rounded-hz-tray bg-hz-surface shadow-hz-2";
 *
 * const cap = "mb-2 text-hz-xs text-hz-fg-subtle";
 *
 * <>
 *   <div className={cap}>Dirty, plain, preview (italic) and pinned tabs</div>
 *   <div className={shell}><EditorTabs /></div>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/editor-tabs.md}
 */
export function EditorTabs(props: EditorTabsProps) {
  const demo = isDemo(props);
  const { tabs = demo ? DEMO_TABS : [], active, defaultActive, onActiveChange, onClose, actions, className, ref } = props;
  const [current, setCurrent] = useControllable<string>({ value: active, defaultValue: defaultActive ?? tabs[0]?.id ?? "", onChange: onActiveChange });
  const list = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState({ l: 0, r: 0 });
  const roving = useRoving({ ids: tabs.map((t) => t.id), containerRef: list, attr: "data-item-id", selectedId: current, orientation: "horizontal" });

  const measure = () => {
    const el = scroller.current;
    if (!el) return;
    const l = el.scrollLeft > 1 ? 20 : 0;
    const r = el.scrollLeft + el.clientWidth < el.scrollWidth - 1 ? 20 : 0;
    setFade((f) => (f.l === l && f.r === r ? f : { l, r }));
  };
  // Re-measure whenever the set of tabs or any label changes, and when the strip or its content resizes.
  const signature = tabs.map((t) => `${t.id}:${t.label}`).join("|");
  useEffect(() => {
    measure();
    const el = scroller.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (list.current) ro.observe(list.current);
    return () => ro.disconnect();
  }, [signature]);
  useEffect(() => {
    const tab = list.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (tab && scroller.current) revealIn(scroller.current, tab, "x");
  }, [current]);

  /** Closes a tab and keeps keyboard focus in the strip: the next tab, or the previous one when the last tab closed. */
  const closeFromKeyboard = (id: string) => {
    // Without a handler nothing closes, so focus stays on the tab.
    if (!onClose) return;
    const i = tabs.findIndex((t) => t.id === id);
    const next = (tabs[i + 1] ?? tabs[i - 1])?.id;
    onClose(id);
    if (next !== undefined) roving.focusItem(next);
  };

  return (
    <div ref={ref} className={cn("flex h-10 shrink-0 items-center gap-1 px-1.5", className)}>
      <div
        ref={scroller}
        onScroll={measure}
        style={{ "--hz-fade-l": `${fade.l}px`, "--hz-fade-r": `${fade.r}px` } as React.CSSProperties}
        className={cn("min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]", FADE)}
      >
        <div ref={setRefs(list)} role="tablist" aria-label="Open files" onKeyDown={(e) => { roving.onKeyDown(e); }} className="flex w-max items-center gap-0.5">
          {tabs.map((t) => {
            const selected = t.id === current;
            const closable = !t.pinned;
            return (
              <span key={t.id} role="presentation" className="group relative inline-flex">
                <button
                  type="button"
                  role="tab"
                  data-item-id={t.id}
                  aria-selected={selected}
                  tabIndex={t.id === roving.tabId ? 0 : -1}
                  aria-keyshortcuts={closable ? "Delete" : undefined}
                  onFocus={() => roving.onItemFocus(t.id)}
                  onClick={() => setCurrent(t.id)}
                  onKeyDown={closable ? (e) => { if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); closeFromKeyboard(t.id); } } : undefined}
                  className={cn(TAB, selected ? TAB_ON : TAB_OFF)}
                >
                  <FileIcon kind={t.kind ?? fileKindFromName(t.label)} />
                  <span className={cn("truncate", t.preview && "italic")}>{t.label}</span>
                  {t.dirty && <span className="sr-only">unsaved changes</span>}
                  {t.pinned && <Icons.Pin aria-hidden="true" className={cn(SLOT, "p-0.5 text-hz-fg-subtle")} />}
                  {t.dirty && !t.pinned && <span aria-hidden="true" className={cn(SLOT, "pointer-events-none group-hover:hidden group-focus-within:hidden")}><span className="size-1.5 rounded-full bg-hz-fg-subtle" /></span>}
                </button>
                {closable && (
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    aria-label={`Close ${t.label}`}
                    onClick={() => onClose?.(t.id)}
                    className={cn(SLOT, "text-hz-fg-subtle hz-focus-ring hz-transition hover:bg-hz-hover-2 hover:text-hz-fg group-hover:opacity-100 group-focus-within:opacity-100", selected && !t.dirty ? "opacity-100" : "opacity-0")}
                  >
                    <Icons.Close className="size-3" />
                  </button>
                )}
              </span>
            );
          })}
        </div>
      </div>
      {actions != null && <div className="flex shrink-0 items-center gap-0.5">{actions}</div>}
    </div>
  );
}
