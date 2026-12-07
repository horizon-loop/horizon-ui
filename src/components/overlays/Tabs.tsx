import { createContext, useContext, useRef } from "react";
import type { ReactNode, Ref } from "react";
import { Tabs as RTabs } from "radix-ui";
import { cn } from "../../lib/cn";
import { DISABLED_ATTR } from "../../lib/disabled";
import { setRefs } from "../../lib/setRefs";
import { useControllable } from "../../lib/useControllable";
import { useSlidingBox } from "../../lib/useSlidingBox";
import * as Icons from "../../icons/index";
import { Counter } from "../data/Counter";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { itemsOf, useAgentNode } from "../../lib/useAgentNode";

export interface TabItem { value: string; label: ReactNode; icon?: ReactNode; count?: number; disabled?: boolean; closable?: boolean }
export interface TabsProps {
  /** Default: Overview, Changes (12), Checks, Files. */
  items?: TabItem[];
  value?: string;
  defaultValue?: string;
  /** The selected tab, with who selected it (`details.source`); `details.cancel()` keeps the current one. */
  onValueChange?: (v: string, details: ChangeDetails) => void;
  /** Called when a closable tab's close button is pressed, or Delete or Backspace is pressed on the focused tab. */
  onClose?: (value: string) => void;
  /** `pill` (default): a well with a sliding keycap. `underline`: dense chrome with a sliding ink bar. */
  variant?: "underline" | "pill";
  size?: "sm" | "md";
  /** Content, keyed by value through TabPanel. */
  children?: ReactNode;
  className?: string;
  "aria-label"?: string;
  ref?: Ref<HTMLDivElement>;
}

export const DEFAULT_ITEMS: TabItem[] = [
  { value: "overview", label: "Overview" },
  { value: "changes", label: "Changes", count: 12 },
  { value: "checks", label: "Checks" },
  { value: "files", label: "Files" },
];

const TRIGGER = {
  pill: { sm: "h-6 px-2.5 text-hz-sm rounded-full", md: "h-7 px-3 text-hz-base rounded-full" },
  underline: { sm: "h-8 px-2.5 text-hz-sm rounded-hz-chip", md: "h-9 px-3 text-hz-base rounded-hz-chip" },
} as const;
const LIST = {
  pill: "hz-well relative inline-flex items-center gap-0.5 rounded-full p-[3px]",
  underline: "relative flex items-end gap-1 hz-hairline-b",
} as const;
const INDICATOR = { pill: "rounded-full bg-hz-key shadow-hz-key", underline: "bottom-0 h-0.5 rounded-full bg-hz-fg" } as const;
const Present = createContext(false);

/**
 * Tabbed navigation. Pair each item with a `TabPanel` of the same value. Inactive labels use the muted foreground.
 * The pill variant is a raised keycap in a well, for page content. The CommandPalette result tabs are a different,
 * intentional look: a raised pill directly on a tray, used only inside trays.
 *
 * @example
 * ```tsx
 * const ITEMS = [
 *   { value: "overview", label: "Overview" },
 *   { value: "changes", label: "Changes", count: 12 },
 *   { value: "checks", label: "Checks" },
 *   { value: "files", label: "Files" },
 * ];
 *
 * <Tabs aria-label="Run" items={ITEMS} defaultValue="changes">
 *   <TabPanel value="overview">Overview of the current run.</TabPanel>
 *   <TabPanel value="changes">12 files changed across 3 modules.</TabPanel>
 *   <TabPanel value="checks">All checks passed.</TabPanel>
 *   <TabPanel value="files">48 files in the working tree.</TabPanel>
 * </Tabs>
 * ```
 * @see {@link https://horizonui.dev/docs/components/tabs.md}
 */
