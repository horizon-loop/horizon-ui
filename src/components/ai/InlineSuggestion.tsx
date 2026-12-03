import { useState } from "react";
import type { KeyboardEvent, Ref } from "react";
import { cn } from "../../lib/cn";
import { isComposing } from "../../lib/ime";
import { SYNTAX_CLASS } from "../../lib/highlight";
import type { CodeLine } from "../../lib/highlight";
import { toAriaKeyshortcuts } from "../../lib/keyshortcuts";
import { OWNS_ESCAPE_ATTR } from "../../lib/ownsEscape";
import { Kbd } from "../foundations/Kbd";
import { DEMO_INLINE_BEFORE, DEMO_INLINE_SUGGESTION } from "./fixtures";
import { isDemo } from "../../lib/demo";

export interface InlineSuggestionProps {
  /** Code above the cursor. */
  before?: CodeLine[];
  /** The suggested lines, shown ghosted until accepted. */
  suggestion?: CodeLine[];
  onAccept?: () => void;
  onReject?: () => void;
  /** Called on Option+Down when there is more than one suggestion; the host swaps `suggestion` and `index`. */
  onNext?: () => void;
  /** 1-based position among the alternatives. */
  index?: number;
  total?: number;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

type State = "pending" | "accepted" | "dismissed";

const NEXT_KEYS = toAriaKeyshortcuts("⌥↓");

/**
 * A code excerpt with a ghosted AI suggestion. While the suggestion is pending the group owns Tab (accept), Escape
 * (dismiss) and Option+Down (next); once it is accepted or dismissed it owns nothing, so Tab and Escape behave natively again.
 *
 * @example
 * ```tsx
 * const noop = () => {};
 *
 * <InlineSuggestion onAccept={noop} onReject={noop} onNext={noop} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/inline-suggestion.md}
 */
export function InlineSuggestion(props: InlineSuggestionProps) {
  const demo = isDemo(props, ["index", "total"]);
  const { before = demo ? DEMO_INLINE_BEFORE : [], suggestion = demo ? DEMO_INLINE_SUGGESTION : [], onAccept, onReject, onNext, index = 1, total = demo ? 3 : 1, className, ref } = props;
  const [state, setState] = useState<State>("pending");
  const [seen, setSeen] = useState(suggestion);
  // A new suggestion (the host moved to the next alternative) is pending again.
  if (seen !== suggestion) { setSeen(suggestion); setState("pending"); }
  const pending = state === "pending";
  const cycles = total > 1;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!pending || isComposing(e)) return;
    const plain = !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey;
    if (e.key === "Tab" && plain) {
      e.preventDefault();
      setState("accepted");
      onAccept?.();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setState("dismissed");
      onReject?.();
    } else if (e.key === "ArrowDown" && e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey && cycles) {
      e.preventDefault();
      onNext?.();
    }
  };

  const shown = state === "dismissed" ? [] : suggestion;
  const rows = [...before.map((line) => ({ line, ghost: false })), ...shown.map((line) => ({ line, ghost: pending }))];

  return (
    <div
      ref={ref}
      role="group"
      aria-label="Inline suggestion"
      tabIndex={0}
      {...(pending ? { [OWNS_ESCAPE_ATTR]: "", "aria-keyshortcuts": ["Tab", toAriaKeyshortcuts("⎋"), ...(cycles ? [NEXT_KEYS] : [])].join(" ") } : {})}
      onKeyDown={onKeyDown}
      className={cn("relative rounded-hz-card pb-3 font-hz-sans hz-focus-ring", className)}
    >
      <span role="status" className="sr-only">{state === "accepted" ? "Suggestion accepted" : state === "dismissed" ? "Suggestion dismissed" : ""}</span>
      <div className={cn("overflow-x-auto rounded-hz-card bg-hz-surface py-2.5 font-hz-mono text-hz-base leading-[21px] shadow-hz-1 hz-scrollbar", pending && "hz-ai-ring")}>
        <div className="w-full min-w-max">
          {rows.map(({ line, ghost }, i) => (
            <div key={i} data-suggestion-line={ghost ? "" : undefined} className={cn("relative flex", ghost && "italic text-hz-fg-subtle")}>
              {ghost && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-hz-ai" />}
              <span aria-hidden="true" className="w-10 shrink-0 select-none pr-3 text-right text-hz-xs text-hz-fg-subtle hz-tabular">{i + 1}</span>
              <span className="whitespace-pre pr-4">
                {line.tokens.length === 0
                  ? " "
                  : line.tokens.map((t, ti) => <span key={ti} className={ghost ? undefined : SYNTAX_CLASS[t.kind ?? "plain"]}>{t.text}</span>)}
              </span>
            </div>
          ))}
        </div>
      </div>
      {pending && (
        <div aria-hidden="true" className="hz-animate-pop-in hz-tray absolute bottom-0 right-3 flex h-6 items-center gap-2 rounded-full px-2.5 text-hz-xs text-hz-fg-muted">
          <span className="flex items-center gap-1"><Kbd keys={["Tab"]} />accept</span>
          <span className="flex items-center gap-1"><Kbd keys={["Esc"]} />dismiss</span>
          {cycles && <span className="flex items-center gap-1"><Kbd keys={["⌥", "↓"]} />next ({index}/{total})</span>}
        </div>
      )}
    </div>
  );
}
