import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import { ContextMenu as RCM, DropdownMenu as RDM } from "radix-ui";
import { cn } from "../../lib/cn";
import { LAYER, ignoreToaster } from "../../lib/layers";
import { toAriaKeyshortcuts } from "../../lib/keyshortcuts";
import { setRefs } from "../../lib/setRefs";
import { useGlide } from "../../lib/useGlide";
import * as Icons from "../../icons/index";
import { GROUP_LABEL, MENU_ROW, MENU_ROW_DANGER, TRAY } from "../inputs/list";
import { Portal } from "../foundations/Portal";

export type MenuItem =
  | { type?: "item"; id: string; label: ReactNode; icon?: ReactNode; shortcut?: string; disabled?: boolean; danger?: boolean; onSelect?: () => void }
  | { type: "checkbox"; id: string; label: ReactNode; checked: boolean; onCheckedChange?: (v: boolean) => void; shortcut?: string }
  | { type: "radio"; id: string; value: string; options: { value: string; label: ReactNode }[]; onValueChange?: (v: string) => void }
  | { type: "submenu"; id: string; label: ReactNode; icon?: ReactNode; items: MenuItem[];
      /** Specimen aid, applied per mount: the submenu opens shortly after its parent menu opens, every time the parent opens. */
      defaultOpen?: boolean }
  | { type: "separator"; id: string }
  | { type: "label"; id: string; label: ReactNode };

export type MenuKind = "dropdown" | "context";

/* DropdownMenu and ContextMenu expose the same parts; one renderer drives both. */
const PRIMS = { dropdown: RDM, context: RCM as unknown as typeof RDM };

const SLOT = "flex size-4 shrink-0 items-center justify-center";
const SHORTCUT = "ml-auto pl-6 font-hz-mono text-hz-sm text-hz-fg-subtle";
/* One groove line centred in an 18px block. */
const SEPARATOR = "h-px bg-hz-groove mx-2.5 my-[8.5px]";
const SELECTOR = "[data-glide-row]";

interface PanelCtx { reportSub: (el: HTMLElement | null, open: boolean) => void }
const PanelContext = createContext<PanelCtx>({ reportSub: () => {} });

interface PanelProps {
  kind: MenuKind;
  items: MenuItem[];
  /** Renders the content of a submenu instead of a root menu. */
  sub?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  onCloseAutoFocus?: (e: Event) => void;
}

/** The tray: root or sub content with one sunken highlight that glides between rows. `ref` is the content element. */
export function MenuPanel({ kind, items, sub, className, ref, side, align, onCloseAutoFocus }: PanelProps) {
  const P = PRIMS[kind];
  const rootRef = useRef<HTMLDivElement>(null);
  const glide = useGlide(rootRef, { selector: SELECTOR });
  const { moveTo, hide, handlers } = glide;
  const openTrigger = useRef<HTMLElement | null>(null);

  const rest = useCallback(() => {
    if (openTrigger.current) moveTo(openTrigger.current);
    else hide();
  }, [moveTo, hide]);

  const reportSub = useCallback((el: HTMLElement | null, open: boolean) => {
    if (open) {
      openTrigger.current = el;
      if (el) moveTo(el);
    } else if (openTrigger.current === el) {
      openTrigger.current = null;
      // A closed submenu leaves the highlight on whichever row holds focus, if any.
      const a = document.activeElement;
      const row = a instanceof Element && rootRef.current?.contains(a) ? a.closest(SELECTOR) : null;
      if (row) moveTo(row);
      else hide();
    }
  }, [moveTo, hide]);

  // Submenus are portalled, but React events still bubble through them: only react to rows inside this panel.
  const inside = (e: { currentTarget: Element; target: EventTarget }) => e.target instanceof Node && e.currentTarget.contains(e.target);
  const lead = items.some((i) => i.type === "checkbox" || i.type === "radio" || ((i.type === undefined || i.type === "item" || i.type === "submenu") && i.icon));

  const Content = (sub ? P.SubContent : P.Content) as typeof P.Content;
  const placement = sub ? { sideOffset: 4, alignOffset: -8 } : { sideOffset: 6, collisionPadding: 8, side, align, onCloseAutoFocus };
  return (
    <Content
      ref={setRefs<HTMLDivElement>(rootRef, ref)}
      {...placement}
      onPointerDownOutside={ignoreToaster}
      onInteractOutside={ignoreToaster}
      className={cn("relative", LAYER.overlay, "min-w-[240px] text-hz-fg outline-none hz-overlay-motion", TRAY, className)}
      onPointerMove={(e) => {
        if (!inside(e)) return;
        // While a submenu is open the highlight stays on its trigger, whatever the pointer crosses on the way in (sibling rows,
        // padding, separators): React fires no leave event into a portalled child. If Radix closes the submenu it focuses
        // the hovered row, and onFocus plus the close report move the highlight there.
        if (openTrigger.current) return rest();
        handlers.onPointerMove(e);
      }}
      onPointerLeave={rest}
      onFocus={(e) => inside(e) && handlers.onFocus(e)}
      onBlur={(e) => { if (inside(e) && !openTrigger.current) handlers.onBlur(e); }}
    >
      <div aria-hidden="true" data-glide-highlight="" style={glide.style} className="z-0 rounded-hz-key bg-hz-key-down shadow-hz-key-down" />
      <PanelContext.Provider value={{ reportSub }}>
        {items.map((item) => <MenuNode key={item.id} kind={kind} item={item} lead={lead} />)}
      </PanelContext.Provider>
    </Content>
  );
}