export function Tabs(props: TabsProps) {
  const demo = isDemo(props);
  const {
    items = demo ? DEFAULT_ITEMS : [], value, defaultValue, onValueChange, onClose, variant = "pill", size = "md", children, className, "aria-label": ariaLabel, ref,
  } = props;
  const [current, setCurrent] = useControllable<string>({ value, defaultValue: defaultValue ?? items[0]?.value ?? "", onChange: onValueChange });
  const list = useRef<HTMLDivElement>(null);
  useAgentNode(() => ({
    kind: "Tabs", element: list, state: { value: current },
    items: itemsOf(items.map((it) => ({ value: it.value, label: it.label, disabled: it.disabled }))),
    reveals: children == null ? undefined : items.map((it) => it.value),
    actions: { setValue: (v: string) => setCurrent(v, "agent"), open: (v: string) => setCurrent(v, "agent") },
  }));
  const { box, animate } = useSlidingBox(list, '[role="tab"][data-state="active"]', [current, items, size, variant]);
  return (
    <Present.Provider value>
      <RTabs.Root ref={ref} value={current} onValueChange={(v) => setCurrent(v)} className={cn("flex flex-col gap-3", className)}>
        <RTabs.List ref={list} aria-label={ariaLabel} className={cn(LIST[variant], variant === "pill" && "self-start")}>
          {/* Always rendered (hidden until measured) so its classes exist in static markup. The inline transition-duration keeps the first position from gliding in. */}
          <span
            aria-hidden="true"
            style={{ ...(!box ? { display: "none" } : variant === "pill" ? { left: box.left, top: box.top, width: box.width, height: box.height } : { left: box.left, width: box.width }), ...(animate ? null : { transitionDuration: "0s" }) }}
            className={cn("pointer-events-none absolute", INDICATOR[variant], "transition-[left,width] duration-[var(--hz-dur-3)] ease-[var(--hz-ease-out)]")}
          />
          {items.map((it) => {
            const active = it.value === current;
            return (
              <span key={it.value} role="presentation" className="inline-flex items-center">
                <RTabs.Trigger
                  value={it.value}
                  disabled={it.disabled}
                  aria-keyshortcuts={it.closable ? "Delete" : undefined}
                  /* Without panels there is nothing for aria-controls to point at (tabs used as a filter strip). */
                  {...(children == null ? { "aria-controls": undefined } : {})}
                  onKeyDown={it.closable ? (e) => { if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); onClose?.(it.value); } } : undefined}
                  className={cn(
                    "relative z-10 inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap font-medium hz-focus-ring hz-transition [&_svg]:size-3.5 [&_svg]:shrink-0",
                    DISABLED_ATTR,
                    TRIGGER[variant][size],
                    it.closable && "pr-1.5",
                    active ? "text-hz-fg" : "text-hz-fg-muted hover:text-hz-fg",
                  )}
                >
                  {it.icon}
                  {it.label}
                  {it.count != null && <Counter count={it.count} />}
                </RTabs.Trigger>
                {it.closable && (
                  /* A fixed 24px target (WCAG 2.5.8, independent of the spacing scale) around the 4-unit circle. Margins keep
                     the 4-unit footprint and the circle in place; the box reaches into the tab's right padding (1.5 units)
                     and, at the small scale, ~1px into the next tab's padding, so it stacks above the tabs. */
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    aria-label={`Close ${typeof it.label === "string" ? it.label : it.value}`}
                    onClick={() => onClose?.(it.value)}
                    className="group/close relative z-20 my-[calc(var(--spacing)*2_-_12px)] -ml-1.5 mr-[calc(var(--spacing)*5.5_-_24px)] flex size-[24px] items-center outline-none"
                  >
                    <span className="ml-0.5 grid size-4 place-items-center rounded-full text-hz-fg-subtle outline-2 outline-offset-1 outline-transparent hz-transition group-hover/close:bg-hz-hover-2 group-hover/close:text-hz-fg group-focus-visible/close:outline-hz-focus-ring">
                      <Icons.Close className="size-3" />
                    </span>
                  </button>
                )}
              </span>
            );
          })}
        </RTabs.List>
        {children}
      </RTabs.Root>
    </Present.Provider>
  );
}

/** Content for one tab. Fades in when its tab is selected. Outside `Tabs` it renders as a plain panel.
 *
 * @example
 * ```tsx
 * <>
 *   <span className="text-hz-xs text-hz-fg-subtle">Outside Tabs, a TabPanel renders a plain tabpanel region</span>
 *   <div className="mt-2 rounded-hz-card bg-hz-surface p-3 text-hz-base text-hz-fg"><TabPanel /></div>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/tab-panel.md}
 */
export function TabPanel(props: {
  value?: string; children?: ReactNode; className?: string;
  /** Keep the panel in the DOM while its tab is inactive (pass `hidden` for those) so every tab's `aria-controls` resolves. */
  forceMount?: boolean;
  hidden?: boolean;
  ref?: Ref<HTMLDivElement>;
}) {
  const demo = isDemo(props, ["forceMount", "hidden"]);
  const { value = demo ? "overview" : "", children = demo ? "Overview of the current run." : undefined, className, forceMount, hidden, ref } = props;
  const inTabs = useContext(Present);
  const cls = cn("text-hz-md text-hz-fg-muted outline-none hz-focus-ring hz-animate-fade-in rounded-hz-control", className);
  if (!inTabs) return <div ref={setRefs(ref)} role="tabpanel" className={cls}>{children}</div>;
  return <RTabs.Content ref={ref} value={value} className={cls} forceMount={forceMount ? true : undefined} hidden={hidden}>{children}</RTabs.Content>;
}
