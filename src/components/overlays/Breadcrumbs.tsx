import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { IconButton } from "../actions/IconButton";
import { DropdownMenu } from "./DropdownMenu";
import type { MenuItem } from "./Menu";
import { isDemo } from "../../lib/demo";

export interface BreadcrumbItem { label: ReactNode; href?: string; icon?: ReactNode; onClick?: () => void }
export interface BreadcrumbsProps {
  /** Default: kotlin-service › src › main › kotlin › InvoiceService.kt. */
  items?: BreadcrumbItem[];
  /** Above this many items the middle collapses into a "…" menu, keeping the first item and the last `maxItems - 2`. Default 4. */
  maxItems?: number;
  /** `sm` is the dense item text (text-hz-sm) with every crumb, the current one included, in one muted style. Default `md`. */
  size?: "sm" | "md";
  /** Specimen aid: start with the overflow menu open. */
  defaultOverflowOpen?: boolean;
  className?: string;
  ref?: Ref<HTMLElement>;
}

export const DEFAULT_ITEMS: BreadcrumbItem[] = [
  { label: "kotlin-service", icon: <Icons.Folder />, href: "#" },
  { label: "src", href: "#" },
  { label: "main", href: "#" },
  { label: "kotlin", href: "#" },
  { label: "InvoiceService.kt", icon: <Icons.FileCode /> },
];

const CRUMB = {
  md: "inline-flex h-6 max-w-48 items-center gap-1.5 rounded-hz-chip px-1.5 text-hz-base [&_svg]:size-3.5 [&_svg]:shrink-0",
  sm: "inline-flex h-6 max-w-48 items-center gap-1.5 rounded-hz-chip px-1.5 text-hz-sm [&_svg]:size-3.5 [&_svg]:shrink-0",
} as const;
const LINK_REST = "text-hz-fg-muted hz-focus-ring hz-transition hover:bg-hz-hover-2 hover:text-hz-fg";

function Crumb({ item, last, size }: { item: BreadcrumbItem; last: boolean; size: "sm" | "md" }) {
  const inner = <>{item.icon}<span className="truncate">{item.label}</span></>;
  const crumb = CRUMB[size];
  if (last) return <span aria-current="page" className={cn(crumb, size === "sm" ? "text-hz-fg-muted" : "font-medium text-hz-fg")}>{inner}</span>;
  if (item.href) return <a href={item.href} onClick={item.onClick} className={cn(crumb, LINK_REST)}>{inner}</a>;
  if (item.onClick) return <button type="button" onClick={item.onClick} className={cn(crumb, LINK_REST)}>{inner}</button>;
  return <span className={cn(crumb, "text-hz-fg-muted")}>{inner}</span>;
}

type Slot = { kind: "item"; item: BreadcrumbItem; last: boolean } | { kind: "more"; hidden: BreadcrumbItem[] };

/** The path to the current location. Long paths fold their middle into a menu.
 *
 * @example
 * ```tsx
 * <Breadcrumbs />
 * ```
 * @see {@link https://horizonui.dev/docs/components/breadcrumbs.md}
 */
export function Breadcrumbs(props: BreadcrumbsProps) {
  const demo = isDemo(props, ["maxItems", "defaultOverflowOpen"]);
  const { items = demo ? DEFAULT_ITEMS : [], maxItems = 4, size = "md", defaultOverflowOpen, className, ref } = props;
  const tail = Math.max(1, maxItems - 2);
  const slots: Slot[] = items.length > maxItems && items.length > tail + 1
    ? [
        { kind: "item", item: items[0], last: false },
        { kind: "more", hidden: items.slice(1, items.length - tail) },
        ...items.slice(items.length - tail).map((item, i, a): Slot => ({ kind: "item", item, last: i === a.length - 1 })),
      ]
    : items.map((item, i): Slot => ({ kind: "item", item, last: i === items.length - 1 }));
  return (
    <nav ref={ref} aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-0.5">
        {slots.map((slot, i) => (
          <li key={i} className="flex items-center gap-0.5">
            {i > 0 && <Icons.ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-hz-fg-subtle" />}
            {slot.kind === "item" ? <Crumb item={slot.item} last={slot.last} size={size} /> : (
              <DropdownMenu
                defaultOpen={defaultOverflowOpen}
                trigger={<IconButton size="sm" tooltip={false} icon={<Icons.MoreHorizontal />} label="More path segments" />}
                items={slot.hidden.map((h, j): MenuItem => ({
                  id: `h${j}`,
                  label: h.label,
                  icon: h.icon,
                  onSelect: () => { h.onClick?.(); if (h.href && !h.onClick) window.location.assign(h.href); },
                }))}
              />
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
