import { useEffect, useRef, useState } from "react";
import type { ReactElement, Ref } from "react";
import { DropdownMenu as RDM } from "radix-ui";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { IconButton } from "../actions/IconButton";
import { Portal } from "../foundations/Portal";
import { Tooltip } from "./Tooltip";
import { DEFAULT_MENU_ITEMS, MenuPanel } from "./Menu";
import type { MenuItem } from "./Menu";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { AgentPart, useAgentNode } from "../../lib/useAgentNode";

export interface DropdownMenuProps {
  /** Default: file actions with a submenu, a checkbox and a danger item. */
  items?: MenuItem[];
  /** Element that opens the menu; default is a "More actions" icon button with a tooltip (needs HorizonProvider). A custom trigger gets no tooltip. */
  trigger?: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  /** Open or closed, with who did it (`details.source`); `details.cancel()` keeps it as it is. */
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  align?: "start" | "center" | "end";
  side?: "top" | "right" | "bottom" | "left";
  /** Default true. Pass false to keep the rest of the page interactive while open. */
  modal?: boolean;
  /** Runs when the menu closes and focus returns to the trigger; call `preventDefault()` to move focus elsewhere. */
  onCloseAutoFocus?: (e: Event) => void;
  /** Merged onto the menu content. */
  className?: string;
  /** The menu content element (role="menu"). */
  ref?: Ref<HTMLDivElement>;
}

/** Tactile tray menu opened from a trigger: items, checkboxes, radio groups, submenus, separators and labels. Content renders through Portal; `ref` is the content element.
 *
 * @example
 * ```tsx
 * <DropdownMenu defaultOpen modal={false} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/dropdown-menu.md}
 */
export function DropdownMenu(props: DropdownMenuProps) {
  const demo = isDemo(props, ["modal"]);
  const {
    items = demo ? DEFAULT_MENU_ITEMS : [],
    trigger,
    open, defaultOpen, onOpenChange, align = "start", side = "bottom", modal, onCloseAutoFocus, className, ref,
  } = props;
  const [isOpen, setOpen] = useControllable<boolean>({ value: open, defaultValue: defaultOpen ?? false, onChange: onOpenChange });
  const triggerEl = useRef<HTMLButtonElement>(null);
  useAgentNode(() => ({ kind: "DropdownMenu", element: triggerEl, state: { open: isOpen }, items, set: setOpen }));
  const [tipOpen, setTipOpen] = useState(false);
  // Closing the menu returns focus to the trigger, which would pop the tooltip up with the pointer elsewhere.
  const returning = useRef(false);
  const returnTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const closeAutoFocus = (e: Event) => {
    returning.current = true;
    clearTimeout(returnTimer.current);
    returnTimer.current = setTimeout(() => { returning.current = false; }, 100);
    onCloseAutoFocus?.(e);
  };
  // Opening the menu only masks the tooltip through its `open` prop, so Radix never reports it closed; drop the stale
  // state here or the tooltip pops back the moment the menu closes.
  useEffect(() => { if (isOpen) setTipOpen(false); }, [isOpen]);
  useEffect(() => () => clearTimeout(returnTimer.current), []);
  const custom = trigger !== undefined;
  const menuTrigger = <RDM.Trigger asChild ref={triggerEl}>{trigger ?? <IconButton variant="ghost" icon={<Icons.MoreVertical />} label="More actions" tooltip={false} />}</RDM.Trigger>;
  return (
    <RDM.Root open={isOpen} onOpenChange={(o) => setOpen(o)} modal={modal}>
      {/* The trigger is the menu's part: the menu registers with an agent bridge, not its button. */}
      <AgentPart.Provider value>
        {custom ? menuTrigger : (
          // The tooltip never shows while the menu is open (it would draw under the menu).
          <Tooltip content="More actions" side="top" open={tipOpen && !isOpen} onOpenChange={(o) => setTipOpen(o && !returning.current)}>{menuTrigger}</Tooltip>
        )}
      </AgentPart.Provider>
      <Portal>
        <MenuPanel kind="dropdown" items={items} ref={ref} className={className} side={side} align={align} onCloseAutoFocus={closeAutoFocus} />
      </Portal>
    </RDM.Root>
  );
}

