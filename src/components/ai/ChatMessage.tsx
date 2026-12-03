import { useState } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import type { FileKind } from "../../icons/fileTypes";
import { Button } from "../actions/Button";
import { IconButton } from "../actions/IconButton";
import { Avatar } from "../data/Avatar";
import { InlineAlert } from "../feedback/InlineAlert";
import { AttachmentChip } from "./AttachmentChip";
import { DEMO_MESSAGES } from "./fixtures";
import { StreamedAnswer } from "./StreamedAnswer";
import { ThoughtTrace } from "./ThoughtTrace";
import { ToolRunGroup } from "./ToolRun";
import type { ThoughtTraceProps } from "./ThoughtTrace";
import type { ToolRunData } from "./types";
import { isDemo } from "../../lib/demo";

export interface Attachment { id: string; name: string; kind?: FileKind; size?: string; tokens?: number }
export interface ChatMessageData {
  id: string; role: "user" | "assistant" | "system" | "tool";
  /** Markdown for assistant messages; plain text for user messages. */
  content?: string;
  /** The host is still receiving text: caret, tail fade, `aria-busy`. */
  streaming?: boolean;
  /** Assistant only, rendered above the content. */
  thinking?: ThoughtTraceProps;
  /** Rendered between thinking and content. */
  toolCalls?: ToolRunData[];
  attachments?: Attachment[];
  createdAt?: string; model?: string; error?: string;
}
export interface ChatMessageProps {
  message?: ChatMessageData;
  onCopy?: (text: string) => void;
  onRetry?: () => void;
  onFeedback?: (v: "up" | "down") => void;
  /** The assistant's display name. Default "Apollo". */
  assistantName?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** A read-only list of attachment chips. */
function AttachmentChips({ items, className }: { items: Attachment[]; className?: string }) {
  return (
    <ul aria-label="Attachments" className={cn("flex flex-wrap gap-1.5", className)}>
      {items.map((a) => <AttachmentChip key={a.id} attachment={a} />)}
    </ul>
  );
}

/** One chat turn: user bubble, assistant block (avatar, thinking, tool calls, streamed answer, actions), or a centred system pill.
 *
 * @example
 * ```tsx
 * const ANSWER: ChatMessageData = {
 *   id: "m2", role: "assistant", model: "Apollo Deep", createdAt: "10:42",
 *   thinking: { variant: "steps", simulate: false, elapsedMs: 8000, steps: [
 *     { id: "read", label: "Reading InvoiceService.kt", status: "done" },
 *     { id: "find", label: "Finding RateTable usages", status: "done" },
 *     { id: "plan", label: "Planning the edit", status: "done" },
 *   ] },
 *   toolCalls: [
 *     { id: "t1", tool: "read_file", title: "Read InvoiceService.kt", status: "success", durationMs: 120 },
 *     { id: "t2", tool: "edit_file", title: "Edit InvoiceService.kt", status: "success", durationMs: 340 },
 *   ],
 *   content: "I moved the rate handling in **InvoiceService.kt** onto `RateTable`. `post()` now fails fast when a rate is missing instead of falling back to 1.0.\n\n- Removed the inline rate map and the `defaultRate` fallback\n- `post()` throws `MissingRateException` for an unknown currency\n- Added a test for the missing-rate path",
 * };
 *
 * <ChatMessage message={ANSWER} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/chat-message.md}
 */
export function ChatMessage(props: ChatMessageProps) {
  const demo = isDemo(props);
  const message = props.message ?? (demo ? DEMO_MESSAGES[1] : undefined);
  if (!message) return null;
  return <ChatMessageView {...props} message={message} assistantName={props.assistantName ?? "Apollo"} />;
}

function ChatMessageView({ message, onCopy, onRetry, onFeedback, assistantName, className, ref }: ChatMessageProps & { message: ChatMessageData; assistantName: string }) {
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  const { role, content, streaming, thinking, toolCalls, attachments, createdAt, model, error } = message;

  if (role === "system") {
    return (
      <div ref={ref} className={cn("hz-animate-slide-up flex justify-center", className)}>
        <span className="rounded-full bg-hz-hover-2 px-3 py-1 text-hz-sm text-hz-fg-muted">{content}</span>
      </div>
    );
  }

  if (role === "user") {
    return (
      <div ref={ref} className={cn("hz-animate-slide-up flex flex-col items-end gap-1.5", className)}>
        {attachments && attachments.length > 0 && <AttachmentChips items={attachments} className="max-w-[85%] justify-end" />}
        {content && (
          <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-hz-card rounded-br-hz-chip bg-hz-hover-2 px-3.5 py-2.5 text-hz-md text-hz-fg">{content}</div>
        )}
        {createdAt && <span className="text-hz-xs text-hz-fg-subtle">{createdAt}</span>}
      </div>
    );
  }

  if (role === "tool") {
    return (
      <div ref={ref} className={cn("hz-animate-slide-up flex flex-col gap-1.5 pl-9", className)}>
        {toolCalls && toolCalls.length > 0 && <ToolRunGroup calls={toolCalls} />}
        {content && <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded-hz-key bg-hz-inset px-3 py-2 font-hz-mono text-hz-sm text-hz-fg-muted">{content}</pre>}
      </div>
    );
  }

  const showActions = !streaming && !!content && !error;
  const choose = (v: "up" | "down") => { setFeedback(v); onFeedback?.(v); };
  return (
    <div ref={ref} aria-busy={streaming || undefined} className={cn("hz-animate-slide-up group flex gap-3", className)}>
      <span aria-hidden="true" className="mt-0.5 flex shrink-0"><Avatar bot name={assistantName} size={24} /></span>
      <div className="flex min-w-0 flex-1 flex-col gap-2 text-hz-md text-hz-fg">
        <div className="flex h-6 items-center gap-2 text-hz-base">
          <span className="font-medium">{assistantName}</span>
          {model && <span className="font-hz-mono text-hz-xs text-hz-fg-muted">{model}</span>}
          {createdAt && <span className="text-hz-xs text-hz-fg-subtle">{createdAt}</span>}
        </div>
        {thinking && <ThoughtTrace simulate={false} {...thinking} />}
        {toolCalls && toolCalls.length > 0 && <ToolRunGroup calls={toolCalls} />}
        {((content != null && content !== "") || streaming) && <StreamedAnswer content={content ?? ""} streaming={streaming} simulate={false} />}
        {error && (
          <InlineAlert tone="danger" title={`${assistantName} could not finish`} icon={<Icons.Error />}>
            <div className="flex flex-wrap items-center gap-2">
              <span>{error}</span>
              {onRetry && <Button size="sm" leading={<Icons.Refresh />} onClick={onRetry}>Retry</Button>}
            </div>
          </InlineAlert>
        )}
        {showActions && (
          <div role="group" aria-label="Message actions" className="-ml-1 flex items-center gap-0.5 opacity-0 hz-transition focus-within:opacity-100 group-hover:opacity-100">
            <IconButton size="sm" label="Copy" icon={<Icons.Copy />} onClick={() => onCopy?.(content!)} />
            {onRetry && <IconButton size="sm" label="Retry" icon={<Icons.Refresh />} onClick={onRetry} />}
            <IconButton size="sm" label="Good response" icon={<Icons.ThumbsUp />} selected={feedback === "up"} onClick={() => choose("up")} />
            <IconButton size="sm" label="Bad response" icon={<Icons.ThumbsDown />} selected={feedback === "down"} onClick={() => choose("down")} />
          </div>
        )}
      </div>
    </div>
  );
}
