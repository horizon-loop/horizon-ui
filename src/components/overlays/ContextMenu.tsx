import { isValidElement } from "react";
import type { ReactNode, Ref } from "react";
import { ContextMenu as RCM } from "radix-ui";
import { Portal } from "../foundations/Portal";
import { DEFAULT_MENU_ITEMS, MenuPanel } from "./Menu";
import type { MenuItem } from "./Menu";
import { isDemo } from "../../lib/demo";

export interface ContextMenuProps {
  /** Default: file actions with a submenu, a checkbox and a danger item. */
  items?: MenuItem[];
  /** The area that opens the menu on right-click; default is a dashed "Right-click here" target. */
  children?: ReactNode;
  /** Called when the menu opens or closes. The menu has no controlled `open` (Radix provides none for context menus). */
  onOpenChange?: (open: boolean) => void;
  /** Merged onto the menu content. */
  className?: string;
  /** The menu content element (role="menu"). */
  ref?: Ref<HTMLDivElement>;
}

const TARGET = (
  <div tabIndex={0} className="hz-focus-ring flex h-24 w-72 items-center justify-center rounded-hz-card border border-dashed border-hz-line-strong text-hz-sm text-hz-fg-muted">
    Right-click here
  </div>
);

/** The same tray menu as DropdownMenu, opened at the pointer by right-click or the context-menu key. Content renders through Portal; `ref` is the content element.
 *
 * @example
 * ```tsx
 * <ContextMenu />
 * ```
 * @see {@link https://horizonui.dev/docs/components/context-menu.md}
 */
export function ContextMenu(props: ContextMenuProps) {
  const demo = isDemo(props);
  const { items = demo ? DEFAULT_MENU_ITEMS : [], children = demo ? TARGET : undefined, onOpenChange, className, ref } = props;
  return (
    <RCM.Root onOpenChange={onOpenChange}>
      <RCM.Trigger asChild>{isValidElement(children) ? children : <div>{children}</div>}</RCM.Trigger>
      <Portal>
        <MenuPanel kind="context" items={items} ref={ref} className={className} />
      </Portal>
    </RCM.Root>
  );
}
