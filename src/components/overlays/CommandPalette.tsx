import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { ReactNode, Ref } from "react";
import { Dialog as RDialog } from "radix-ui";
import { cn } from "../../lib/cn";
import { HIGHLIGHT } from "../actions/selected";
import { isComposing } from "../../lib/ime";
import { LAYER, ignoreToaster } from "../../lib/layers";
import { toAriaKeyshortcuts } from "../../lib/keyshortcuts";
import { ownsEscape } from "../../lib/ownsEscape";
import { fuzzyMatch } from "../../lib/fuzzy";
import { useControllable } from "../../lib/useControllable";
import { useListNav } from "../../lib/useListNav";
import { revealIn } from "../../lib/reveal";
import { setRefs } from "../../lib/setRefs";
import * as Icons from "../../icons/index";
import type { ChangeDetails } from "../../lib/changeDetails";
import { useAgentNode } from "../../lib/useAgentNode";
import { FileIcon } from "../../icons/fileTypes";
import type { FileKind } from "../../icons/fileTypes";
import { Kbd } from "../foundations/Kbd";
import { Portal } from "../foundations/Portal";
import { EmptyState } from "../feedback/EmptyState";
import { FIELD_BARE } from "../inputs/well";
import { GROUP_LABEL, PALETTE_OPTION, TRAY } from "../inputs/list";
import { SCRIM } from "./Dialog";
import { Highlight } from "../foundations/Highlight";
import { isDemo } from "../../lib/demo";

export interface CommandItem {
  id: string;
  label: string;
  group?: string;
  kind?: FileKind;
  icon?: ReactNode;
  /** Right-aligned mono-caps metadata. */
  detail?: string;
  /** Keycaps shown as mono text at the right, e.g. ["⌘", "D"]. */
  shortcut?: string[];
  onSelect?: () => void;
}

export interface CommandPaletteProps {
  open?: boolean;
  defaultOpen?: boolean;
  /** Open or closed, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  /** Default: twenty neutral Files, Symbols and Actions. */
  items?: CommandItem[];
  /** "All" (or the first tab) shows everything; every other tab filters by `group`. Pass [] to hide the strip. */
  tabs?: string[];
  query?: string;
  defaultQuery?: string;
  /** The new query, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onQueryChange?: (query: string, details: ChangeDetails) => void;
  placeholder?: string;
  /** Registers ⌘K / Ctrl+K on window; the shortcut toggles the palette. Default true. */
  hotkey?: boolean;
  /** Pass `null` to omit. */
  footer?: ReactNode;
  /** Render as an in-flow panel instead of a dialog (previews, screenshots). */
  inline?: boolean;
  /** Merged onto the panel. */
  className?: string;
  /** The search input. */
  ref?: Ref<HTMLInputElement>;
}

export const DEFAULT_ITEMS: CommandItem[] = [
  { id: "f1", label: "InvoiceService.kt", group: "Files", kind: "kotlin", detail: "billing" },
  { id: "f2", label: "RateTable.kt", group: "Files", kind: "kotlin", detail: "billing" },
  { id: "f3", label: "ledger.ts", group: "Files", kind: "ts", detail: "core" },
  { id: "f4", label: "schema.sql", group: "Files", kind: "sql", detail: "db" },
  { id: "f5", label: "package.json", group: "Files", kind: "json", detail: "root" },
  { id: "f6", label: "README.md", group: "Files", kind: "md", detail: "root" },
  { id: "f7", label: "billing-rates", group: "Files", kind: "folder", detail: "4 files" },
  { id: "s1", label: "InvoiceService", group: "Symbols", icon: <Icons.Box />, detail: "class" },
  { id: "s2", label: "computeRate", group: "Symbols", icon: <Icons.Hash />, detail: "function" },
  { id: "s3", label: "RateTable", group: "Symbols", icon: <Icons.Box />, detail: "class" },
  { id: "s4", label: "parseLedger", group: "Symbols", icon: <Icons.Hash />, detail: "function" },
  { id: "s5", label: "LedgerEntry", group: "Symbols", icon: <Icons.Type />, detail: "type" },
  { id: "s6", label: "DEFAULT_CURRENCY", group: "Symbols", icon: <Icons.Hash />, detail: "constant" },
  { id: "a1", label: "New file", group: "Actions", icon: <Icons.Plus />, shortcut: ["⌘", "N"] },
  { id: "a2", label: "Open settings", group: "Actions", icon: <Icons.Settings />, shortcut: ["⌘", ","] },
  { id: "a3", label: "Toggle sidebar", group: "Actions", icon: <Icons.PanelLeft /> },
  { id: "a4", label: "Ask Apollo", group: "Actions", icon: <Icons.Sparkles className="text-hz-ai" />, shortcut: ["⌘", "J"] },
  { id: "a5", label: "Duplicate", group: "Actions", icon: <Icons.CopyPlus />, shortcut: ["⌘", "D"] },
  { id: "a6", label: "Pin to sidebar", group: "Actions", icon: <Icons.Pin />, shortcut: ["⌥", "P"] },
  { id: "a7", label: "Export…", group: "Actions", icon: <Icons.Share />, shortcut: ["⇧", "⌘", "E"] },
];

