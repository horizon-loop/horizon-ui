import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { highlight, SYNTAX_CLASS } from "../../lib/highlight";
import type { CodeLine, Language } from "../../lib/highlight";
import { TONE_FG, TONE_TINT } from "../../lib/tone";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { Button } from "../actions/Button";
import { DEMO_FINDINGS } from "./fixtures";
import { InlineText, ReplyField, ThreadMessages } from "./thread";
import type { ThreadReply } from "./thread";
import { isDemo } from "../../lib/demo";

export type FindingSeverity = "blocker" | "major" | "minor" | "nit";
export type FindingStatus = "open" | "applying" | "resolved" | "dismissed";
export interface Finding {
  id: string;
  severity: FindingSeverity;
  title: string;
  /** Path of the file, e.g. "src/payments/retry.ts". */
  file: string;
  /** First flagged line. */
  line: number;
  /** Last flagged line, when the finding spans several. */
  endLine?: number;
  /** Who found it: "Found by Reviewer". */
  reviewer?: string;
  /** The kind of problem: "correctness", "security", "style". */
  category?: string;
  /** Source around the flagged lines; its first line is `codeStart`. */
  code?: string;
  /** Line number of the first line of `code`. Defaults to `line`. */
  codeStart?: number;
  /** Why it is a problem and what to do; `inline code` in backticks. */
  reasoning?: string;
  /** The suggested fix as unified diff lines, each starting with "+", "-" or a space. Shows Apply fix. */
  fix?: string[];
  /** Line number of the fix's first line, on both sides. Defaults to `codeStart`. */
  fixStart?: number;
  /** The finding's state; `applying` shows Apply fix busy. The user's Apply fix, Dismiss and Reopen show at once and hold until this changes. */
  status?: FindingStatus;
  /** Shown on a resolved or dismissed finding, e.g. "Fixed in 3f2c1a9". */
  resolution?: string;
  replies?: ThreadReply[];
}
export interface ReviewFindingProps {
  /** Every finding of the review; the active one opens as a card and the rest collapse into a list under it. */
  findings?: Finding[];
  /** Id of the open finding. Controlled when set; defaults to the first unresolved finding. */
  active?: string;
  defaultActive?: string;
  onActiveChange?: (id: string) => void;
  onApplyFix?: (id: string) => void;
  /** Called with each reply; the reply shows at once and stays until `replies` changes. */
  onReply?: (id: string, text: string) => void;
  onDismiss?: (id: string) => void;
  onReopen?: (id: string) => void;
  /** A note beside the actions, e.g. what Apply fix does. */
  applyHint?: string;
  disabled?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/* Literal maps only: Tailwind must see every class spelled out. */
const SEVERITY: Record<FindingSeverity, { label: string; badge: string; icon: ReactNode; line: string }> = {
  blocker: { label: "Blocker", badge: "bg-hz-danger text-hz-on-fill", icon: <Icons.Error />, line: "bg-hz-danger/11" },
  major: { label: "Major", badge: TONE_TINT.warning, icon: <Icons.Warning />, line: "bg-hz-warning/12" },
  minor: { label: "Minor", badge: TONE_TINT.info, icon: <Icons.Info />, line: "bg-hz-info/11" },
  nit: { label: "Nit", badge: TONE_TINT.neutral, icon: <Icons.Minus />, line: "bg-hz-hover-2" },
};
const EXT_LANGUAGE: Record<string, Language> = {
  ts: "typescript", mts: "typescript", cts: "typescript", tsx: "tsx", js: "javascript", mjs: "javascript", jsx: "javascript", kt: "kotlin", kts: "kotlin",
  go: "go", rs: "rust", py: "python", json: "json", sh: "bash", bash: "bash", zsh: "bash",
};
const NARROW_HIDE = "@max-[32rem]:hidden";
const BLOCK = "overflow-hidden rounded-hz-card bg-hz-inset ring-1 ring-hz-line-soft";
const BLOCK_HEAD = "flex h-8 items-center gap-2 bg-hz-panel pl-3 pr-1.5 shadow-[inset_0_-1px_0_var(--color-hz-line-soft)]";
/* Code bodies: 12/20 mono, 11/18 with a fade at the right edge in a narrow column (it scrolls sideways). */
const BODY = "overflow-x-auto py-1.5 font-hz-mono text-hz-sm leading-5 hz-scrollbar hz-focus-ring @max-[32rem]:text-hz-xs @max-[32rem]:leading-[18px] @max-[32rem]:[mask-image:linear-gradient(90deg,#000_85%,transparent)]";
const NUM = "shrink-0 select-none text-right text-hz-xs text-hz-fg-subtle hz-tabular";
const ROUND_ICON = "w-hz-control-sm px-0";

const baseName = (path: string) => path.slice(path.lastIndexOf("/") + 1);
const languageOf = (path: string): Language => EXT_LANGUAGE[path.slice(path.lastIndexOf(".") + 1).toLowerCase()] ?? "plain";
const span = (f: Finding) => (f.endLine && f.endLine !== f.line ? `${f.line}–${f.endLine}` : `${f.line}`);
const settled = (s: FindingStatus) => s === "resolved" || s === "dismissed";

function Tokens({ line, strike }: { line: CodeLine; strike?: boolean }) {
  if (!line.tokens.length) return <> </>;
  let indent = strike ? (/^\s*/.exec(line.tokens.map((t) => t.text).join(""))?.[0].length ?? 0) : 0;
  return (
    <>
      {line.tokens.map((t, i) => {
        const lead = Math.min(indent, t.text.length);
        indent -= lead;
        return (
          <span key={i} className={SYNTAX_CLASS[t.kind ?? "plain"]}>
            {lead > 0 && t.text.slice(0, lead)}
            {lead < t.text.length && (strike ? <span className="line-through decoration-hz-danger/60">{t.text.slice(lead)}</span> : t.text.slice(lead))}
          </span>
        );
      })}
    </>
  );
}

function SeverityBadge({ severity, className }: { severity: FindingSeverity; className?: string }) {
  const s = SEVERITY[severity];
  return (
    <span className={cn("inline-flex h-[18px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-[7px] text-hz-xs font-medium [&_svg]:size-[11px]", s.badge, className)}>
      <span aria-hidden="true" className="flex">{s.icon}</span>{s.label}
    </span>
  );
}

function Location({ finding, className }: { finding: Finding; className?: string }) {
  return (
    <span className={cn("inline-flex h-[22px] max-w-full items-center gap-[5px] whitespace-nowrap rounded-hz-chip bg-hz-hover-2 px-2 font-hz-mono text-hz-sm text-hz-accent-fg", className)}>
      <Icons.FileCode aria-hidden="true" className="size-3 shrink-0" />
      <span className="truncate">{finding.file}:{span(finding)}</span>
    </span>
  );
}

function Excerpt({ finding }: { finding: Finding }) {
  const start = finding.codeStart ?? finding.line;
  const lines = highlight(finding.code ?? "", languageOf(finding.file));
  const end = finding.endLine ?? finding.line;
  const lang = languageOf(finding.file);
  return (
    <div className={BLOCK}>
      <div className={BLOCK_HEAD}>
        <Icons.FileCode aria-hidden="true" className="size-3.5 shrink-0 text-hz-fg-muted" />
        <span className="min-w-0 truncate text-hz-sm font-medium text-hz-fg">{baseName(finding.file)}</span>
        {lang !== "plain" && <span className="hz-caps text-hz-xs text-hz-fg-subtle">{baseName(finding.file).split(".").pop()}</span>}
        <span className="flex-1" />
        <span className="text-hz-xs text-hz-fg-subtle">lines {start}–{start + lines.length - 1}</span>
      </div>
      <div tabIndex={0} role="region" aria-label={`${baseName(finding.file)}, lines ${start} to ${start + lines.length - 1}`} className={BODY}>
        <div className="w-full min-w-max">
          {lines.map((l, i) => {
            const n = start + i;
            const flagged = n >= finding.line && n <= end;
            return (
              <div key={i} data-flagged={flagged ? "" : undefined} className={cn("flex whitespace-pre", flagged && SEVERITY[finding.severity].line)}>
                <span aria-hidden="true" className={cn(NUM, "w-10 pr-3 @max-[32rem]:w-[30px] @max-[32rem]:pr-2")}>{n}</span>
                <span className="pr-3">{flagged && <span className="sr-only">Flagged: </span>}<Tokens line={l} /></span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface FixRow { line: CodeLine; sign?: "+" | "-"; oldNo?: number; newNo?: number }

function Fix({ finding, onCopy, copied }: { finding: Finding; onCopy: (text: string) => void; copied: boolean }) {
  const lang = languageOf(finding.file);
  let o = finding.fixStart ?? finding.codeStart ?? finding.line;
  let n = o;
  const rows: FixRow[] = (finding.fix ?? []).map((raw) => {
    const sign = raw[0] === "+" || raw[0] === "-" ? raw[0] : undefined;
    const text = sign || raw[0] === " " ? raw.slice(1) : raw;
    const line = highlight(text, lang)[0] ?? { tokens: [] };
    if (sign === "+") return { line, sign, newNo: n++ };
    if (sign === "-") return { line, sign, oldNo: o++ };
    return { line, oldNo: o++, newNo: n++ };
  });
  const added = rows.filter((r) => r.sign === "+").length;
  const removed = rows.filter((r) => r.sign === "-").length;
  const after = rows.filter((r) => r.sign !== "-").map((r) => r.line.tokens.map((t) => t.text).join("")).join("\n");
  return (
    <div className={BLOCK}>
      <div className={BLOCK_HEAD}>
        <Icons.Wand aria-hidden="true" className="size-3.5 shrink-0 text-hz-ai-2" />
        <span className="text-hz-sm font-medium text-hz-fg">Suggested fix</span>
        <span className="font-hz-mono text-hz-xs">
          <span className={cn("font-medium", TONE_FG.success)}>+{added}</span> <span className={cn("font-medium", TONE_FG.danger)}>−{removed}</span>
        </span>
        <span className="flex-1" />
        <Button
          size="sm" variant="ghost" aria-label={copied ? "Copied" : "Copy fix"} onClick={() => onCopy(after)} className={ROUND_ICON}
          leading={copied ? <Icons.Check aria-hidden="true" className={TONE_FG.success} /> : <Icons.Copy aria-hidden="true" />}
        />
      </div>
      <div tabIndex={0} role="region" aria-label="Suggested fix" className={BODY}>
        <div className="w-full min-w-max">
          {rows.map((r, i) => (
            <div key={i} data-diff={r.sign === "+" ? "add" : r.sign === "-" ? "remove" : undefined} className={cn("flex whitespace-pre", r.sign === "+" && "bg-hz-success-tint", r.sign === "-" && "bg-hz-danger-tint")}>
              <span aria-hidden="true" className={cn(NUM, "w-[34px] pr-2 @max-[32rem]:w-[30px]")}>{r.oldNo}</span>
              <span aria-hidden="true" className={cn(NUM, "w-[34px] pr-2 @max-[32rem]:w-[30px]")}>{r.newNo}</span>
              <span aria-hidden="true" className={cn("w-4 shrink-0 select-none text-center", r.sign === "+" && TONE_FG.success, r.sign === "-" && TONE_FG.danger)}>{r.sign === "-" ? "−" : r.sign}</span>
              <span className="pr-3">
                {r.sign && <span className="sr-only">{r.sign === "+" ? "Added: " : "Removed: "}</span>}
                <Tokens line={r.line} strike={r.sign === "-"} />
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** A resolved or dismissed finding: its icon, its title struck through, how it ended, and Reopen. */
function Settled({ finding, status, onReopen, disabled, stacked }: { finding: Finding; status: FindingStatus; onReopen: () => void; disabled?: boolean; stacked?: boolean }) {
  const note = finding.resolution ?? (status === "dismissed" ? "Dismissed" : "Resolved");
  return (
    <>
      {status === "dismissed"
        ? <Icons.Ban aria-hidden="true" className="mx-7 size-4 shrink-0 text-hz-fg-subtle @max-[32rem]:mx-0" />
        : <Icons.Success aria-hidden="true" className="mx-7 size-4 shrink-0 text-hz-success @max-[32rem]:mx-0" />}
      <span className={cn("flex min-w-0 flex-1", stacked ? "flex-col" : "items-center gap-2.5 @max-[32rem]:flex-col @max-[32rem]:items-start @max-[32rem]:gap-0")}>
        <s className="min-w-0 max-w-full flex-1 truncate text-hz-sm text-hz-fg-muted decoration-hz-fg-subtle">
          <span className="sr-only">{status === "dismissed" ? "Dismissed: " : "Resolved: "}</span>{finding.title}
        </s>
        <span className="shrink-0 text-hz-xs text-hz-fg-subtle">{note}</span>
      </span>
      <Button size="sm" variant="ghost" disabled={disabled} onClick={onReopen} aria-label={`Reopen: ${finding.title}`}><span aria-hidden="true">Reopen</span></Button>
    </>
  );
}

/**
 * One code review finding, ready to act on: severity, title and file:line, the excerpt with the flagged lines tinted, the
 * reasoning, the suggested fix as a diff, Apply fix / Reply / Dismiss, and the replies. The review's other findings collapse
 * into a list under it; choosing one opens it in the card. A resolved or dismissed finding collapses, struck through, with
 * Reopen. In the reply field Enter sends and Escape closes it.
 *
 * @example
 * ```tsx
 * const noop = () => {};
 *
 * <ReviewFinding onApplyFix={noop} onReply={noop} onDismiss={noop} onReopen={noop} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/review-finding.md}
 */
export function ReviewFinding(props: ReviewFindingProps) {
  const demo = isDemo(props, ["applyHint"]);
  const {
    findings = demo ? DEMO_FINDINGS : [],
    active: activeProp, defaultActive, onActiveChange,
    onApplyFix, onReply, onDismiss, onReopen,
    applyHint = demo ? "Apply commits the fix to this branch" : undefined,
    disabled = false,
    className, ref,
  } = props;
  const uid = useId();
  // The user's Apply, Dismiss and Reopen show at once and hold until the finding's `status` changes (the host took them in).
  const [local, setLocal] = useState<Record<string, { base?: FindingStatus; status: FindingStatus }>>({});
  const statusOf = (f: Finding): FindingStatus => (local[f.id] && local[f.id].base === f.status ? local[f.id].status : f.status ?? "open");
  const first = findings.find((f) => !settled(statusOf(f))) ?? findings[0];
  const [active, setActive] = useControllable<string>({ value: activeProp, defaultValue: defaultActive ?? first?.id ?? "", onChange: onActiveChange });
  const [replying, setReplying] = useState(false);
  // A reply shows at once; it stays until the finding's `replies` change (the host took it in).
  const [echo, setEcho] = useState<Record<string, { base?: ThreadReply[]; replies: ThreadReply[] }>>({});
  const [copied, setCopied] = useState(false);
  const [announce, setAnnounce] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const card = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  useEffect(() => {
    if (refocus.current) { refocus.current = false; card.current?.focus(); }
  });

  const f = findings.find((x) => x.id === active) ?? first;
  if (!f) return null;
  const status = statusOf(f);
  const others = findings.filter((x) => x.id !== f.id);
  const otherFiles = new Set(others.map((x) => baseName(x.file)));
  const closed = others.filter((x) => settled(statusOf(x))).length;
  const shownReplies = [...(f.replies ?? []), ...(echo[f.id] && echo[f.id].base === f.replies ? echo[f.id].replies : [])];

  const set = (id: string, s: FindingStatus, text: string) => {
    setLocal((m) => ({ ...m, [id]: { base: findings.find((x) => x.id === id)?.status, status: s } }));
    setAnnounce(text);
    refocus.current = !!card.current?.contains(document.activeElement);
  };
  const apply = () => { set(f.id, "resolved", "Fix applied"); onApplyFix?.(f.id); };
  const dismiss = () => { setReplying(false); set(f.id, "dismissed", "Finding dismissed"); onDismiss?.(f.id); };
  const reopen = (id: string) => { set(id, "open", "Finding reopened"); onReopen?.(id); };
  const reply = (text: string) => {
    const e = echo[f.id];
    const kept = e && e.base === f.replies ? e.replies : [];
    setEcho((m) => ({ ...m, [f.id]: { base: f.replies, replies: [...kept, { author: "You", text }] } }));
    onReply?.(f.id, text);
  };
  const open = (id: string) => { setReplying(false); setActive(id); refocus.current = true; };
  const copy = (text: string) => {
    const write = navigator.clipboard?.writeText(text);
    if (!write) return;
    write.then(() => {
      setCopied(true);
      setAnnounce("Copied");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1500);
    }, () => {});
  };
  const busy = disabled || status === "applying";
  const found = [f.reviewer && `Found by ${f.reviewer}`, f.category].filter(Boolean).join(" · ");
  const titleId = `${uid}-title`;

  return (
    <div ref={ref} role="group" aria-label="Review findings" className={cn("@container flex min-w-0 flex-col gap-3 font-hz-sans", className)}>
      <span role="status" className="sr-only">{announce}</span>
      {settled(status) ? (
        <div ref={card} tabIndex={-1} data-finding-id={f.id} data-status={status} className="flex min-h-12 items-center gap-2.5 rounded-hz-card bg-hz-surface py-2 pl-4 pr-3 shadow-hz-1 ring-1 ring-hz-line-soft outline-none @max-[32rem]:pl-3.5">
          <SeverityBadge severity={f.severity} />
          <Settled finding={f} status={status} onReopen={() => reopen(f.id)} disabled={disabled} />
        </div>
      ) : (
        <div
          ref={card} tabIndex={-1} role="article" aria-labelledby={titleId} data-finding-id={f.id} data-status={status}
          className="flex flex-col gap-3 rounded-hz-card bg-hz-surface p-4 shadow-hz-1 ring-1 ring-hz-line-soft outline-none @max-[32rem]:p-3.5"
        >
          <div className="flex items-start gap-2.5">
            <span className="mt-px flex"><SeverityBadge severity={f.severity} /></span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <h3 id={titleId} className="text-hz-md font-semibold text-hz-fg">{f.title}</h3>
              {found && <span className="text-hz-xs text-hz-fg-subtle">{found}</span>}
            </div>
            <Location finding={f} className={cn("max-w-[45%]", NARROW_HIDE)} />
          </div>
          <Location finding={f} className="hidden self-start @max-[32rem]:inline-flex" />
          {f.code && <Excerpt finding={f} />}
          {f.reasoning && <p className="text-hz-base leading-[19px] text-hz-fg"><InlineText text={f.reasoning} /></p>}
          {f.fix && f.fix.length > 0 && <Fix finding={f} onCopy={copy} copied={copied} />}
          <div className="flex items-center gap-2 @max-[32rem]:[&>button]:h-hz-control-lg @max-[32rem]:[&>button]:flex-1 @max-[32rem]:[&>button]:text-hz-base">
            {f.fix && f.fix.length > 0 && (
              <Button size="sm" variant="primary" loading={status === "applying"} disabled={disabled} onClick={apply} leading={<Icons.Check aria-hidden="true" />}>Apply fix</Button>
            )}
            <Button size="sm" variant="secondary" disabled={busy} aria-expanded={replying} onClick={() => setReplying(true)} leading={<Icons.Reply aria-hidden="true" />}>Reply</Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={dismiss} leading={<Icons.Close aria-hidden="true" />}>Dismiss</Button>
            {applyHint && <span className={cn("min-w-0 flex-1 truncate text-right text-hz-xs text-hz-fg-subtle", NARROW_HIDE)}>{applyHint}</span>}
          </div>
          {(shownReplies.length > 0 || replying) && (
            <div className="flex flex-col gap-2.5 pt-3 hz-hairline-t">
              {shownReplies.length > 0 && <ThreadMessages replies={shownReplies} />}
              {replying && (
                <ReplyField
                  autoFocus placeholder="Reply to the reviewer…" label={`Reply to: ${f.title}`} disabled={disabled}
                  onSend={reply} onCancel={() => { setReplying(false); refocus.current = true; }}
                />
              )}
            </div>
          )}
        </div>
      )}
      {others.length > 0 && (
        <div className="flex flex-col rounded-hz-card bg-hz-surface py-1 shadow-hz-1 ring-1 ring-hz-line-soft">
          <div className="flex items-center gap-2 px-4 py-2 @max-[32rem]:px-3.5">
            <span className="min-w-0 flex-1 truncate text-hz-sm font-semibold text-hz-fg">
              {others.length} more {others.length === 1 ? "finding" : "findings"}{otherFiles.size === 1 ? ` in ${[...otherFiles][0]}` : ""}
            </span>
            {closed > 0 && <span className="shrink-0 text-hz-xs text-hz-fg-subtle">{closed} resolved</span>}
          </div>
          <ul aria-label="Other findings" className="flex flex-col">
            {others.map((x) => {
              const s = statusOf(x);
              return (
                <li key={x.id} data-finding-id={x.id} data-status={s} className="relative flex min-h-10 items-center gap-2.5 pl-4 pr-3 shadow-[inset_0_1px_0_var(--color-hz-line-soft)] @max-[32rem]:pl-3.5">
                  {settled(s) ? (
                    <Settled finding={x} status={s} onReopen={() => reopen(x.id)} disabled={disabled} />
                  ) : (
                    <>
                      <button
                        type="button" onClick={() => open(x.id)} aria-label={`${SEVERITY[x.severity].label}: ${x.title}, ${baseName(x.file)}:${span(x)}`}
                        className="absolute inset-0 rounded-hz-control hz-transition hover:bg-hz-hover hz-focus-ring"
                      />
                      <span className="pointer-events-none relative flex shrink-0"><SeverityBadge severity={x.severity} className="w-[72px] justify-center @max-[32rem]:w-auto" /></span>
                      <span className="pointer-events-none relative min-w-0 flex-1 truncate text-hz-sm text-hz-fg">{x.title}</span>
                      <span className={cn("pointer-events-none relative shrink-0 font-hz-mono text-hz-xs text-hz-fg-subtle", NARROW_HIDE)}>{baseName(x.file)}:{x.line}</span>
                      <Icons.ChevronDown aria-hidden="true" className="pointer-events-none relative size-3.5 shrink-0 text-hz-fg-subtle" />
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
