import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { Key } from "../actions/Key";
import { isDemo } from "../../lib/demo";

export interface ActionBarAction { id: string; label: string; icon: ReactNode; confirm?: boolean; onSelect?: () => void }
export interface ActionBarProps {
  /** Default "InvoiceService.kt". */
  title?: ReactNode;
  /** Muted mono caps after the title. Default "3 hunks". */
  count?: ReactNode;
  onClose?: () => void;
  /** Default: More, Share, Accept (the confirming key sits pressed). */
  actions?: ActionBarAction[];
  /** Extra content between the count and the actions. */
  children?: ReactNode;
  /** Fixed at the bottom centre of the viewport, sliding up on entry. */
  floating?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

export const DEFAULT_ACTIONS: ActionBarAction[] = [
  { id: "more", label: "More", icon: <Icons.MoreHorizontal /> },
  { id: "share", label: "Share", icon: <Icons.Share /> },
  { id: "accept", label: "Accept", icon: <Icons.Check />, confirm: true },
];

/** A tray pill of keys for acting on a selection: close, a title and count, then the actions.
 *
 * @example
 * ```tsx
 * <ActionBar />
 * ```
 * @see {@link https://horizonui.dev/docs/components/action-bar.md}
 */
export function ActionBar(props: ActionBarProps) {
  const demo = isDemo(props);
  const { title = demo ? "InvoiceService.kt" : undefined, count = demo ? "3 hunks" : undefined, onClose, actions = demo ? DEFAULT_ACTIONS : [], children, floating, className, ref } = props;
  return (
    <div
      ref={ref}
      role="group"
      aria-label={typeof title === "string" ? title : "Actions"}
      className={cn(
        "hz-tray flex items-center gap-2 rounded-hz-tray p-hz-tray-pad text-hz-fg",
        floating && "fixed bottom-6 left-1/2 z-50 -translate-x-1/2 hz-animate-slide-up",
        className,
      )}
    >
      {/* 1.1 depth budget: the tray is the raised thing, its keys are ghosts (square: 8 = tray 16 − padding 8). */}
      <Key size="sm" shape="round" look="ghost" icon={<Icons.Close />} label="Close" onClick={onClose} />
      <span className="min-w-0 truncate text-[15px] font-semibold">{title}</span>
      {count != null && <span className="hz-caps shrink-0 text-hz-sm text-hz-fg-subtle"><span aria-hidden="true">· </span>{count}</span>}
      <span className="flex-1" />
      {children}
      {actions.map((a) => (
        <Key key={a.id} look="ghost" icon={a.icon} label={a.label} state={a.confirm ? "pressed" : undefined} className="h-[42px] w-[42px]" onClick={a.onSelect} />
      ))}
    </div>
  );
}