export const DEFAULT_TABS = ["All", "Files", "Symbols", "Actions"];
const DEFAULT_FOOTER = "↵ open · esc close";

interface Row { item: CommandItem; ranges: [number, number][]; index: number }
interface Section { group: string; rows: Row[] }

/**
 * Command palette: a searchable tray of files, symbols and actions with fuzzy matching, tabs and keyboard navigation.
 * The input keeps focus (aria-activedescendant); Enter selects and closes, Tab cycles tabs. ⌘K / Ctrl+K toggles it while
 * `hotkey` is on (not registered when `inline`); the ⌘K keycap shows only then. The query is kept when the palette closes.
 * Content renders through Portal. Keycap glyphs are aria-hidden; row shortcuts are exposed as `aria-keyshortcuts`.
 *
 * Look: the result-type tabs are raised pills directly on the palette tray (inside trays only). `Tabs` is the other look,
 * a raised keycap in a well, for page content. Both are intentional.
 *
 * @example
 * ```tsx
 * <>
 *   <span className="text-hz-sm text-hz-fg-muted">Workspace content behind the palette</span>
 *   <CommandPalette defaultOpen defaultQuery="rate" hotkey={false} />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/command-palette.md}
 */
export function CommandPalette(props: CommandPaletteProps) {
  const demo = isDemo(props, ["query", "defaultQuery", "hotkey", "inline"]);
  const {
    open, defaultOpen, onOpenChange, items = demo ? DEFAULT_ITEMS : [], tabs = demo ? DEFAULT_TABS : [],
    query, defaultQuery, onQueryChange, placeholder = demo ? "Search files, symbols and actions" : undefined,
    hotkey = true, footer = DEFAULT_FOOTER, inline = false, className, ref,
  } = props;
  const [isOpen, setOpen] = useControllable<boolean>({ value: open, defaultValue: defaultOpen ?? false, onChange: onOpenChange });
  const [q, setQ] = useControllable<string>({ value: query, defaultValue: defaultQuery ?? "", onChange: onQueryChange });
  const [tab, setTab] = useControllable<string>({ defaultValue: tabs[0] ?? "" });
  const shown = inline || isOpen;
  const input = useRef<HTMLInputElement>(null);
  useAgentNode(() => ({ kind: "CommandPalette", element: input, label: "Command palette", state: { open: shown, query: q }, set: setOpen, items, extra: { setQuery: setQ } }));

  const openRef = useRef(isOpen);
  openRef.current = isOpen;
  useEffect(() => {
    if (!hotkey || inline) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat) return;
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!openRef.current);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey, inline, setOpen]);

  // Where focus goes when the dialog closes: whatever had it when the palette opened (there is no trigger element).
  const returnTo = useRef<Element | null>(null);
  useLayoutEffect(() => { if (isOpen && !inline) returnTo.current = document.activeElement; }, [isOpen, inline]);

  const { sections, flat } = useMemo(() => {
    const filtered = tab && tab !== tabs[0] ? items.filter((i) => i.group === tab) : items;
    const scored: Array<{ item: CommandItem; ranges: [number, number][]; score: number; order: number }> = [];
    filtered.forEach((item, order) => {
      const m = fuzzyMatch(q, item.label);
      if (m) scored.push({ item, ranges: m.ranges, score: m.score, order });
    });
    if (q) scored.sort((a, b) => b.score - a.score || a.order - b.order);
    const byGroup = new Map<string, Row[]>();
    for (const g of filtered) if (!byGroup.has(g.group ?? "")) byGroup.set(g.group ?? "", []);
    const flatRows: Row[] = [];
    const groups = Array.from(byGroup.keys());
    for (const g of groups) {
      for (const s of scored) {
        if ((s.item.group ?? "") === g) {
          const row = { item: s.item, ranges: s.ranges, index: -1 };
          byGroup.get(g)!.push(row);
        }
      }
    }
    const out: Section[] = [];
    for (const g of groups) {
      const rows = byGroup.get(g)!;
      if (!rows.length) continue;
      rows.forEach((r) => { r.index = flatRows.length; flatRows.push(r); });
      out.push({ group: g, rows });
    }
    return { sections: out, flat: flatRows };
  }, [items, q, tab, tabs]);

  const nav = useListNav({ count: flat.length, open: shown, onOpenChange: (o) => { if (!o) setOpen(false); } });
  const { setActive } = nav;
  useEffect(() => { setActive(flat.length ? 0 : -1); }, [q, tab, shown, flat.length, setActive]);

  const listRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const list = listRef.current;
    const row = nav.active < 0 ? null : list?.querySelector<HTMLElement>(`[id="${nav.optionId(nav.active)}"]`);
    if (list && row) revealIn(list, row, "y");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nav.active]);

  const select = (row: Row | undefined) => {
    if (!row) return;
    row.item.onSelect?.();
    setOpen(false);
  };

  const cycleTab = (dir: 1 | -1) => {
    if (tabs.length < 2) return;
    const i = Math.max(0, tabs.indexOf(tab));
    setTab(tabs[(i + dir + tabs.length) % tabs.length]);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // In the dialog, Radix owns Escape (one onOpenChange(false)); inline there is no Radix, so the list nav handles it.
    if (!(e.key === "Escape" && !inline) && nav.onKeyDown(e)) return;
    if (e.key === "Enter") {
      if (isComposing(e)) return;
      e.preventDefault();
      select(flat[nav.active]);
    } else if (e.key === "Tab") {
      // Never trap Tab: nothing to cycle with under two tabs; inline, Tab leaves after the last tab and Shift+Tab before the first.
      if (tabs.length < 2) return;
      const at = tabs.indexOf(tab);
      if (inline && (e.shiftKey ? at <= 0 : at === tabs.length - 1)) return;
      e.preventDefault();
      cycleTab(e.shiftKey ? -1 : 1);
    }
  };

  const body = (
    <>
      <div className="hz-field relative flex h-12 items-center gap-3 rounded-hz-card pl-4 pr-2 text-hz-fg hz-transition">
        <Icons.Search aria-hidden="true" className="size-[17px] shrink-0 text-hz-fg-subtle" />
        <input
          ref={setRefs(input, ref)}
          role="combobox"
          aria-expanded={true}
          aria-controls={nav.listId}
          aria-activedescendant={nav.activeId}
          aria-autocomplete="list"
          aria-label="Search"
          autoComplete="off"
          spellCheck={false}
          value={q}
          placeholder={placeholder}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKeyDown}
          /* Full field height: a 24px+ target (WCAG 2.5.8) that also takes clicks above and below the text, which stays centred. */
          className={cn(FIELD_BARE, "self-stretch text-hz-lg")}
        />
        {hotkey && !inline && <span aria-hidden="true"><Kbd size="md" keys={["⌘K"]} /></span>}
      </div>
      {tabs.length > 0 && (
        <div role="tablist" aria-label="Result type" className="flex gap-1 px-1 pt-2">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-controls={nav.listId}
              tabIndex={-1}
              aria-selected={t === tab}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setTab(t)}
              className={cn(
                "h-7 rounded-full px-3 text-hz-base outline-none hz-transition hz-focus-ring",
                t === tab ? HIGHLIGHT : "text-hz-fg-muted hover:text-hz-fg",
              )}
            >
              {t}
            </button>
          ))}
        </div>
      )}
      <div ref={listRef} id={nav.listId} role="listbox" aria-label="Results" className="hz-scrollbar max-h-[420px] overflow-y-auto">
        {sections.map((s, si) => {
          const labelId = `${nav.listId}-g-${si}`;
          return (
            <div key={s.group} role="group" aria-labelledby={s.group ? labelId : undefined}>
              {s.group && (
                <div className={cn(GROUP_LABEL, "flex justify-between px-3 pt-3")}>
                  <span id={labelId}>{s.group}</span>
                  <span>{s.rows.length}</span>
                </div>
              )}
              {s.rows.map((r) => {
                const active = r.index === nav.active;
                const icon = r.item.icon ?? (r.item.kind ? <FileIcon kind={r.item.kind} /> : null);
                return (
                  <div
                    key={r.item.id}
                    id={nav.optionId(r.index)}
                    role="option"
                    aria-selected={active}
                    aria-keyshortcuts={r.item.shortcut ? toAriaKeyshortcuts(r.item.shortcut) : undefined}
                    data-active={active ? "" : undefined}
                    onMouseMove={() => { if (!active) nav.setActive(r.index); }}
                    onClick={() => select(r)}
                    className={PALETTE_OPTION}
                  >
                    {icon && <span aria-hidden="true" className="grid shrink-0 place-items-center text-hz-fg-muted [&_svg]:size-4">{icon}</span>}
                    <span className="min-w-0 flex-1 truncate"><Highlight text={r.item.label} ranges={r.ranges} /></span>
                    {active ? (
                      <span aria-hidden="true"><Kbd size="md" keys={["↵"]} /></span>
                    ) : r.item.shortcut ? (
                      <span aria-hidden="true" className="shrink-0 font-hz-mono text-hz-sm text-hz-fg-subtle">{r.item.shortcut.join("")}</span>
                    ) : r.item.detail ? (
                      <span className="hz-caps shrink-0 text-hz-xs text-hz-fg-subtle">{r.item.detail}</span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      {flat.length === 0 && (
        <EmptyState size="sm" icon={<Icons.Search />} title={`No results for “${q}”`} description={null} actions={null} />
      )}
      {footer && <div className="px-3 pb-1 pt-2 text-hz-sm text-hz-fg-subtle">{footer}</div>}
    </>
  );

  if (inline) return <div className={cn(TRAY, "w-[560px] max-w-full text-hz-fg", className)}>{body}</div>;

  return (
    <RDialog.Root open={isOpen} onOpenChange={setOpen}>
      <Portal>
        <RDialog.Overlay data-hz-scrim="" className={SCRIM} />
        <RDialog.Content
          aria-describedby={undefined}
          onEscapeKeyDown={(e) => { if (ownsEscape(e)) e.preventDefault(); }}
          onPointerDownOutside={ignoreToaster}
          onInteractOutside={ignoreToaster}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            const el = returnTo.current;
            if (el instanceof HTMLElement && el.isConnected) el.focus({ preventScroll: true });
          }}
          className={cn(TRAY, LAYER.overlay, "hz-overlay-motion fixed inset-x-0 top-[18vh] mx-auto w-[560px] max-w-[calc(100vw-2rem)] text-hz-fg", className)}
        >
          <RDialog.Title className="sr-only">Command palette</RDialog.Title>
          {body}
        </RDialog.Content>
      </Portal>
    </RDialog.Root>
  );
}
