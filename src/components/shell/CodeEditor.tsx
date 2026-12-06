import { useRef, useState } from "react";
import type { CSSProperties, MouseEvent, ReactElement, ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { highlight, SYNTAX_CLASS } from "../../lib/highlight";
import type { CodeLine, CodeToken, Language } from "../../lib/highlight";
import { useControllable } from "../../lib/useControllable";
import { useMotionReduced } from "../../lib/useMotionReduced";
import { useRoving } from "../../lib/useRoving";
import { DEMO_CODE_LINES, DEMO_EDITOR_STATE } from "./fixtures";
import { Minimap } from "./Minimap";
import { ContextMenu } from "../overlays/ContextMenu";
import type { MenuItem } from "../overlays/Menu";
import * as Icons from "../../icons/index";
import { isDemo } from "../../lib/demo";

export interface CodeEditorProps {
  /** Pre-tokenized lines. Wins over `code`. */
  lines?: CodeLine[];
  /** Source text, tokenized with `language`. With neither `lines` nor `code` the demo file is shown. */
  code?: string;
  language?: Language;
  /** Number of the first line. Default 1. `caretLine`, `selection`, `breakpoints` and `inlineHints` use displayed line numbers. */
  firstLine?: number;
  caretLine?: number;
  /** Whole lines highlighted as selected. */
  selection?: { from: number; to: number };
  showGutter?: boolean;
  showMinimap?: boolean;
  wrap?: boolean;
  fontSize?: 12 | 13 | 14;
  /** Controlled breakpoint lines; leave undefined to let the gutter manage them. */
  breakpoints?: number[];
  onToggleBreakpoint?: (line: number) => void;
  /**
   * Extra items for the line context menu, appended after a separator. With the gutter shown, right-clicking a line
   * or its gutter button opens a menu: Toggle breakpoint (a full-size equivalent of the small gutter target), then
   * Copy (the selection in the editor), Copy line N, Go to definition when `onGoToDefinition` is set, then these.
   */
  lineMenuItems?: (line: number) => MenuItem[];
  /** Adds Go to definition to the line context menu, called with the identifier under the pointer. The editor has no
   * symbol index, so without this the item is not shown. */
  onGoToDefinition?: (target: { line: number; word: string }) => void;
  /** Right-side inline content per line (an AI suggestion chip, an error lens). */
  inlineHints?: Record<number, ReactNode>;
  "aria-label"?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const SIZE = {
  12: "text-hz-sm leading-5",
  13: "text-hz-base leading-[21px]",
  14: "text-hz-md leading-[22px]",
} as const;
/** Gutter cells repeat the row's line height (their own font size would otherwise reset it). */
const LEAD = { 12: "leading-5", 13: "leading-[21px]", 14: "leading-[22px]" } as const;
const MARKER = { added: "bg-hz-vcs-added", modified: "bg-hz-vcs-modified", deleted: "bg-hz-vcs-deleted" } as const;
const INDENT = 4;
/** Tab width in cells; must match the `[tab-size:4]` on code rows (TAB_CLASS) so decoration offsets line up. */
const TAB = 4;
const TAB_CLASS = "[tab-size:4]";

/** Width of text in character cells, with tabs expanded to the next multiple of the (default) tab size. */
function visualWidth(text: string): number {
  let col = 0;
  for (const ch of text) col += ch === "\t" ? TAB - (col % TAB) : 1;
  return col;
}

/** The identifier at a viewport point when it falls in code text (not the gutter), or "". */
function wordAt(x: number, y: number): string {
  const doc = document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null };
  const pos = doc.caretPositionFromPoint?.(x, y);
  const range = pos ? null : doc.caretRangeFromPoint?.(x, y);
  const node = pos?.offsetNode ?? range?.startContainer;
  const offset = pos?.offset ?? range?.startOffset ?? 0;
  if (node?.nodeType !== Node.TEXT_NODE || !node.parentElement?.closest("[data-line]")) return "";
  const text = node.textContent ?? "";
  let a = offset;
  let b = offset;
  while (a > 0 && /[\w$]/.test(text[a - 1])) a--;
  while (b < text.length && /[\w$]/.test(text[b])) b++;
  return text.slice(a, b);
}

function Tokens({ tokens }: { tokens: CodeToken[] }) {
  const first = tokens[0];
  const lead = first && first.kind === undefined ? /^ +/.exec(first.text)?.[0].length ?? 0 : 0;
  const guides = Math.floor(lead / INDENT);
  const rest = tokens.map((t, i) => (i === 0 && guides > 0 ? { ...t, text: t.text.slice(guides * INDENT) } : t));
  return (
    <>
      {Array.from({ length: guides }, (_, i) => <span key={`g${i}`} className="hz-hairline-l">{" ".repeat(INDENT)}</span>)}
      {rest.map((t, i) => (t.text ? <span key={i} className={cn(SYNTAX_CLASS[t.kind ?? "plain"], t.kind === "comment" && "italic")}>{t.text}</span> : null))}
    </>
  );
}

/** Height of the gutter's breakpoint button: one text line, so wrapped rows keep the dot beside the first line. */
const BP_H = { 12: "h-5", 13: "h-[21px]", 14: "h-[22px]" } as const;

/**
 * A read-only code surface: gutter with breakpoints, line numbers and VCS markers, a caret row, diff lines, ghost
 * suggestions, indent guides and an optional minimap.
 *
 * Structure: one scroller grid with a row track per line. Row backgrounds are decorative full-width cells. The gutter
 * (a "Breakpoints" group with one tab stop and Up/Down/Home/End) and the code (the textbox) are subgrids over the same
 * rows, so wrapped lines stay aligned. The textbox holds only code text: line numbers, markers, diff signs, the ghost
 * chip and inline hints are siblings outside it.
 * With the gutter shown, right-clicking a line or its gutter button opens a context menu: Toggle breakpoint, Copy, Copy
 * line N, Go to definition (with `onGoToDefinition`), then `lineMenuItems`.
 *
 * @example
 * ```tsx
 * <CodeEditor className="flex-1" showMinimap />
 * ```
 * @see {@link https://horizonui.dev/docs/components/code-editor.md}
 */
export function CodeEditor(props: CodeEditorProps) {
  const demo = isDemo(props, ["language", "firstLine", "showGutter", "showMinimap", "wrap", "fontSize"]);
  const {
    lines, code, language = "plain", firstLine = 1, caretLine, selection, showGutter = true, showMinimap = false, wrap = false, fontSize = 13,
    breakpoints, onToggleBreakpoint, lineMenuItems, onGoToDefinition, inlineHints, "aria-label": ariaLabel = "Code editor", className, ref,
  } = props;
  const resolved = lines ?? (code !== undefined ? highlight(code, language) : demo ? DEMO_CODE_LINES : []);
  const caret = caretLine ?? (demo ? DEMO_EDITOR_STATE.caretLine : undefined);
  const [bps, setBps] = useControllable<number[]>({ value: breakpoints, defaultValue: demo ? [...DEMO_EDITOR_STATE.breakpoints] : [] });
  const reduced = useMotionReduced();
  const gutter = useRef<HTMLDivElement>(null);
  const toggle = (n: number) => {
    setBps(bps.includes(n) ? bps.filter((b) => b !== n) : [...bps, n]);
    onToggleBreakpoint?.(n);
  };
  const numbers = resolved.map((_, i) => firstLine + i);
  const stop = caret !== undefined && numbers.includes(caret) ? caret : firstLine;
  const roving = useRoving({ ids: numbers.map(String), containerRef: gutter, attr: "data-item-id", selectedId: String(stop) });

  // What the context menu acts on, captured by the right-click (or touch press) that opens it: the line, the editor's
  // selected text and the identifier under the pointer.
  const [menu, setMenu] = useState({ line: stop, selection: "", word: "" });
  const pickLine = (e: MouseEvent<HTMLDivElement>) => {
    const grid = e.currentTarget;
    const sel = window.getSelection();
    const selection = sel && !sel.isCollapsed && grid.contains(sel.anchorNode) ? sel.toString() : "";
    const word = wordAt(e.clientX, e.clientY);
    const hit = (e.target as Element).closest<HTMLElement>("[data-line],[data-item-id]");
    // Line numbers, markers and decorations: the row under the pointer. The menu key on the textbox: the caret line.
    const row = hit ?? [...grid.querySelectorAll<HTMLElement>("[data-line]")].find((el) => {
      const r = el.getBoundingClientRect();
      return e.clientY >= r.top && e.clientY < r.bottom;
    });
    setMenu({ line: row ? Number(row.dataset.line ?? row.dataset.itemId) : stop, selection, word });
  };
  const menuItems: MenuItem[] = [
    { id: "toggle-breakpoint", label: "Toggle breakpoint", icon: <Icons.Breakpoint />, onSelect: () => toggle(menu.line) },
    { type: "separator", id: "copy-separator" },
    { id: "copy", label: "Copy", icon: <Icons.Copy />, shortcut: "⌘C", disabled: !menu.selection, onSelect: () => void navigator.clipboard?.writeText(menu.selection) },
    { id: "copy-line", label: `Copy line ${menu.line}`, onSelect: () => void navigator.clipboard?.writeText(resolved[menu.line - firstLine]?.tokens.map((t) => t.text).join("") ?? "") },
  ];
  if (onGoToDefinition) {
    menuItems.push({ id: "go-to-definition", label: "Go to definition", disabled: !menu.word, onSelect: () => onGoToDefinition({ line: menu.line, word: menu.word }) });
  }
  const extra = showGutter ? lineMenuItems?.(menu.line) ?? [] : [];
  if (extra.length) menuItems.push({ type: "separator", id: "line-menu-separator" }, ...extra);
  const withMenu = (grid: ReactElement) => (showGutter ? <ContextMenu items={menuItems}>{grid}</ContextMenu> : grid);

  const codeCol = showGutter ? 4 : 1;
  const rows: CSSProperties = { gridTemplateRows: `repeat(${resolved.length}, auto)` };
  const span = (col: string | number, row: number | string): CSSProperties => ({ gridColumn: col, gridRow: row });

  return (
    <div ref={ref} className={cn("flex min-h-0 bg-hz-surface font-hz-mono text-hz-fg", SIZE[fontSize], className)}>
      <div className="min-w-0 flex-1 overflow-auto py-2.5">
        {withMenu(
        <div
          style={rows}
          onContextMenu={showGutter ? pickLine : undefined}
          onPointerDown={showGutter ? (e) => { if (e.pointerType !== "mouse") pickLine(e); } : undefined}
          className={cn("grid", wrap ? "w-full" : "w-max min-w-full", showGutter ? "grid-cols-[16px_34px_3px_1fr]" : "grid-cols-[1fr]")}
        >
          {/* Decorative row backgrounds, behind everything. */}
          {resolved.map((line, i) => {
            const n = numbers[i];
            const isCaret = n === caret;
            const selected = selection !== undefined && n >= selection.from && n <= selection.to;
            if (!isCaret && !selected && !line.diff) return null;
            return (
              <div
                key={`bg${i}`}
                aria-hidden="true"
                data-diff={line.diff}
                data-caret-line={isCaret || undefined}
                style={span("1 / -1", i + 1)}
                className={cn(selected && "bg-hz-selected", isCaret && "bg-hz-caret-row", line.diff === "add" && "bg-hz-success-tint", line.diff === "remove" && "bg-hz-danger-tint")}
              />
            );
          })}
          {showGutter && (
            <div ref={gutter} role="group" aria-label="Breakpoints" onKeyDown={(e) => { roving.onKeyDown(e); }} style={span("1 / 4", `1 / span ${resolved.length}`)} className="grid grid-cols-subgrid grid-rows-subgrid">
              {resolved.map((line, i) => {
                const n = numbers[i];
                const on = bps.includes(n);
                return (
                  <div key={i} className="contents">
                    <button
                      type="button"
                      data-item-id={String(n)}
                      tabIndex={String(n) === roving.tabId ? 0 : -1}
                      aria-label={`Toggle breakpoint on line ${n}`}
                      aria-pressed={on}
                      onFocus={() => roving.onItemFocus(String(n))}
                      onClick={() => toggle(n)}
                      /* Stacked above a neighbouring SplitPane's 24px hit strip (z-10), which would otherwise cover the dot. */
                      className={cn("group/bp relative z-20 grid place-items-center self-start rounded-hz-chip hz-focus-ring", BP_H[fontSize])}
                    >
                      <span className={cn("size-[9px] rounded-full hz-transition", on ? "bg-hz-danger ring-2 ring-hz-danger/20" : "group-hover/bp:bg-hz-danger/30")} />
                    </button>
                    <span aria-hidden="true" className={cn("select-none pr-3 text-right text-hz-xs text-hz-fg-subtle hz-tabular", LEAD[fontSize])}>{n}</span>
                    <span aria-hidden="true">{line.marker && <span data-marker={line.marker} className={cn("block h-full w-[3px] rounded-hz-chip", MARKER[line.marker])} />}</span>
                  </div>
                );
              })}
            </div>
          )}
          <div
            role="textbox"
            aria-label={ariaLabel}
            aria-readonly="true"
            aria-multiline="true"
            tabIndex={0}
            style={span(codeCol, `1 / span ${resolved.length}`)}
            className="grid grid-rows-subgrid rounded-hz-chip hz-focus-ring"
          >
            {resolved.map((line, i) => {
              const n = numbers[i];
              // Wrapped, the chip or hint sits on its own line under the text, so the row reserves that line.
              const reserve = wrap && (line.ghost !== undefined || inlineHints?.[n] != null);
              return (
                <div key={i} data-line={n} className={cn("relative pl-3.5 pr-4", TAB_CLASS, wrap ? "whitespace-pre-wrap break-words" : "whitespace-pre", reserve && "pb-5")}>
                  <Tokens tokens={line.tokens} />
                  {n === caret && <span data-caret aria-hidden="true" className={cn("ml-px inline-block h-[1.15em] w-0.5 rounded-hz-chip bg-hz-fg align-text-bottom", !reduced && "hz-animate-caret")} />}
                  {line.ghost !== undefined && <span className="italic text-hz-fg-subtle">{line.ghost}</span>}
                </div>
              );
            })}
          </div>
          {/* Decorations are siblings of the textbox, so its value stays code only. The diff sign has its own zero-width cell.
              The after-text cell (ghost chip, hint) never sizes the track: unwrapped, a spacer as wide as the text (in
              character cells, tabs expanded) places it; wrapped, it is clipped to the row and right-aligned. */}
          {resolved.map((line, i) => {
            const n = numbers[i];
            const hint = inlineHints?.[n];
            const after = line.ghost !== undefined || hint != null;
            const cells = [];
            if (line.diff) {
              cells.push(
                <div key={`sign${i}`} aria-hidden="true" style={span(codeCol, i + 1)} className={cn("pointer-events-none relative", LEAD[fontSize])}>
                  <span data-diff-sign className={cn("absolute left-0.5 select-none", line.diff === "add" ? "text-hz-success-fg" : "text-hz-danger-fg")}>{line.diff === "add" ? "+" : "−"}</span>
                </div>,
              );
            }
            if (after) {
              const chars = visualWidth(line.tokens.map((t) => t.text).join("") + (line.ghost ?? ""));
              cells.push(
                <div key={`dec${i}`} data-decoration style={span(codeCol, i + 1)} className={cn("pointer-events-none flex min-w-0 overflow-hidden whitespace-nowrap", wrap ? "items-end justify-end pr-4" : "items-center pl-3.5", LEAD[fontSize])}>
                  {!wrap && <span data-spacer aria-hidden="true" className="inline-block shrink-0" style={{ width: `${chars}ch` }} />}
                  {line.ghost !== undefined && (
                    <span aria-hidden="true" className={cn("inline-flex h-5 shrink-0 items-center rounded-full bg-hz-key px-2 font-hz-sans text-hz-xs font-medium leading-none text-hz-fg-muted shadow-hz-key", wrap ? "mr-2.5" : "ml-2.5")}>Tab to accept</span>
                  )}
                  {hint != null && (
                    <span className={cn("pointer-events-auto inline-flex shrink-0 items-center font-hz-sans text-hz-sm leading-none", wrap ? "" : "ml-6")}>
                      <span className="sr-only">Line {n}: </span>
                      {hint}
                    </span>
                  )}
                </div>,
              );
            }
            return cells;
          })}
        </div>,
        )}
      </div>
      {showMinimap && <Minimap lines={resolved} viewport={{ from: 1, to: Math.min(resolved.length, 24) }} />}
    </div>
  );
}
