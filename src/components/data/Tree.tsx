import { useId, useMemo, useRef } from "react";
import type { KeyboardEvent, ReactNode, Ref } from "react";
import { Collapsible } from "radix-ui";
import { cn } from "../../lib/cn";
import { setRefs } from "../../lib/setRefs";
import { DISABLED_DATA } from "../../lib/disabled";
import { useControllable } from "../../lib/useControllable";
import { useGlide } from "../../lib/useGlide";
import { useRoving } from "../../lib/useRoving";
import { ChevronRight } from "../../icons/index";
import { FileIcon } from "../../icons/fileTypes";
import { VisuallyHidden } from "../foundations/VisuallyHidden";
import type { FileKind } from "../../icons/fileTypes";
import { isDemo } from "../../lib/demo";
import { useAgentNode } from "../../lib/useAgentNode";

export interface TreeNode {
  id: string; label: ReactNode; kind?: FileKind; icon?: ReactNode;
  children?: TreeNode[]; status?: "none" | "modified" | "added" | "deleted" | "conflict" | "ignored";
  meta?: ReactNode; badge?: ReactNode; disabled?: boolean;
}
export interface TreeProps {
  nodes?: TreeNode[];
  expanded?: string[]; defaultExpanded?: string[]; onExpandedChange?: (ids: string[]) => void;
  selected?: string; defaultSelected?: string; onSelectedChange?: (id: string) => void;
  onActivate?: (node: TreeNode) => void;
  /** false shows the inactive selection colour. Default true. */
  focused?: boolean;
  indentGuides?: boolean;
  className?: string; "aria-label"?: string; ref?: Ref<HTMLDivElement>;
}

const P = "kotlin-service/src/main/kotlin/com/horizonloop/billing";
export const DEFAULT_NODES: TreeNode[] = [
  { id: "kotlin-service", label: "kotlin-service", kind: "module", children: [
    { id: "kotlin-service/src", label: "src", kind: "folder", children: [
      { id: "kotlin-service/src/main", label: "main", kind: "folder", children: [
        { id: "kotlin-service/src/main/kotlin", label: "kotlin", kind: "source-folder", children: [
          { id: `${P}/Application.kt`, label: "Application.kt", kind: "kotlin" },
          { id: `${P}/InvoiceService.kt`, label: "InvoiceService.kt", kind: "kotlin", status: "modified" },
          { id: `${P}/PaymentGateway.kt`, label: "PaymentGateway.kt", kind: "kotlin", status: "added" },
          { id: `${P}/LegacyClient.kt`, label: "LegacyClient.kt", kind: "kotlin", status: "deleted" },
        ] },
        { id: "kotlin-service/src/main/resources", label: "resources", kind: "resources", children: [
          { id: "kotlin-service/src/main/resources/application.yaml", label: "application.yaml", kind: "yaml" },
        ] },
      ] },
      { id: "kotlin-service/src/test", label: "test", kind: "test-folder", children: [
        { id: "kotlin-service/src/test/InvoiceServiceTest.kt", label: "InvoiceServiceTest.kt", kind: "kotlin", status: "conflict" },
      ] },
    ] },
    { id: "kotlin-service/build", label: "build", kind: "folder", status: "ignored", children: [
      { id: "kotlin-service/build/classes", label: "classes", kind: "folder" },
    ] },
    { id: "kotlin-service/build.config", label: "build.config", kind: "config" },
    { id: "kotlin-service/README.md", label: "README.md", kind: "md" },
  ] },
];
export const DEFAULT_EXPANDED = [
  "kotlin-service", "kotlin-service/src", "kotlin-service/src/main", "kotlin-service/src/main/kotlin", "kotlin-service/src/main/resources",
];
export const DEFAULT_SELECTED = `${P}/InvoiceService.kt`;

const STATUS_TEXT = {
  none: "text-hz-fg",
  modified: "text-hz-vcs-modified",
  added: "text-hz-vcs-added",
  deleted: "text-hz-vcs-deleted line-through",
  conflict: "text-hz-vcs-conflict",
  ignored: "text-hz-fg-subtle",
} as const;

const INDENT_BASE = 12;
const INDENT_STEP = 16;
const padLeft = (depth: number) => INDENT_BASE + INDENT_STEP * depth;

interface Flat { node: TreeNode; depth: number; parent?: string }

const textOf = (n: TreeNode) => (typeof n.label === "string" ? n.label : n.id).toLowerCase();

