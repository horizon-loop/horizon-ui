import { useId, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode, Ref } from "react";
import { Collapsible } from "radix-ui";
import { cn } from "../../lib/cn";
import { TONE_TEXT } from "../../lib/tone";
import { useGlide } from "../../lib/useGlide";
import { useRoving } from "../../lib/useRoving";
import * as Icons from "../../icons/index";
import { FileIcon, fileKindFromName } from "../../icons/fileTypes";
import { IconButton } from "../actions/IconButton";
import { Counter } from "../data/Counter";
import { VisuallyHidden } from "../foundations/VisuallyHidden";
import { DEMO_PROBLEMS } from "./fixtures";
import { isDemo } from "../../lib/demo";

export interface Problem {
  id: string;
  severity: "error" | "warning" | "info" | "hint";
  message: string;
  file: string;
  line: number;
  column?: number;
  /** The tool that reported it (compiler, lint). */
  source?: string;
  /** Label of an available fix; shows a lightbulb button on hover and on keyboard focus of the row (ArrowRight reaches it). */
  quickFix?: string;
}
export interface ProblemsListProps {
  /** Default: 7 problems across 3 files. */
  problems?: Problem[];
  /** Group under collapsible file rows. Default true; false lists every problem with its file name. */
  groupByFile?: boolean;
  onOpen?: (p: Problem) => void;
  onQuickFix?: (p: Problem) => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const SEVERITY = {
  error: { Icon: Icons.Error, tone: TONE_TEXT.danger, label: "Error" },
  warning: { Icon: Icons.Warning, tone: TONE_TEXT.warning, label: "Warning" },
  info: { Icon: Icons.Info, tone: TONE_TEXT.info, label: "Info" },
  hint: { Icon: Icons.Help, tone: TONE_TEXT.neutral, label: "Hint" },
} as const;

function summarize(problems: Problem[]): string {
  if (problems.length === 0) return "No problems";
  const n = (s: Problem["severity"]) => problems.filter((p) => p.severity === s).length;
  const parts: string[] = [];
  const add = (count: number, one: string, many: string) => { if (count > 0) parts.push(`${count} ${count === 1 ? one : many}`); };
  add(n("error"), "error", "errors");
  add(n("warning"), "warning", "warnings");
  add(n("info"), "info", "info");
  add(n("hint"), "hint", "hints");
  return parts.join(" · ");
}

/** Ids are consumer data (file names), so IDREF attributes encode them. */
const safe = (id: string) => encodeURIComponent(id).replace(/%/g, "_");
const fileId = (file: string) => `f:${file}`;
const problemId = (p: Problem) => `p:${p.id}`;

/** Diagnostics for the project as a tree: a summary header, then problems grouped under collapsible file rows or as a flat list.
 * One tab stop; arrows move, Left and Right collapse, expand and step between a file and its problems, Enter opens, and ArrowRight on a problem
 * with a quick fix moves to its lightbulb (Escape or ArrowLeft comes back).
 *
 * @example
 * ```tsx
 * <ProblemsList className="flex-1" />
 * ```
 * @see {@link https://horizonui.dev/docs/components/problems-list.md}
 */
export function ProblemsList(props: ProblemsListProps) {
  const demo = isDemo(props, ["groupByFile"]);
  const { problems = demo ? DEMO_PROBLEMS : [], groupByFile = true, onOpen, onQuickFix, className, ref } = props;
  const files = [...new Set(problems.map((p) => p.file))];
  const uid = useId();
  const [closed, setClosed] = useState<string[]>([]);
  const treeRef = useRef<HTMLDivElement>(null);
  const glide = useGlide(treeRef, { selector: "[role=treeitem]" });
  const isOpen = (file: string) => !closed.includes(file);
  const toggle = (file: string, want: boolean) => setClosed((c) => (want ? c.filter((f) => f !== file) : [...c, file]));

  const parentOf = new Map<string, string>();
  const ids: string[] = groupByFile
    ? files.flatMap((file) => {
        const group = problems.filter((p) => p.file === file);
        group.forEach((p) => parentOf.set(problemId(p), fileId(file)));
        return [fileId(file), ...(isOpen(file) ? group.map(problemId) : [])];
      })
    : problems.map(problemId);
  const roving = useRoving({ ids, containerRef: treeRef, attr: "data-node-id" });
  const byId = new Map(problems.map((p) => [problemId(p), p]));

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const target = e.target as HTMLElement;
    const row = target.closest<HTMLElement>("[role=treeitem]");
    if (target.closest("button")) {
      // Focus is on a lightbulb: Escape and ArrowLeft hand it back to its row, Enter and Space press the button.
      if (e.key === "Escape" || e.key === "ArrowLeft") { e.preventDefault(); e.stopPropagation(); row?.focus(); return; }
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") return;
    }
    if (roving.onKeyDown(e)) return;
    const id = roving.currentId(e);
    if (id === undefined) return;
    const problem = byId.get(id);
    const file = id.startsWith("f:") ? id.slice(2) : undefined;
    switch (e.key) {
      case "ArrowRight":
        if (file !== undefined) {
          e.preventDefault();
          if (!isOpen(file)) toggle(file, true);
          else if (ids[ids.indexOf(id) + 1]?.startsWith("p:")) roving.focusItem(ids[ids.indexOf(id) + 1]);
        } else if (problem?.quickFix) {
          e.preventDefault();
          treeRef.current?.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(id)}"] button`)?.focus();
        }
        return;
      case "ArrowLeft":
        if (file !== undefined) { e.preventDefault(); if (isOpen(file)) toggle(file, false); }
        else if (parentOf.has(id)) { e.preventDefault(); roving.focusItem(parentOf.get(id)!); }
        return;
      case "Enter":
      case " ":
        e.preventDefault();
        if (file !== undefined) toggle(file, !isOpen(file));
        else if (problem) onOpen?.(problem);
    }
  };

  const labelIdOf = (id: string) => `${uid}-label-${safe(id)}`;
  const metaIdOf = (id: string) => `${uid}-meta-${safe(id)}`;
  const groupIdOf = (file: string) => `${uid}-group-${safe(file)}`;
  const ROW = "group relative z-10 flex h-hz-row cursor-default select-none items-center rounded-hz-chip text-hz-base outline-none hz-focus-ring hz-transition";

  const problemRow = (p: Problem, showFile: boolean) => {
    const { Icon, tone, label } = SEVERITY[p.severity];
    const id = problemId(p);
    return (
      <div
        key={p.id}
        role="treeitem"
        data-node-id={id}
        data-glide-row=""
        aria-level={groupByFile ? 2 : 1}
        aria-labelledby={labelIdOf(id)}
        aria-describedby={metaIdOf(id)}
        tabIndex={roving.tabId === id ? 0 : -1}
        onFocus={() => roving.onItemFocus(id)}
        onClick={() => { roving.onItemFocus(id); onOpen?.(p); }}
        className={cn(ROW, "gap-2", showFile ? "pl-3" : "pl-6")}
      >
        <Icon aria-hidden="true" className={cn("size-3.5 shrink-0", tone)} />
        <span id={labelIdOf(id)} className="min-w-0 truncate text-hz-fg"><VisuallyHidden>{label}: </VisuallyHidden>{p.message}</span>
        <span id={metaIdOf(id)} className="ml-auto flex shrink-0 items-center gap-2 pl-2">
          {showFile && <span className="text-hz-sm text-hz-fg-muted">{p.file}</span>}
          {p.source && <span className="text-hz-xs text-hz-fg-muted">{p.source}</span>}
          <span className="text-hz-sm text-hz-fg-muted hz-tabular">{p.line}:{p.column ?? 1}</span>
        </span>
        <span className="grid w-hz-control-sm shrink-0 place-items-center">
          {p.quickFix && (
            <span className="opacity-0 hz-transition group-hover:opacity-100 group-focus-within:opacity-100">
              <IconButton
                size="sm" tabIndex={-1} icon={<Icons.Lightbulb />} label={`Quick fix: ${p.quickFix}`}
                onClick={(e) => { e.stopPropagation(); onQuickFix?.(p); }}
              />
            </span>
          )}
        </span>
      </div>
    );
  };

  const fileGroup = (file: string): ReactNode => {
    const group = problems.filter((p) => p.file === file);
    const id = fileId(file);
    const open = isOpen(file);
    return (
      <Collapsible.Root key={file} open={open} role="none">
        <div
          role="treeitem"
          data-node-id={id}
          data-glide-row=""
          aria-level={1}
          aria-expanded={open}
          aria-owns={open ? groupIdOf(file) : undefined}
          aria-labelledby={labelIdOf(id)}
          tabIndex={roving.tabId === id ? 0 : -1}
          onFocus={() => roving.onItemFocus(id)}
          onClick={() => { roving.onItemFocus(id); toggle(file, !open); }}
          className={cn(ROW, "gap-1.5 pl-1.5 pr-2")}
        >
          <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center text-hz-fg-subtle">
            <Icons.ChevronRight size={12} className={cn("hz-transition", open && "rotate-90")} />
          </span>
          <FileIcon kind={fileKindFromName(file)} size={14} />
          <span id={labelIdOf(id)} className="min-w-0 flex-1 truncate font-medium text-hz-fg">{file}</span>
          <Counter count={group.length} />
        </div>
        <Collapsible.Content className="hz-collapsible-motion">
          <div role="group" id={groupIdOf(file)} className="flex flex-col pb-1">
            {group.map((p) => problemRow(p, false))}
          </div>
        </Collapsible.Content>
      </Collapsible.Root>
    );
  };

  return (
    <div ref={ref} className={cn("flex min-h-0 flex-col bg-hz-surface", className)}>
      <div className="flex h-hz-row shrink-0 items-center px-3 text-hz-sm text-hz-fg-muted hz-hairline-b">{summarize(problems)}</div>
      <div
        ref={treeRef}
        role={problems.length > 0 ? "tree" : undefined}
        aria-label={problems.length > 0 ? "Issues" : undefined}
        onKeyDown={onKeyDown}
        className="relative min-h-0 flex-1 overflow-auto p-1.5"
        {...glide.handlers}
      >
        <div aria-hidden="true" data-glide-highlight="" style={glide.style} className="z-0 rounded-hz-chip bg-hz-key shadow-hz-key" />
        {groupByFile ? files.map(fileGroup) : problems.map((p) => problemRow(p, true))}
      </div>
    </div>
  );
}