function Lead({ icon, lead, danger }: { icon?: ReactNode; lead: boolean; danger?: boolean }) {
  if (icon) return <span aria-hidden="true" className={cn(SLOT, !danger && "text-hz-fg-muted")}>{icon}</span>;
  return lead ? <span aria-hidden="true" className={SLOT} /> : null;
}

function SubMenu({ kind, item, lead }: { kind: MenuKind; item: Extract<MenuItem, { type: "submenu" }>; lead: boolean }) {
  const P = PRIMS[kind];
  const { reportSub } = useContext(PanelContext);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLDivElement>(null);
  const report = useRef(reportSub);
  report.current = reportSub;
  // Radix closes a submenu that opens before the parent menu has taken focus, so `defaultOpen` waits a moment after mount.
  useEffect(() => {
    if (!item.defaultOpen) return;
    const t = setTimeout(() => setOpen(true), 80);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Keep the sunken highlight on the sub-trigger while its portalled submenu is open.
  useEffect(() => { report.current(trigger.current, open); }, [open]);
  return (
    <P.Sub open={open} onOpenChange={setOpen}>
      <P.SubTrigger ref={trigger} data-glide-row="" className={MENU_ROW}>
        <Lead icon={item.icon} lead={lead} />
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        <Icons.ChevronRight aria-hidden="true" className="size-4 shrink-0 text-hz-fg-subtle" />
      </P.SubTrigger>
      <Portal>
        <MenuPanel kind={kind} items={item.items} sub />
      </Portal>
    </P.Sub>
  );
}

function MenuNode({ kind, item, lead }: { kind: MenuKind; item: MenuItem; lead: boolean }) {
  const P = PRIMS[kind];
  switch (item.type) {
    case "separator":
      return <P.Separator className={SEPARATOR} />;
    case "label":
      return <P.Label className={GROUP_LABEL}>{item.label}</P.Label>;
    case "submenu":
      return <SubMenu kind={kind} item={item} lead={lead} />;
    case "checkbox":
      return (
        <P.CheckboxItem aria-keyshortcuts={item.shortcut ? toAriaKeyshortcuts(item.shortcut) : undefined} checked={item.checked} onCheckedChange={(v) => item.onCheckedChange?.(v === true)} data-glide-row="" className={MENU_ROW}>
          <span aria-hidden="true" className={cn(SLOT, "text-hz-fg")}>
            <P.ItemIndicator><Icons.Check className="size-4" /></P.ItemIndicator>
          </span>
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
          {item.shortcut && <span aria-hidden="true" className={SHORTCUT}>{item.shortcut}</span>}
        </P.CheckboxItem>
      );
    case "radio":
      return (
        <P.RadioGroup value={item.value} onValueChange={item.onValueChange}>
          {item.options.map((o) => (
            <P.RadioItem key={o.value} value={o.value} data-glide-row="" className={MENU_ROW}>
              <span aria-hidden="true" className={SLOT}>
                <P.ItemIndicator><span className="block size-1.5 rounded-full bg-current" /></P.ItemIndicator>
              </span>
              <span className="min-w-0 flex-1 truncate">{o.label}</span>
            </P.RadioItem>
          ))}
        </P.RadioGroup>
      );
    default:
      return (
        <P.Item aria-keyshortcuts={item.shortcut ? toAriaKeyshortcuts(item.shortcut) : undefined} disabled={item.disabled} onSelect={() => item.onSelect?.()} data-glide-row="" className={item.danger ? MENU_ROW_DANGER : MENU_ROW}>
          <Lead icon={item.icon} lead={lead} danger={item.danger} />
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
          {item.shortcut && <span aria-hidden="true" className={SHORTCUT}>{item.shortcut}</span>}
        </P.Item>
      );
  }
}

/** Default menu for both kinds: neutral file actions with a submenu, a checkbox and a danger item. */
export const DEFAULT_MENU_ITEMS: MenuItem[] = [
  { id: "copy-path", label: "Copy path", icon: <Icons.Copy />, shortcut: "⌘⇧C" },
  { id: "copy-link", label: "Copy link", icon: <Icons.Link /> },
  { id: "open-window", label: "Open in new window", icon: <Icons.ExternalLink /> },
  {
    type: "submenu", id: "edit", label: "Edit", icon: <Icons.Edit />,
    items: [
      { id: "rename", label: "Rename", shortcut: "F2" },
      { id: "duplicate", label: "Duplicate", shortcut: "⌘D" },
      { id: "move", label: "Move to…" },
    ],
  },
  { type: "separator", id: "sep-1" },
  { type: "checkbox", id: "wrap", label: "Wrap lines", checked: true },
  { type: "separator", id: "sep-2" },
  { id: "delete", label: "Delete", icon: <Icons.Trash />, danger: true },
];
