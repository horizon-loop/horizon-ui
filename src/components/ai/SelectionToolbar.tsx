import { useRef } from "react";
import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { toAriaKeyshortcuts } from "../../lib/keyshortcuts";
import { useRoving } from "../../lib/useRoving";
import * as Icons from "../../icons/index";
import { Button } from "../actions/Button";
import { Kbd } from "../foundations/Kbd";
import { isDemo } from "../../lib/demo";

export interface SelectionToolbarAction { id: string; label: string; icon?: ReactNode; shortcut?: string; ai?: boolean }

export interface SelectionToolbarProps {
  /** The selected text, shown highlighted and passed to `onAction`. */
  text?: string;
  actions?: SelectionToolbarAction[];
  /** Called with the action id (`"describe"` for the Describe edits field) and the selected text. */
  onAction?: (id: string, text: string) => void;
  /** Shows the toolbar. Default true. */
  open?: boolean;
  anchor?: "above" | "below";
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_ACTIONS: SelectionToolbarAction[] = [
  { id: "ask", label: "Ask", ai: true },
  { id: "explain", label: "Explain", ai: true },
  { id: "refactor", label: "Refactor", ai: true },
  { id: "add-to-chat", label: "Add to chat" },
  { id: "copy", label: "Copy" },
];

const MODIFIERS = new Set(["⌘", "⇧", "⌥", "⌃"]);
/** Leading modifier glyphs are keys of their own; the rest ("Tab", "D", "F2") is one key. */
function keysOf(shortcut: string): string[] {
  const chars = [...shortcut];
  let n = 0;
  while (n < chars.length - 1 && MODIFIERS.has(chars[n])) n++;
  return [...chars.slice(0, n), chars.slice(n).join("")];
}

const DESCRIBE = "describe";

/**
 * The floating actions over a text selection: a "Describe edits" prompt and ghost actions on the raised tray (AI actions carry the Sparkle),
 * one tab stop with arrow-key movement. Shown above (or below) the highlighted text.
 *
 * @example
 * ```tsx
 * <SelectionToolbar onAction={() => {}} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/selection-toolbar.md}
 */
export function SelectionToolbar(props: SelectionToolbarProps) {
  const demo = isDemo(props, ["open", "anchor"]);
  const { text = demo ? "rates.lookup(currency)" : "", actions = demo ? DEFAULT_ACTIONS : [], onAction, open = true, anchor = "above", className, ref } = props;
  const bar = useRef<HTMLDivElement>(null);
  const roving = useRoving({ ids: [DESCRIBE, ...actions.map((a) => a.id)], containerRef: bar, attr: "data-item-id", orientation: "horizontal" });
  const item = (id: string) => ({
    "data-item-id": id,
    tabIndex: roving.tabId === id ? 0 : -1,
    onFocus: () => roving.onItemFocus(id),
  });
  const toolbar = open && (
    <div ref={bar} role="toolbar" aria-label="Selection actions" aria-orientation="horizontal" onKeyDown={roving.onKeyDown} className="hz-tray hz-animate-pop-in flex h-12 max-w-full items-center gap-1.5 rounded-full pl-4 pr-1.5">
      <button
        type="button"
        {...item(DESCRIBE)}
        onClick={() => onAction?.(DESCRIBE, text)}
        className="flex h-8 shrink-0 items-center gap-2 rounded-full pr-2 text-left text-hz-sm text-hz-fg-muted hz-transition hover:text-hz-fg hz-focus-ring"
      >
        <Icons.PenLine aria-hidden="true" className="size-3.5 shrink-0 text-hz-fg-subtle" />
        <span className="whitespace-nowrap">Describe edits</span>
      </button>
      {actions.map((a) => (
        <Button
          key={a.id}
          size="sm"
          variant="ghost"
          {...item(a.id)}
          aria-keyshortcuts={a.shortcut ? toAriaKeyshortcuts(a.shortcut) : undefined}
          leading={a.ai ? <Icons.Sparkle aria-hidden="true" className="text-hz-ai-2" /> : a.icon}
          trailing={a.shortcut ? <span aria-hidden="true" className="flex"><Kbd keys={keysOf(a.shortcut)} /></span> : undefined}
          onClick={() => onAction?.(a.id, text)}
        >
          {a.label}
        </Button>
      ))}
    </div>
  );
  const sample = <span data-selection-text="" className="w-fit rounded-hz-chip bg-hz-selected px-1 font-hz-mono text-hz-base text-hz-fg">{text}</span>;
  return (
    <div ref={ref} className={cn("inline-flex max-w-full flex-col items-center gap-2", className)}>
      {anchor === "above" ? <>{toolbar}{sample}</> : <>{sample}{toolbar}</>}
    </div>
  );
}
