import { useRef } from "react";
import type { KeyboardEvent, Ref } from "react";
import { cn } from "../../lib/cn";
import { setRefs } from "../../lib/setRefs";
import { AGENT_STATE_TEXT } from "../../lib/stepStatus";
import { useControllable } from "../../lib/useControllable";
import { useGlide } from "../../lib/useGlide";
import { useRoving } from "../../lib/useRoving";
import * as Icons from "../../icons/index";
import { IconButton } from "../actions/IconButton";
import { StatusDot } from "../data/StatusDot";
import type { StatusDotProps } from "../data/StatusDot";
import type { AgentState } from "./AgentStatus";
import { DEMO_SESSIONS } from "./fixtures";
import type { SessionItem } from "./types";
import { isDemo } from "../../lib/demo";

export interface SessionListProps {
  sessions?: SessionItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  onNew?: () => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/* Literal maps only: Tailwind must see every class spelled out. */
const DOT: Record<AgentState, NonNullable<StatusDotProps["status"]>> = {
  idle: "idle", thinking: "ai", acting: "ai", waiting: "warning", error: "error", done: "success",
};

/** Sessions of an agent: a raised highlight glides between rows (TrackList pattern); roving focus, Enter or click selects.
 *
 * @example
 * ```tsx
 * const SESSIONS = [
 *   { id: "s1", title: "Move InvoiceService onto RateTable", status: "acting" as const, updated: "now", branch: "rate-table-refactor", changes: { added: 42, removed: 31 } },
 *   { id: "s2", title: "Approve the ledger export change", status: "waiting" as const, updated: "2m", branch: "ledger-export", changes: { added: 8, removed: 2 }, unread: true },
 *   { id: "s3", title: "Fix flaky currency rounding test", status: "error" as const, updated: "14m", branch: "fix-rounding-test", changes: { added: 3, removed: 3 } },
 *   { id: "s4", title: "Document the RateTable cache", status: "done" as const, updated: "1h", branch: "docs-rate-table", changes: { added: 64, removed: 0 } },
 *   { id: "s5", title: "Rename MissingRateException", status: "done" as const, updated: "3h", changes: { added: 12, removed: 12 } },
 * ];
 *
 * <SessionList sessions={SESSIONS} defaultValue="s1" onNew={() => {}} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/session-list.md}
 */
export function SessionList(props: SessionListProps) {
  const demo = isDemo(props);
  const { sessions = demo ? DEMO_SESSIONS : [], value, defaultValue, onValueChange, onNew, className, ref } = props;
  const [sel, setSel] = useControllable<string | undefined>({ value, defaultValue, onChange: (v) => v !== undefined && onValueChange?.(v) });
  const listRef = useRef<HTMLDivElement>(null);
  const glide = useGlide(listRef, { selector: "[role=option]" });
  const roving = useRoving({ ids: sessions.map((s) => s.id), containerRef: listRef, attr: "data-item-id", selectedId: sel });

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (roving.onKeyDown(e)) return;
    if (e.key !== "Enter" && e.key !== " ") return;
    const id = roving.currentId(e);
    if (id === undefined) return;
    e.preventDefault();
    setSel(id);
  };

  return (
    <div ref={ref} className={cn("flex min-w-0 flex-col gap-1 font-hz-sans", className)}>
      <div className="flex h-9 items-center justify-between pl-2.5 pr-1">
        <h3 className="text-hz-base font-medium text-hz-fg">Sessions</h3>
        <IconButton size="sm" variant="secondary" label="New session" icon={<Icons.Plus />} onClick={onNew} />
      </div>
      <div ref={setRefs(listRef)} role="listbox" aria-label="Sessions" className="relative flex flex-col" onKeyDown={onKeyDown} {...glide.handlers}>
        <div aria-hidden="true" data-glide-highlight="" style={glide.style} className="z-0 rounded-hz-key bg-hz-key shadow-hz-key" />
        {sessions.map((s) => (
          <div
            key={s.id}
            role="option"
            data-item-id={s.id}
            data-glide-row=""
            aria-selected={sel === s.id}
            tabIndex={s.id === roving.tabId ? 0 : -1}
            className={cn(
              "relative z-10 flex cursor-default select-none flex-col justify-center gap-1 rounded-hz-key px-2.5 py-2 text-hz-base text-hz-fg outline-none hz-focus-ring hz-transition",
              sel === s.id && "bg-hz-selected",
            )}
            onClick={() => { roving.onItemFocus(s.id); setSel(s.id); }}
            onFocus={() => roving.onItemFocus(s.id)}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span aria-hidden="true" className="flex shrink-0"><StatusDot status={DOT[s.status]} /></span>
              <span className={cn("min-w-0 flex-1 truncate", s.unread ? "font-semibold" : "font-normal")}>{s.title}</span>
              <span className="sr-only">{AGENT_STATE_TEXT[s.status]}</span>
              {s.unread && <span className="sr-only">Unread</span>}
              {s.status === "waiting" && <span aria-hidden="true" data-waiting-badge="" className="size-2 shrink-0 rounded-full bg-hz-warning ring-2 ring-hz-surface" />}
              <span className="shrink-0 text-hz-xs text-hz-fg-subtle hz-tabular">{s.updated}</span>
            </span>
            {(s.branch || s.changes) && (
              <span className="flex min-w-0 items-center gap-2 pl-[18px] text-hz-xs">
                {s.branch && (
                  <span className="inline-flex h-4.5 min-w-0 items-center gap-1 rounded-hz-chip bg-hz-hover-2 px-1.5 font-hz-mono text-hz-fg-muted">
                    <Icons.GitBranch aria-hidden="true" className="size-3 shrink-0" />
                    <span className="truncate">{s.branch}</span>
                  </span>
                )}
                {s.changes && (
                  <span className="ml-auto flex shrink-0 gap-1.5 font-hz-mono hz-tabular">
                    <span className="text-hz-success-fg">+{s.changes.added}</span>
                    <span className="text-hz-danger-fg">−{s.changes.removed}</span>
                  </span>
                )}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
