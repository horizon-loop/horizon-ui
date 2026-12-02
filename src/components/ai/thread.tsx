/* The conversation under a Question or a ReviewFinding: small avatars, names, replies with inline code, and a reply field. */
import { useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { cn } from "../../lib/cn";
import { isComposing } from "../../lib/ime";
import * as Icons from "../../icons/index";
import { TextField } from "../inputs/TextField";

/** One message in a Question's or ReviewFinding's thread. */
export interface ThreadReply {
  id?: string;
  /** Display name: "You", "Dana", "Reviewer". Its first letter is the avatar. */
  author: string;
  text: string;
  /** Muted note after the name: a role ("author") or a revision ("rev 2"). */
  meta?: string;
  /** Written by the agent: the avatar is the AI gradient with a sparkle. */
  agent?: boolean;
}

/** Text with `inline code` spans, as agents write it. `plain` code is mono only (footnotes); otherwise it sits on a chip. */
export function InlineText({ text, plain }: { text: string; plain?: boolean }): ReactNode {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((p, i) =>
    p.length > 2 && p.startsWith("`") && p.endsWith("`")
      ? <code key={i} className={plain ? "font-hz-mono" : "rounded-hz-chip bg-hz-hover-2 px-1 font-hz-mono text-hz-sm"}>{p.slice(1, -1)}</code>
      : p,
  );
}

function ThreadAvatar({ reply }: { reply: ThreadReply }) {
  return reply.agent ? (
    <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-full bg-hz-ai text-hz-fg-on-accent">
      <Icons.Sparkles className="size-3" />
    </span>
  ) : (
    <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-full bg-hz-hover-2 text-[10px] font-semibold text-hz-fg-muted">
      {reply.author.trim().charAt(0).toUpperCase()}
    </span>
  );
}

/** The messages, oldest first. */
export function ThreadMessages({ replies }: { replies: ThreadReply[] }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {replies.map((r, i) => (
        <li key={r.id ?? i} data-reply="" className="flex gap-2.5">
          <ThreadAvatar reply={r} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="text-hz-sm font-semibold text-hz-fg">{r.author}</span>
              {r.meta && <span className="text-hz-xs text-hz-fg-subtle">{r.meta}</span>}
            </div>
            <p className="mt-px text-hz-sm text-hz-fg"><InlineText text={r.text} /></p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** A one-line reply well: Enter sends (the text is cleared), Escape calls `onCancel`. */
export function ReplyField({ placeholder, label, onSend, onCancel, disabled, autoFocus }: {
  placeholder: string;
  label: string;
  onSend: (text: string) => void;
  onCancel?: () => void;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  const [text, setText] = useState("");
  const send = () => {
    const t = text.trim();
    if (!t) return;
    onSend(t);
    setText("");
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (isComposing(e)) return;
    if (e.key === "Enter") { e.preventDefault(); send(); }
    else if (e.key === "Escape" && onCancel) { e.preventDefault(); e.stopPropagation(); onCancel(); }
  };
  return (
    <TextField
      aria-label={label}
      placeholder={placeholder}
      value={text}
      disabled={disabled}
      autoFocus={autoFocus}
      onChange={(e) => setText(e.target.value)}
      onKeyDown={onKeyDown}
      className="px-2.5 text-hz-base"
      trailing={
        <button
          type="button"
          aria-label="Send reply"
          disabled={disabled || !text.trim()}
          onClick={send}
          className={cn(
            "-mr-1 grid size-6 shrink-0 place-items-center rounded-full text-hz-fg-subtle hz-transition hz-focus-ring",
            "enabled:hover:bg-hz-hover enabled:hover:text-hz-fg disabled:cursor-default",
          )}
        >
          <Icons.Send aria-hidden="true" className="size-3.5" />
        </button>
      }
    />
  );
}
