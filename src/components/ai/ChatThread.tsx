import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { setRefs } from "../../lib/setRefs";
import * as Icons from "../../icons/index";
import { Button } from "../actions/Button";
import { ChatMessage } from "./ChatMessage";
import type { ChatMessageData, ChatMessageProps } from "./ChatMessage";
import { DEMO_MESSAGES, DEMO_SUGGESTIONS } from "./fixtures";
import { useMotionReduced } from "../../lib/useMotionReduced";
import { isDemo } from "../../lib/demo";

export interface ChatThreadProps {
  /** Default: a short demo conversation. Pass `[]` for the empty state. */
  messages?: ChatMessageData[];
  /** Suggested prompts in the default empty state (each reported through `onSuggestion`). */
  suggestions?: string[];
  /** Shows an assistant "thinking" placeholder after the last message. */
  typing?: boolean;
  /** Stay at the bottom while content arrives unless the reader scrolled up. Default true. */
  autoScroll?: boolean;
  /** Shown when there are no messages. Default: Apollo hero with suggested prompts. */
  emptyState?: ReactNode;
  /** Called with the text of a suggested prompt in the default empty state. */
  onSuggestion?: (prompt: string) => void;
  onCopy?: ChatMessageProps["onCopy"];
  onRetry?: (id: string) => void;
  onFeedback?: (id: string, v: "up" | "down") => void;
  /** The assistant's display name. Default "Apollo". */
  assistantName?: string;
  /** Content after the messages, inside the scroll viewport but outside the conversation log (a pending permission prompt, a review button). It scrolls with the thread and counts for autoScroll. */
  footer?: ReactNode;
  className?: string;
  /** The scrolling region element. */
  ref?: Ref<HTMLDivElement>;
}

const NEAR_BOTTOM = 24;
const TYPING: ChatMessageData = {
  id: "typing", role: "assistant", streaming: true,
  thinking: { variant: "steps", simulate: false, steps: [{ id: "think", label: "Thinking…", status: "active" }] },
};

function DefaultEmpty({ onSuggestion, name, suggestions }: { onSuggestion?: (prompt: string) => void; name: string; suggestions: string[] }) {
  return (
    <div className="hz-animate-slide-up flex flex-col items-center gap-3 px-6 py-12 text-center">
      <div aria-hidden="true" className="grid size-10 place-items-center rounded-hz-card bg-hz-hover-2 text-hz-fg-muted [&_svg]:size-5"><Icons.Sparkles /></div>
      <div className="text-hz-md font-semibold text-hz-fg">Ask {name}</div>
      <div className="max-w-xs text-hz-base text-hz-fg-muted">Describe a change, ask a question, or hand over a task.</div>
      <div className="mt-2 flex max-w-xl flex-wrap justify-center gap-2">
        {suggestions.map((s) => <Button key={s} size="sm" onClick={() => onSuggestion?.(s)}>{s}</Button>)}
      </div>
    </div>
  );
}

/** A scrolling conversation: messages in a centred column that sticks to the bottom as content arrives.
 *
 * @example
 * ```tsx
 * <ChatThread autoScroll={false} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/chat-thread.md}
 */
export function ChatThread(props: ChatThreadProps) {
  const demo = isDemo(props, ["autoScroll", "typing"]);
  const {
    messages = demo ? DEMO_MESSAGES : [], suggestions = demo ? DEMO_SUGGESTIONS : [], typing, autoScroll = true, emptyState, onSuggestion, onCopy, onRetry, onFeedback, assistantName = "Apollo", footer, className, ref,
  } = props;
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const stuck = useRef(true);
  const flight = useRef(false); // a programmatic smooth scroll is on its way to the bottom
  const [away, setAway] = useState(false);
  const reduced = useMotionReduced();

  const toBottom = useCallback((smooth: boolean) => {
    const el = scroller.current;
    if (!el) return;
    if (smooth && !reduced && typeof el.scrollTo === "function") {
      flight.current = true;
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    } else el.scrollTop = el.scrollHeight;
  }, [reduced]);

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight <= NEAR_BOTTOM;
    if (flight.current) {
      // Mid-flight positions are not the reader scrolling up; the flight ends on arrival or when the reader takes over.
      if (near) flight.current = false;
      else return;
    }
    stuck.current = near;
    setAway(!near);
  };

  // New or changed messages: follow them while the reader is at the bottom.
  useLayoutEffect(() => {
    if (autoScroll && stuck.current) toBottom(false);
  }, [messages, typing, autoScroll, toBottom]);

  // Content can also grow without new props (a trace expands, an image loads).
  useLayoutEffect(() => {
    const el = content.current;
    if (!el || !autoScroll || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => { if (stuck.current) toBottom(false); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [autoScroll, toBottom]);

  const empty = messages.length === 0 && !typing;
  const jump = () => { stuck.current = true; setAway(false); toBottom(true); };
  return (
    <div className={cn("relative flex min-h-0 flex-1 flex-col bg-hz-surface", className)}>
      <div
        ref={setRefs(scroller, ref)}
        role="region"
        aria-label="Conversation"
        tabIndex={0}
        onScroll={onScroll}
        onWheel={() => { flight.current = false; }}
        onTouchStart={() => { flight.current = false; }}
        onPointerDown={() => { flight.current = false; }}
        onKeyDown={() => { flight.current = false; }}
        className="hz-scrollbar min-h-0 flex-1 overflow-y-auto outline-none hz-focus-ring"
      >
        <div ref={content} className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6">
          <div role="log" aria-live="polite" aria-relevant="additions" aria-label="Messages" className="flex flex-col gap-6">
            {empty && (emptyState ?? <DefaultEmpty onSuggestion={onSuggestion} name={assistantName} suggestions={suggestions} />)}
            {messages.map((m) => (
              <ChatMessage key={m.id} message={m} assistantName={assistantName} onCopy={onCopy} onRetry={onRetry && (() => onRetry(m.id))} onFeedback={onFeedback && ((v) => onFeedback(m.id, v))} />
            ))}
            {typing && <ChatMessage message={TYPING} assistantName={assistantName} />}
          </div>
          {footer}
        </div>
      </div>
      {away && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <Button size="sm" leading={<Icons.ArrowDown />} onClick={jump} className="hz-animate-fade-in pointer-events-auto">
            Jump to latest
          </Button>
        </div>
      )}
    </div>
  );
}