/** File and project tree: roving-tabindex keyboard navigation (arrows, Home/End, typeahead), VCS status colours, indent guides,
 * and a hover highlight that glides between rows. Selection follows focus.
 *
 * @example
 * ```tsx
 * const VCS = [
 *   { id: "app", label: "app", kind: "module" as const, children: [
 *     { id: "app/src", label: "src", kind: "folder" as const, children: [
 *       { id: "app/src/InvoiceService.kt", label: "InvoiceService.kt", kind: "kotlin" as const, status: "modified" as const, meta: "M" },
 *       { id: "app/src/RateTable.kt", label: "RateTable.kt", kind: "kotlin" as const, status: "added" as const, meta: "A" },
 *       { id: "app/src/LegacyClient.kt", label: "LegacyClient.kt", kind: "kotlin" as const, status: "deleted" as const, meta: "D" },
 *       { id: "app/src/Ledger.kt", label: "Ledger.kt", kind: "kotlin" as const, status: "conflict" as const, meta: "C" },
 *       { id: "app/src/Locked.kt", label: "Locked.kt", kind: "kotlin" as const, disabled: true },
 *     ] },
 *     { id: "app/dist", label: "dist", kind: "folder" as const, status: "ignored" as const, children: [] },
 *     { id: "app/README.md", label: "README.md", kind: "md" as const },
 *   ] },
 * ];
 *
 * <Tree aria-label="Changes" nodes={VCS} defaultExpanded={["app", "app/src"]} defaultSelected="app/src/InvoiceService.kt" />
 * ```
 * @see {@link https://horizonui.dev/docs/components/tree.md}
 */
