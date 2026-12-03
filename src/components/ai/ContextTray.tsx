import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { FileIcon, fileKindFromName } from "../../icons/fileTypes";
import type { FileKind } from "../../icons/fileTypes";
import { DEMO_CONTEXT } from "./fixtures";
import { formatTokens } from "./format";
import { isDemo } from "../../lib/demo";

export interface ContextItem {
  id: string;
  kind: "file" | "selection" | "symbol" | "url" | "doc" | "terminal" | "image";
  label: string;
  detail?: string;
  tokens?: number;
  fileKind?: FileKind;
  pinned?: boolean;
}

export interface ContextTrayProps {
  /** The items in view. The host owns the list: removing and pinning are callbacks. */
  items?: ContextItem[];
  onRemove?: (id: string) => void;
  onPinChange?: (id: string, pinned: boolean) => void;
  layout?: "row" | "grid";
  className?: string;
  ref?: Ref<HTMLUListElement>;
}

/* Literal maps only: Tailwind must see every class spelled out. */
const KIND_ICON: Record<Exclude<ContextItem["kind"], "file">, ReactNode> = {
  selection: <Icons.TextCursor />, symbol: <Icons.Hash />, url: <Icons.Globe />, doc: <Icons.FileText />, terminal: <Icons.Terminal />, image: <Icons.Image />,
};
const LAYOUT = { row: "flex gap-2 overflow-x-auto p-1 hz-scrollbar", grid: "grid grid-cols-[repeat(auto-fill,200px)] gap-2 p-1" } as const;
const REVEAL = "opacity-0 group-hover/ctx:opacity-100 group-focus-within/ctx:opacity-100";
const ACTION = "grid size-5 place-items-center rounded-hz-chip text-hz-fg-muted hz-transition hover:bg-hz-hover hover:text-hz-fg hz-focus-ring [&_svg]:size-3.5";

function KindIcon({ item }: { item: ContextItem }) {
  if (item.kind === "file") return <FileIcon kind={item.fileKind ?? fileKindFromName(item.label)} />;
  return <span aria-hidden="true" className="flex text-hz-fg-muted [&_svg]:size-4">{KIND_ICON[item.kind]}</span>;
}

/** The things an agent can see, as cards: kind icon, label, detail and token count. Pin and Remove show on hover and whenever focus is inside.
 *
 * @example
 * ```tsx
 * const noop = () => {};
 *
 * <ContextTray onRemove={noop} onPinChange={noop} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/context-tray.md}
 */
export function ContextTray(props: ContextTrayProps) {
  const demo = isDemo(props, ["layout"]);
  const { items = demo ? DEMO_CONTEXT : [], onRemove, onPinChange, layout = "row", className, ref } = props;
  return (
    <ul ref={ref} aria-label="Context" className={cn("m-0 list-none", LAYOUT[layout], className)}>
      {items.map((item, i) => (
        <li key={item.id} style={{ animationDelay: `${i * 40}ms` }} className="hz-animate-pop-in shrink-0">
          <div className="group/ctx relative flex w-[200px] flex-col gap-1 rounded-hz-card bg-hz-surface p-2.5 shadow-hz-1 hz-transition hover:-translate-y-px hover:shadow-hz-2">
            <div className={cn("flex min-w-0 items-center gap-2 group-hover/ctx:pr-11 group-focus-within/ctx:pr-11", item.pinned && "pr-11")}>
              <KindIcon item={item} />
              <span className="min-w-0 flex-1 truncate text-hz-base font-medium text-hz-fg">{item.label}</span>
            </div>
            <div className="absolute right-2 top-2.5 flex gap-0.5">
              <button
                type="button"
                aria-label={`Pin ${item.label}`}
                aria-pressed={!!item.pinned}
                onClick={() => onPinChange?.(item.id, !item.pinned)}
                className={cn(ACTION, item.pinned ? "bg-hz-inset text-hz-fg opacity-100" : REVEAL)}
              >
                <Icons.Pin aria-hidden="true" className={item.pinned ? "fill-current" : undefined} />
              </button>
              <button type="button" aria-label={`Remove ${item.label}`} onClick={() => onRemove?.(item.id)} className={cn(ACTION, REVEAL)}>
                <Icons.Close aria-hidden="true" />
              </button>
            </div>
            <div className="flex min-w-0 items-baseline gap-2 text-hz-sm">
              <span className="min-w-0 flex-1 truncate text-hz-fg-muted">{item.detail}</span>
              {item.tokens !== undefined && (
                <span className="shrink-0 font-hz-mono text-hz-xs text-hz-fg-subtle hz-tabular"><span>{formatTokens(item.tokens)}</span><span className="sr-only"> tokens</span></span>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
