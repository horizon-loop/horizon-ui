import { useId, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { toAriaKeyshortcuts } from "../../lib/keyshortcuts";
import { useControllable } from "../../lib/useControllable";
import { useGlide } from "../../lib/useGlide";
import { useRoving } from "../../lib/useRoving";
import * as Icons from "../../icons/index";
import { IconButton } from "../actions/IconButton";
import { Avatar } from "../data/Avatar";
import { Kbd } from "../foundations/Kbd";
import { VisuallyHidden } from "../foundations/VisuallyHidden";
import { Tooltip } from "./Tooltip";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { useAgentNode } from "../../lib/useAgentNode";
import { setRefs } from "../../lib/setRefs";

export interface SidebarItem { id: string; label: ReactNode; icon?: ReactNode; badge?: ReactNode; /** Keycap glyphs for the badge, exposed as `aria-keyshortcuts` (the badge itself is aria-hidden). */ shortcut?: string[]; children?: SidebarItem[]; /** Start with the children shown. */ defaultOpen?: boolean }
export interface SidebarSection { id: string; title?: string; items: SidebarItem[] }
export interface SidebarProps {
  /** Default: New chat and Search, then Workspace and Recents. */
  sections?: SidebarSection[];
  /** Id of the active item (controlled / uncontrolled). */
  value?: string;
  defaultValue?: string;
  /** The selected item, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onValueChange?: (id: string, details: ChangeDetails) => void;
  /** Top slot. Default: a workspace switcher. */
  header?: ReactNode;
  /** Bottom slot. Default: the signed-in user. */
  footer?: ReactNode;
  /** Icons-only rail (controlled / uncontrolled). */
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  /** Collapsed or not, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onCollapsedChange?: (collapsed: boolean, details: ChangeDetails) => void;
  className?: string;
  ref?: Ref<HTMLElement>;
}

export const DEFAULT_SECTIONS: SidebarSection[] = [
  { id: "top", items: [
    { id: "new-chat", label: "New chat", icon: <Icons.Plus /> },
    { id: "search", label: "Search", icon: <Icons.Search />, badge: <Kbd keys={["⌘", "K"]} />, shortcut: ["⌘", "K"] },
  ] },
  { id: "workspace", title: "Workspace", items: [
    { id: "agents", label: "Agents", icon: <Icons.Bot /> },
    { id: "runs", label: "Runs", icon: <Icons.Play /> },
    { id: "datasets", label: "Datasets", icon: <Icons.Database /> },
    { id: "evals", label: "Evals", icon: <Icons.Test /> },
  ] },
  { id: "recents", title: "Recents", items: [
    { id: "chat-flaky", label: "Fix flaky checkout test" },
    { id: "chat-retry", label: "Explain retry backoff" },
    { id: "chat-migration", label: "Draft schema migration plan" },
    { id: "chat-cache", label: "Review cache invalidation" },
    { id: "chat-query", label: "Profile a slow query" },
    { id: "chat-release", label: "Summarize release notes" },
  ] },
];

const ROW = "relative z-10 flex h-hz-list-row w-full select-none items-center rounded-hz-key text-hz-base outline-none hz-focus-ring hz-transition [&_svg]:size-4 [&_svg]:shrink-0";

function DefaultHeader({ collapsed }: { collapsed: boolean }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2", collapsed && "justify-center")}>
      <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-hz-chip bg-hz-ink-fill text-hz-xs font-semibold text-hz-on-ink">H</span>
      {!collapsed && (
        <>
          <span className="min-w-0 flex-1 truncate text-hz-base font-medium text-hz-fg">Horizon Loop</span>
          <Icons.ChevronsUpDown aria-hidden="true" className="size-3.5 shrink-0 text-hz-fg-subtle" />
        </>
      )}
    </div>
  );
}

function DefaultFooter({ collapsed }: { collapsed: boolean }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2", collapsed && "justify-center")}>
      <Avatar name="Ada Lovelace" size={24} status="online" />
      {!collapsed && (
        <span className="min-w-0 flex-1">
          <span className="block truncate text-hz-base text-hz-fg">Ada Lovelace</span>
          <span className="block truncate text-hz-xs text-hz-fg-subtle">ada@example.com</span>
        </span>
      )}
    </div>
  );
}

/** App navigation: a workspace header, grouped rows with one gliding hover highlight, and a user footer. Collapses to an icons-only rail with tooltips.
 *
 * @example
 * ```tsx
 * <Sidebar />
 * ```
 * @see {@link https://horizonui.dev/docs/components/sidebar.md}
 */
export function Sidebar(props: SidebarProps) {
  const demo = isDemo(props, ["collapsed", "defaultCollapsed"]);
  const {
    sections = demo ? DEFAULT_SECTIONS : [], value, defaultValue = demo ? "agents" : undefined, onValueChange, header, footer,
    collapsed: collapsedProp, defaultCollapsed = false, onCollapsedChange, className, ref,
  } = props;
  const [current, setCurrent] = useControllable<string | undefined>({ value, defaultValue, onChange: (v, d) => v !== undefined && onValueChange?.(v, d) });
  const [collapsed, setCollapsed] = useControllable<boolean>({ value: collapsedProp, defaultValue: defaultCollapsed, onChange: onCollapsedChange });
  const self = useRef<HTMLElement>(null);
  useAgentNode(() => ({
    kind: "Sidebar", element: self, label: "Sidebar", state: { value: current, collapsed }, set: setCurrent, extra: { setCollapsed },
    items: sections.flatMap((s) => s.items.flatMap((i) => [i, ...(i.children ?? [])])).map((i) => ({ value: i.id, label: i.label })),
  }));
  const [openIds, setOpenIds] = useState<string[]>(() => sections.flatMap((s) => s.items.filter((i) => i.defaultOpen).map((i) => i.id)));
  const uid = useId();
  const nav = useRef<HTMLElement>(null);
  const glide = useGlide(nav, { selector: "[data-glide-row]" });

  // The rail shows icons only: rows without an icon (chat titles) and nested rows are left out of it.
  const visible = (items: SidebarItem[]) => (collapsed ? items.filter((i) => i.icon != null) : items);
  const flat: string[] = [];
  const walk = (items: SidebarItem[]) => {
    for (const it of visible(items)) {
      flat.push(it.id);
      if (!collapsed && it.children && openIds.includes(it.id)) walk(it.children);
    }
  };
  sections.forEach((s) => walk(s.items));
  const roving = useRoving({ ids: flat, containerRef: nav, attr: "data-item-id", selectedId: current });

  const row = (it: SidebarItem, depth: number): ReactNode => {
    const hasKids = !!it.children?.length;
    const open = hasKids && openIds.includes(it.id);
    const active = current === it.id;
    const button = (
      <button
        type="button"
        data-item-id={it.id}
        data-glide-row=""
        aria-current={active ? "page" : undefined}
        aria-keyshortcuts={it.shortcut ? toAriaKeyshortcuts(it.shortcut) : undefined}
        aria-expanded={hasKids && !collapsed ? open : undefined}
        tabIndex={it.id === roving.tabId ? 0 : -1}
        onFocus={() => roving.onItemFocus(it.id)}
        onClick={() => {
          roving.onItemFocus(it.id);
          if (hasKids && !collapsed) setOpenIds((ids) => (ids.includes(it.id) ? ids.filter((x) => x !== it.id) : [...ids, it.id]));
          else setCurrent(it.id);
        }}
        className={cn(
          ROW,
          collapsed ? "justify-center px-0" : "gap-2.5 px-2.5 text-left",
          depth > 0 && "pl-8",
          active ? "bg-hz-selected font-medium text-hz-fg" : "text-hz-fg-muted hover:text-hz-fg",
        )}
      >
        {it.icon}
        {collapsed ? <VisuallyHidden>{it.label}</VisuallyHidden> : <span className="min-w-0 flex-1 truncate">{it.label}</span>}
        {!collapsed && it.badge != null && <span aria-hidden={it.shortcut ? "true" : undefined} className="shrink-0 text-hz-xs text-hz-fg-subtle">{it.badge}</span>}
        {!collapsed && hasKids && <Icons.ChevronRight aria-hidden="true" className={cn("!size-3.5 text-hz-fg-subtle hz-transition", open && "rotate-90")} />}
      </button>
    );
    return (
      <li key={it.id}>
        {collapsed ? <Tooltip content={it.label} shortcut={[]} side="right">{button}</Tooltip> : button}
        {open && <ul className="flex flex-col gap-0.5">{it.children!.map((c) => row(c, depth + 1))}</ul>}
      </li>
    );
  };

  return (
    <aside
      ref={setRefs(self, ref)}
      className={cn(
        "flex h-full shrink-0 flex-col overflow-hidden bg-hz-panel hz-hairline-r transition-[width] duration-[var(--hz-dur-3)] ease-[var(--hz-ease-out)]",
        collapsed ? "w-12" : "w-60",
        className,
      )}
    >
      <div className={cn("flex h-12 shrink-0 items-center gap-1 px-2", collapsed && "flex-col-reverse justify-center")}>
        <div className="min-w-0 flex-1">{header ?? (demo ? <DefaultHeader collapsed={collapsed} /> : null)}</div>
        <IconButton
          size="sm"
          label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          icon={<Icons.PanelLeft />}
          onClick={() => setCollapsed(!collapsed)}
        />
      </div>
      <nav
        ref={nav}
        aria-label="Sidebar"
        className="relative flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2 pb-2"
        onKeyDown={(e) => { roving.onKeyDown(e); }}
        {...glide.handlers}
      >
        <div aria-hidden="true" data-glide-highlight="" style={glide.style} className="z-0 rounded-hz-key bg-hz-key shadow-hz-key" />
        {sections.map((s) => {
          const items = visible(s.items);
          if (!items.length) return null;
          return (
            <div key={s.id} role={s.title && !collapsed ? "group" : undefined} aria-labelledby={s.title && !collapsed ? `${uid}-${s.id}` : undefined} className="flex flex-col gap-0.5">
              {s.title && (collapsed
                ? <div aria-hidden="true" className="mx-2 my-[8.5px] h-px bg-hz-groove" />
                : <h3 id={`${uid}-${s.id}`} className="hz-caps px-2.5 pb-1 pt-3 text-hz-xs text-hz-fg-subtle">{s.title}</h3>)}
              <ul className="flex flex-col gap-0.5">{items.map((it) => row(it, 0))}</ul>
            </div>
          );
        })}
      </nav>
      <div className="shrink-0 px-2 py-2 hz-hairline-t">{footer ?? (demo ? <DefaultFooter collapsed={collapsed} /> : null)}</div>
    </aside>
  );
}