export function Tree(props: TreeProps) {
  const demo = isDemo(props, ["focused", "indentGuides", "selected", "defaultSelected"]);
  const {
    nodes, expanded, defaultExpanded, onExpandedChange, selected, defaultSelected, onSelectedChange, onActivate,
    focused = true, indentGuides = true, className, "aria-label": ariaLabel = "Tree", ref,
  } = props;
  const isDefault = demo;
  const data = nodes ?? (demo ? DEFAULT_NODES : []);
  const [open, setOpen] = useControllable<string[]>({ value: expanded, defaultValue: defaultExpanded ?? (isDefault ? DEFAULT_EXPANDED : []), onChange: onExpandedChange });
  const [sel, setSel] = useControllable<string | undefined>({ value: selected, defaultValue: defaultSelected ?? (isDefault ? DEFAULT_SELECTED : undefined), onChange: (v) => v !== undefined && onSelectedChange?.(v) });
  const uid = useId();
  /* Node ids are consumer data (often paths with spaces); IDREF attributes split on whitespace, so encode. */
  const safe = (id: string) => encodeURIComponent(id).replace(/%/g, "_");
  const labelIdOf = (id: string) => `${uid}-label-${safe(id)}`;
  const groupIdOf = (id: string) => `${uid}-group-${safe(id)}`;
  const rootRef = useRef<HTMLDivElement>(null);
  const glide = useGlide(rootRef, { selector: "[role=treeitem]" });
  const typed = useRef({ text: "", at: 0 });

  const visible = useMemo(() => {
    const out: Flat[] = [];
    const walk = (list: TreeNode[], depth: number, parent?: string) => {
      for (const node of list) {
        out.push({ node, depth, parent });
        if (node.children?.length && !node.disabled && open.includes(node.id)) walk(node.children, depth + 1, node.id);
      }
    };
    walk(data, 0);
    return out;
  }, [data, open]);
  const enabled = visible.filter((f) => !f.node.disabled);
  const roving = useRoving({
    ids: visible.map((f) => f.node.id), disabled: (id) => !!visible.find((f) => f.node.id === id)?.node.disabled,
    containerRef: rootRef, attr: "data-node-id", selectedId: sel, onMove: setSel,
  });
  const tabId = roving.tabId;
  /** Selection follows focus. */
  const focusNode = (id: string) => { setSel(id); roving.focusItem(id); };
  const toggle = (id: string, want: boolean) => setOpen(want ? [...open, id] : open.filter((x) => x !== id));

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (roving.onKeyDown(e)) return;
    const cur = enabled.findIndex((f) => f.node.id === roving.currentId(e));
    if (cur < 0) return;
    const f = enabled[cur];
    const hasKids = !!f.node.children?.length;
    const isOpen = open.includes(f.node.id);
    switch (e.key) {
      case "ArrowRight":
        e.preventDefault();
        if (hasKids && !isOpen) toggle(f.node.id, true);
        else if (hasKids && isOpen) { const child = visible[visible.findIndex((v) => v.node.id === f.node.id) + 1]; if (child && !child.node.disabled) focusNode(child.node.id); }
        return;
      case "ArrowLeft":
        e.preventDefault();
        if (hasKids && isOpen) toggle(f.node.id, false);
        else if (f.parent) focusNode(f.parent);
        return;
      case "Enter": e.preventDefault(); setSel(f.node.id); onActivate?.(f.node); return;
      case " ": e.preventDefault(); setSel(f.node.id); return;
      default:
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const t = typed.current;
          const now = Date.now();
          t.text = now - t.at > 700 ? e.key.toLowerCase() : t.text + e.key.toLowerCase();
          t.at = now;
          // A repeated single letter cycles; a longer prefix searches from the current row.
          const order = [...enabled.slice(cur + (t.text.length === 1 ? 1 : 0)), ...enabled.slice(0, cur + (t.text.length === 1 ? 1 : 0))];
          const hit = order.find((o) => textOf(o.node).startsWith(t.text));
          if (hit) focusNode(hit.node.id);
        }
    }
  };

  const renderList = (list: TreeNode[], depth: number, parent?: string): ReactNode =>
    list.map((node) => {
      const kids = node.children?.length ? node.children : undefined;
      const isOpen = !!kids && !node.disabled && open.includes(node.id);
      const isSel = sel === node.id;
      const row = (
        <div
          role="treeitem"
          data-node-id={node.id}
          data-glide-row=""
          aria-level={depth + 1}
          aria-selected={isSel}
          aria-expanded={kids ? isOpen : undefined}
          aria-owns={isOpen ? groupIdOf(node.id) : undefined}
          aria-labelledby={labelIdOf(node.id)}
          aria-disabled={node.disabled || undefined}
          data-disabled={node.disabled ? "" : undefined}
          tabIndex={node.id === tabId ? 0 : -1}
          style={{ paddingLeft: padLeft(depth) }}
          className={cn(
            "relative z-10 flex h-hz-row cursor-default select-none items-center gap-1.5 rounded-hz-chip pr-2 text-hz-base outline-none hz-focus-ring hz-transition",
            isSel && (focused ? "bg-hz-selected" : "bg-hz-selected-inactive"),
            STATUS_TEXT[node.status ?? "none"],
            DISABLED_DATA,
          )}
          onMouseDown={(e) => { if (node.disabled) e.preventDefault(); }}
          onClick={() => { if (node.disabled) return; roving.onItemFocus(node.id); setSel(node.id); }}
          onDoubleClick={() => { if (node.disabled) return; if (kids) toggle(node.id, !isOpen); onActivate?.(node); }}
          onFocus={() => roving.onItemFocus(node.id)}
        >
          {kids ? (
            <span
              aria-hidden="true"
              className="grid size-4 shrink-0 place-items-center text-hz-fg-subtle"
              onClick={(e) => { e.stopPropagation(); if (!node.disabled) toggle(node.id, !isOpen); }}
              onDoubleClick={(e) => e.stopPropagation()}
            >
              <ChevronRight size={12} className={cn("hz-transition", isOpen && "rotate-90")} />
            </span>
          ) : <span aria-hidden="true" className="size-4 shrink-0" />}
          {node.icon ?? <FileIcon kind={isOpen && (node.kind ?? "file") === "folder" ? "folder-open" : node.kind ?? "file"} />}
          <span id={labelIdOf(node.id)} className="min-w-0 flex-1 truncate">
            {node.label}
            {node.status && node.status !== "none" && <VisuallyHidden> ({node.status})</VisuallyHidden>}
          </span>
          {node.meta != null && <span className="shrink-0 text-hz-xs text-hz-fg-subtle">{node.meta}</span>}
          {node.badge != null && <span className="shrink-0">{node.badge}</span>}
        </div>
      );
      if (!kids) return <div role="none" key={node.id}>{row}</div>;
      return (
        <Collapsible.Root key={node.id} open={isOpen} role="none">
          {row}
          <Collapsible.Content className="hz-collapsible-motion">
            <div role="group" id={groupIdOf(node.id)} className="relative">
              {indentGuides && (
                <span aria-hidden="true" data-tree-guide="" className="pointer-events-none absolute inset-y-0 w-px bg-hz-line-soft" style={{ left: padLeft(depth) + 8 }} />
              )}
              {renderList(kids, depth + 1, node.id)}
            </div>
          </Collapsible.Content>
        </Collapsible.Root>
      );
    });

  // Opt-in for an agent bridge (include "Tree"): the nodes are its items; open and close take a node's label.
  useAgentNode(() => ({ kind: "Tree", element: rootRef, label: ariaLabel, state: { selected: sel ?? null, expanded: open }, items: data, set: setSel, extra: { setExpanded: setOpen } }));
  return (
    <div
      ref={setRefs(rootRef, ref)}
      data-hz-agent-owner="Tree"
      role="tree"
      aria-label={ariaLabel}
      className={cn("relative flex flex-col gap-px px-1.5 py-1.5 font-hz-sans", className)}
      onKeyDown={onKeyDown}
      {...glide.handlers}
    >
      <div aria-hidden="true" data-glide-highlight="" style={glide.style} className="z-0 rounded-hz-chip bg-hz-key shadow-hz-key" />
      {renderList(data, 0)}
    </div>
  );
}
