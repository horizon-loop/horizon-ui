import { useEffect, useRef, useState } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { SYNTAX_CLASS } from "../../lib/highlight";
import type { CodeLine } from "../../lib/highlight";
import { setRefs } from "../../lib/setRefs";
import { TONE_FG } from "../../lib/tone";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { FileIcon, fileKindFromName } from "../../icons/fileTypes";
import type { FileKind } from "../../icons/fileTypes";
import { Button } from "../actions/Button";
import { SegmentedControl } from "../actions/SegmentedControl";
import { Collapsible } from "../overlays/Collapsible";
import { DEMO_DIFF } from "./fixtures";
import { isDemo } from "../../lib/demo";
import { useAgentNode } from "../../lib/useAgentNode";

type Decision = "accepted" | "rejected";
type View = "unified" | "split";

export interface DiffHunk {
  id: string;
  /** The `@@ -a,b +c,d @@ context` line; its start numbers seed the line numbers. */
  header: string;
  lines: CodeLine[];
  /** Setting it controls the hunk; leave it out to let the reviewer decide in place. */
  status?: "pending" | "accepted" | "rejected";
}
export interface DiffFile { path: string; kind?: FileKind; added: number; removed: number; hunks: DiffHunk[] }

export interface DiffReviewProps {
  files?: DiffFile[];
  /** Controlled layout. */
  view?: View;
  defaultView?: View;
  onViewChange?: (v: View) => void;
  onHunkDecision?: (fileIdx: number, hunkId: string, d: Decision) => void;
  /** When given, the host owns bulk decisions (set `status` on the hunks to reflect them). Without it, every undecided hunk is decided here and `onHunkDecision` fires for each. */
  onAcceptAll?: () => void;
  onRejectAll?: () => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

interface Row { line: CodeLine; oldNo?: number; newNo?: number }
interface SplitRow { before?: Row; after?: Row }

/** Numbers each line from the header's start lines: context counts on both sides, removals on the old, additions on the new. */
function numbered(h: DiffHunk): Row[] {
  const m = /@@ -(\d+)(?:,\d+)? \+(\d+)/.exec(h.header);
  let o = m ? Number(m[1]) : 1;
  let n = m ? Number(m[2]) : 1;
  return h.lines.map((line): Row => {
    if (line.diff === "remove") return { line, oldNo: o++ };
    if (line.diff === "add") return { line, newNo: n++ };
    return { line, oldNo: o++, newNo: n++ };
  });
}

/** Pairs each run of removals with the run of additions after it so the two columns line up. */
function toSplit(rows: Row[]): SplitRow[] {
  const out: SplitRow[] = [];
  for (let i = 0; i < rows.length;) {
    if (!rows[i].line.diff) { out.push({ before: rows[i], after: rows[i] }); i++; continue; }
    const removed: Row[] = [];
    const added: Row[] = [];
    while (i < rows.length && rows[i].line.diff === "remove") removed.push(rows[i++]);
    while (i < rows.length && rows[i].line.diff === "add") added.push(rows[i++]);
    for (let k = 0; k < Math.max(removed.length, added.length); k++) out.push({ before: removed[k], after: added[k] });
  }
  return out;
}

const TINT = { add: "bg-hz-success-tint", remove: "bg-hz-danger-tint" } as const;
const NUM = "w-10 shrink-0 select-none px-2 text-right text-hz-xs leading-5 text-hz-fg-subtle hz-tabular";
const SIGN = { add: "+", remove: "−" } as const;
const SIGN_TONE = { add: TONE_FG.success, remove: TONE_FG.danger } as const;
const SR_PREFIX = { add: "Added: ", remove: "Removed: " } as const;

const STRUCK = "line-through decoration-hz-danger/60";

/** A line's tokens. With `strike` the text is struck through but the leading indentation is not. */
function Tokens({ line, strike }: { line: CodeLine; strike?: boolean }) {
  if (line.tokens.length === 0) return <> </>;
  let indent = strike ? (/^\s*/.exec(line.tokens.map((t) => t.text).join(""))?.[0].length ?? 0) : 0;
  return (
    <>
      {line.tokens.map((t, i) => {
        const cls = SYNTAX_CLASS[t.kind ?? "plain"];
        const lead = Math.min(indent, t.text.length);
        indent -= lead;
        if (!strike) return <span key={i} className={cls}>{t.text}</span>;
        return (
          <span key={i} className={cls}>
            {lead > 0 && t.text.slice(0, lead)}
            {lead < t.text.length && <span data-struck="" className={STRUCK}>{t.text.slice(lead)}</span>}
          </span>
        );
      })}
    </>
  );
}

function Unified({ rows, label }: { rows: Row[]; label: string }) {
  return (
    <div tabIndex={0} role="region" aria-label={label} className="overflow-x-auto font-hz-mono text-hz-sm hz-focus-ring hz-scrollbar">
      <div className="w-full min-w-max py-1">
        {rows.map(({ line, oldNo, newNo }, i) => (
          <div key={i} data-diff={line.diff} className={cn("flex leading-5", line.diff && TINT[line.diff])}>
            <span aria-hidden="true" className={NUM}>{oldNo}</span>
            <span aria-hidden="true" className={NUM}>{newNo}</span>
            <span aria-hidden="true" className={cn("w-4 shrink-0 select-none text-center", line.diff && SIGN_TONE[line.diff])}>{line.diff ? SIGN[line.diff] : ""}</span>
            <span className="whitespace-pre pr-3">
              {line.diff && <span className="sr-only">{SR_PREFIX[line.diff]}</span>}
              <Tokens line={line} strike={line.diff === "remove"} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Cell({ side, row }: { side: "before" | "after"; row?: Row }) {
  const diff = row?.line.diff;
  return (
    <div data-split-cell={side} data-diff={diff} className={cn("flex min-w-0 leading-5", side === "after" && "hz-hairline-l", row ? diff && TINT[diff] : "bg-hz-panel")}>
      <span aria-hidden="true" className={NUM}>{side === "before" ? row?.oldNo : row?.newNo}</span>
      {row && (
        <span className="min-w-0 flex-1 whitespace-pre-wrap break-words pr-3">
          {diff && <span className="sr-only">{SR_PREFIX[diff]}</span>}
          <Tokens line={row.line} strike={diff === "remove"} />
        </span>
      )}
    </div>
  );
}

function Split({ rows }: { rows: Row[] }) {
  return (
    <div className="py-1 font-hz-mono text-hz-sm">
      {toSplit(rows).map((r, i) => (
        <div key={i} data-split-row="" className="grid grid-cols-2">
          <Cell side="before" row={r.before} />
          <Cell side="after" row={r.after} />
        </div>
      ))}
    </div>
  );
}

function Receipt({ status, hunk, receiptKey }: { status: Decision; hunk: DiffHunk; receiptKey: string }) {
  const accepted = status === "accepted";
  return (
    <div
      tabIndex={-1}
      data-receipt-key={receiptKey}
      data-hunk-status={status}
      className={cn(
        "flex h-8 items-center gap-2 px-3 text-hz-sm outline-none hz-focus-ring",
        accepted ? "bg-hz-success-tint text-hz-success-fg" : "text-hz-fg-subtle line-through",
      )}
    >
      {accepted ? <Icons.Check aria-hidden="true" className="size-3.5 shrink-0" /> : <Icons.Close aria-hidden="true" className="size-3.5 shrink-0" />}
      <span className="font-medium">{accepted ? "Accepted" : "Rejected"}</span>
      <code className="min-w-0 flex-1 truncate font-hz-mono text-hz-xs">{hunk.header}</code>
    </div>
  );
}

function HunkView({ hunk, status, view, path, receiptKey, onDecide }: { hunk: DiffHunk; path: string; status: "pending" | Decision; view: View; receiptKey: string; onDecide: (d: Decision) => void }) {
  if (status !== "pending") return <Receipt status={status} hunk={hunk} receiptKey={receiptKey} />;
  const rows = numbered(hunk);
  return (
    <div data-hunk={hunk.id} className="group/hunk relative">
      <div className="flex h-7 items-center bg-hz-hover-2 px-3">
        <code className="min-w-0 flex-1 truncate font-hz-mono text-hz-xs text-hz-fg-muted">{hunk.header}</code>
      </div>
      <div className="absolute right-2 top-0.5 z-10 flex gap-1 opacity-0 hz-transition group-hover/hunk:opacity-100 group-focus-within/hunk:opacity-100">
        <Button size="sm" aria-label="Reject hunk" leading={<Icons.Close aria-hidden="true" className={TONE_FG.danger} />} onClick={() => onDecide("rejected")}><span aria-hidden="true">Reject</span></Button>
        <Button size="sm" aria-label="Accept hunk" leading={<Icons.Check aria-hidden="true" className={TONE_FG.success} />} onClick={() => onDecide("accepted")}><span aria-hidden="true">Accept</span></Button>
      </div>
      {view === "split" ? <Split rows={rows} /> : <Unified rows={rows} label={`Changes in ${path}, ${hunk.header}`} />}
    </div>
  );
}

/**
 * A review surface for a multi-file change: file cards of hunks, each with Accept and Reject (shown on hover and whenever
 * focus is inside), unified or split. A decided hunk collapses to a one-line receipt and takes focus.
 *
 * @example
 * ```tsx
 * const line = (text: string, diff?: "add" | "remove"): CodeLine => ({ ...highlight(text, "kotlin")[0], diff });
 *
 * const FILES: DiffFile[] = [
 *   { path: "billing/RateTable.kt", kind: "kotlin", added: 1, removed: 1, hunks: [
 *     { id: "h1", header: "@@ -6,3 +6,3 @@ fun lookup", lines: [
 *       line("    fun lookup(currency: Currency): Rate? {"),
 *       line("        return cache[currency]", "remove"),
 *       line("        return cache[currency] ?: source.fetch(currency)", "add"),
 *       line("    }"),
 *     ] },
 *   ] },
 * ];
 *
 * <DiffReview files={FILES} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/diff-review.md}
 */
export function DiffReview(props: DiffReviewProps) {
  const demo = isDemo(props, ["view", "defaultView"]);
  const { files = demo ? DEMO_DIFF : [], view: viewProp, defaultView = "unified", onViewChange, onHunkDecision, onAcceptAll, onRejectAll, className, ref } = props;
  const [view, setView] = useControllable<View>({ value: viewProp, defaultValue: defaultView, onChange: onViewChange });
  const [local, setLocal] = useState<Record<string, Decision>>({});
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const refocus = useRef<string | null>(null);
  const added = files.reduce((n, f) => n + f.added, 0);
  const removed = files.reduce((n, f) => n + f.removed, 0);

  // The decided hunk's buttons unmount; focus lands on its receipt instead of dropping to the page.
  useEffect(() => {
    if (refocus.current === null) return;
    const el = root.current?.querySelector<HTMLElement>(`[data-receipt-key="${CSS.escape(refocus.current)}"]`);
    refocus.current = null;
    el?.focus();
  });

  const decide = (fi: number, h: DiffHunk, d: Decision) => {
    const key = `${fi}:${h.id}`;
    setLocal((s) => ({ ...s, [key]: d }));
    refocus.current = root.current?.contains(document.activeElement) ? key : null;
    setAnnounce(`Hunk ${d}`);
    onHunkDecision?.(fi, h.id, d);
  };

  const pending = files.flatMap((f, fi) => f.hunks.filter((h) => (h.status ?? local[`${fi}:${h.id}`] ?? "pending") === "pending").map((h) => ({ fi, h })));
  const decideAll = (d: Decision, host?: () => void) => {
    if (host) { host(); return; }
    const keys = Object.fromEntries(pending.map(({ fi, h }) => [`${fi}:${h.id}`, d]));
    setLocal((s) => ({ ...s, ...keys }));
    setAnnounce(`${pending.length} ${pending.length === 1 ? "hunk" : "hunks"} ${d}`);
    if (pending.length > 0 && root.current?.contains(document.activeElement)) refocus.current = `${pending[0].fi}:${pending[0].h.id}`;
    for (const { fi, h } of pending) onHunkDecision?.(fi, h.id, d);
  };

  // Opt-in for an agent bridge (include "DiffReview"), read-only: an agent reads the hunks, a person decides them.
  useAgentNode(() => ({
    kind: "DiffReview", element: root, label: "Diff review", state: { pending: pending.length },
    items: files.flatMap((f, fi) => f.hunks.map((h) => ({ value: `${fi}:${h.id}`, label: `${f.path} ${h.header}` }))),
  }));

  return (
    <div ref={setRefs(root, ref)} data-hz-agent-owner="DiffReview" role="group" aria-label="Diff review" className={cn("flex min-w-0 flex-col gap-3 font-hz-sans", className)}>
      <span role="status" className="sr-only">{announce}</span>
      <div className="hz-tray flex flex-wrap items-center gap-3 rounded-hz-card py-2 pl-3.5 pr-2">
        <span className="flex min-w-0 flex-1 items-baseline gap-2 text-hz-base text-hz-fg">
          <span>{files.length} {files.length === 1 ? "file" : "files"} changed</span>
          <span className={cn("hz-tabular", TONE_FG.success)}>+{added}</span>
          <span className={cn("hz-tabular", TONE_FG.danger)}>−{removed}</span>
        </span>
        <SegmentedControl
          aria-label="Diff view"
          size="sm"
          value={view}
          onValueChange={(v) => setView(v as View)}
          options={[{ value: "unified", label: "Unified" }, { value: "split", label: "Split" }]}
        />
        <Button size="sm" disabled={pending.length === 0} onClick={() => decideAll("rejected", onRejectAll)}>Reject all</Button>
        <Button size="sm" variant="ai" disabled={pending.length === 0} onClick={() => decideAll("accepted", onAcceptAll)} leading={<Icons.Check aria-hidden="true" />}>Accept all</Button>
      </div>
      {files.map((f, fi) => (
        <div key={f.path} className="overflow-hidden rounded-hz-card bg-hz-surface shadow-hz-1">
          <Collapsible
            defaultOpen
            title={
              <span className="flex min-w-0 items-center gap-2">
                <FileIcon kind={f.kind ?? fileKindFromName(f.path)} />
                <span className="truncate font-hz-mono text-hz-sm">{f.path}</span>
              </span>
            }
            meta={
              <span className="flex gap-2 hz-tabular">
                <span className={TONE_FG.success}>+{f.added}</span>
                <span className={TONE_FG.danger}>−{f.removed}</span>
              </span>
            }
          >
            <div className="flex flex-col">
              {f.hunks.map((h) => {
                const key = `${fi}:${h.id}`;
                const status = h.status ?? local[key] ?? "pending";
                return (
                  <div key={h.id} className="hz-hairline-t">
                    <HunkView
                      hunk={h}
                      status={status}
                      view={view}
                      path={f.path}
                      receiptKey={key}
                      onDecide={(d) => decide(fi, h, d)}
                    />
                  </div>
                );
              })}
            </div>
          </Collapsible>
        </div>
      ))}
    </div>
  );
}
