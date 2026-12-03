import { useMemo, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { fuzzyMatch } from "../../lib/fuzzy";
import { useControllable } from "../../lib/useControllable";
import { Highlight } from "../foundations/Highlight";
import { Button } from "../actions/Button";
import { Badge } from "../data/Badge";
import { Tree } from "../data/Tree";
import type { TreeNode } from "../data/Tree";
import { FormField } from "../inputs/FormField";
import { NumberField } from "../inputs/NumberField";
import { SearchField } from "../inputs/SearchField";
import { Select } from "../inputs/Select";
import { Slider } from "../inputs/Slider";
import { Switch } from "../inputs/Switch";
import { isDemo } from "../../lib/demo";

export interface SettingsNode { id: string; label: string; children?: SettingsNode[]; badge?: ReactNode }
export interface SettingsLayoutProps {
  /** Default: Workspace, Editor, Extensions, Source control, Build and Apollo groups. */
  tree?: SettingsNode[];
  selected?: string;
  defaultSelected?: string;
  onSelectedChange?: (id: string) => void;
  /** The right pane. Default: the Apollo Models form on that page, a note on the others. */
  children?: ReactNode;
  search?: string;
  onSearchChange?: (q: string) => void;
  /** Default: Cancel, Apply and OK. */
  footer?: ReactNode;
  /** Shows a "Modified" badge beside the page title and enables Apply. */
  modified?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

export const DEFAULT_TREE: SettingsNode[] = [
  { id: "workspace", label: "Workspace", children: [
    { id: "workspace-appearance", label: "Appearance" },
    { id: "workspace-shortcuts", label: "Shortcuts" },
  ] },
  { id: "editor", label: "Editor", children: [
    { id: "editor-general", label: "General" },
    { id: "editor-font", label: "Font" },
    { id: "editor-theme", label: "Theme" },
    { id: "editor-formatting", label: "Formatting" },
  ] },
  { id: "extensions", label: "Extensions", badge: <Badge size="sm" tone="neutral">12</Badge> },
  { id: "source", label: "Source control", children: [
    { id: "source-git", label: "Git" },
    { id: "source-remotes", label: "Remotes" },
  ] },
  { id: "build", label: "Build" },
  { id: "apollo", label: "Apollo", children: [
    { id: "apollo-models", label: "Models" },
    { id: "apollo-context", label: "Context" },
    { id: "apollo-permissions", label: "Permissions" },
  ] },
];
const DEFAULT_SELECTED = "apollo-models";
const MODELS = [
  { value: "fast", label: "Apollo Fast", description: "Quick edits" },
  { value: "balanced", label: "Apollo Balanced", description: "Everyday work" },
  { value: "deep", label: "Apollo Deep", description: "Hard problems" },
];

interface Branch { id: string; children?: Branch[] }
const groupIds = (nodes: Branch[]): string[] => nodes.flatMap((n) => (n.children?.length ? [n.id, ...groupIds(n.children)] : []));
const pathTo = (nodes: SettingsNode[], id: string, trail: string[] = []): string[] | null => {
  for (const n of nodes) {
    if (n.id === id) return [...trail, n.label];
    const hit = n.children && pathTo(n.children, id, [...trail, n.label]);
    if (hit) return hit;
  }
  return null;
};

/** Keeps nodes that match, have a matching descendant, or sit under a matching node; matched labels get highlighted. */
function filterTree(nodes: SettingsNode[], query: string, underMatch = false): TreeNode[] {
  return nodes.flatMap((n): TreeNode[] => {
    const m = query ? fuzzyMatch(query, n.label) : null;
    const kids = n.children ? filterTree(n.children, query, underMatch || !!m) : [];
    if (query && !underMatch && !m && !kids.length) return [];
    return [{
      id: n.id,
      label: m ? <Highlight text={n.label} ranges={m.ranges} /> : n.label,
      icon: <></>,
      badge: n.badge,
      children: kids.length ? kids : undefined,
    }];
  });
}

function ModelsForm() {
  return (
    <div className="flex max-w-lg flex-col gap-5">
      <FormField label="Default model" hint="Used for new conversations">
        <Select options={MODELS} defaultValue="balanced" />
      </FormField>
      <FormField label="Temperature" hint="Lower is more precise">
        <Slider aria-label="Temperature" min={0} max={2} step={0.1} defaultValue={[0.7]} />
      </FormField>
      <FormField label="Context size" hint="Tokens sent with each request">
        <NumberField defaultValue={32} min={4} max={200} step={4} unit="K tokens" />
      </FormField>
      <div className="flex flex-col gap-3 pt-1">
        <Switch defaultChecked>Include open files as context</Switch>
        <Switch defaultChecked>Stream responses</Switch>
        <Switch>Ask before running commands</Switch>
      </div>
    </div>
  );
}

/** Settings window body: searchable page tree on the left, breadcrumb title and page content on the right, action footer. Needs HorizonProvider.
 *
 * @example
 * ```tsx
 * <SettingsLayout className="flex-1" />
 * ```
 * @see {@link https://horizonui.dev/docs/components/settings-layout.md}
 */
export function SettingsLayout(props: SettingsLayoutProps) {
  const demo = isDemo(props, ["modified", "search"]);
  const {
    tree = demo ? DEFAULT_TREE : [], selected, defaultSelected, onSelectedChange, children, search, onSearchChange, footer, modified = false, className, ref,
  } = props;
  const [sel, setSel] = useControllable({ value: selected, defaultValue: defaultSelected ?? (demo ? DEFAULT_SELECTED : tree[0]?.id ?? ""), onChange: onSelectedChange });
  const [query, setQuery] = useControllable({ value: search, defaultValue: "", onChange: onSearchChange });
  const [open, setOpen] = useState<string[]>(() => groupIds(tree));
  // Groups that appear when `tree` changes start expanded; ones the user collapsed stay collapsed.
  const [known, setKnown] = useState<string[]>(() => groupIds(tree));
  const groups = groupIds(tree);
  const fresh = groups.filter((id) => !known.includes(id));
  if (fresh.length) {
    setKnown([...known, ...fresh]);
    setOpen([...open, ...fresh]);
  }
  const asideRef = useRef<HTMLElement>(null);
  const q = query.trim();
  const nodes = useMemo(() => filterTree(tree, q), [tree, q]);
  const shownGroups = q ? groupIds(nodes) : open;
  const path = pathTo(tree, sel) ?? [];
  const isModels = sel === DEFAULT_SELECTED && demo;
  return (
    <div ref={ref} className={cn("flex min-h-0 overflow-hidden rounded-hz-card bg-hz-surface shadow-hz-1", className)}>
      <aside ref={asideRef} className="flex w-60 shrink-0 flex-col bg-hz-panel">
        <div className="p-2.5">
          <SearchField aria-label="Search settings" placeholder="Search settings" size="sm" value={query} onChange={(e) => setQuery(e.target.value)} onClear={() => setQuery("")}
            onKeyDown={(e) => {
              if (e.key !== "ArrowDown") return;
              const first = asideRef.current?.querySelector<HTMLElement>("[role=treeitem]");
              if (!first) return;
              e.preventDefault();
              first.focus();
            }}
          />
        </div>
        <div className="hz-scrollbar min-h-0 flex-1 overflow-auto">
          {nodes.length ? (
            <Tree
              aria-label="Settings pages" nodes={nodes} selected={sel} onSelectedChange={setSel}
              expanded={shownGroups} onExpandedChange={(ids) => { if (!q) setOpen(ids); }}
              indentGuides={false}
            />
          ) : q ? (
            <p className="px-4 py-3 text-hz-sm text-hz-fg-subtle">No settings match "{q}"</p>
          ) : null}
        </div>
      </aside>
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center gap-2.5 px-6">
          <h2 className="text-hz-lg font-semibold text-hz-fg">
            {path.map((part, i) => (
              <span key={i} className={i < path.length - 1 ? "text-hz-fg-muted" : undefined}>
                {i > 0 && <span className="text-hz-fg-subtle">{" › "}</span>}
                {part}
              </span>
            ))}
          </h2>
          {modified && <Badge tone="warning" size="sm">Modified</Badge>}
        </header>
        <div className="hz-scrollbar min-h-0 flex-1 overflow-auto px-6 pb-6 pt-2">
          {children ?? (isModels ? <ModelsForm /> : <p className="text-hz-md text-hz-fg-muted">No options on this page yet.</p>)}
        </div>
        <footer className="hz-hairline-t flex h-14 shrink-0 items-center justify-end gap-2 px-6">
          {footer ?? (
            <>
              <Button variant="ghost">Cancel</Button>
              <Button variant="secondary" disabled={!modified}>Apply</Button>
              <Button variant="primary">OK</Button>
            </>
          )}
        </footer>
      </section>
    </div>
  );
}
