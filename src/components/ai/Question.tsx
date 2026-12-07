import { RadioGroup as RRadioGroup } from "radix-ui";
import { useId, useRef, useState } from "react";
import type { KeyboardEvent, Ref } from "react";
import { cn } from "../../lib/cn";
import { DISABLED } from "../../lib/disabled";
import { isComposing } from "../../lib/ime";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { Button } from "../actions/Button";
import { DEMO_QUESTION } from "./fixtures";
import { InlineText, ReplyField, ThreadMessages } from "./thread";
import type { ThreadReply } from "./thread";
import { isDemo } from "../../lib/demo";
import { useAgentNode } from "../../lib/useAgentNode";
import { setRefs } from "../../lib/setRefs";

export interface QuestionOption {
  id: string;
  label: string;
  /** One line: beside the label while the row is closed, above the trade-offs once it is open. */
  description?: string;
  /** Listed under Gains when the row is open. */
  pros?: string[];
  /** Listed under Costs when the row is open. */
  cons?: string[];
  /** Starred as your recommendation. */
  recommended?: boolean;
  effort?: "low" | "medium" | "high";
  /** A footnote after the effort, e.g. "12 lines in `retry.ts`". */
  detail?: string;
}
export type QuestionStatus = "open" | "sending" | "answered";
export interface QuestionProps {
  /** The question. */
  title?: string;
  /** A line under the question, usually your recommendation and why. */
  description?: string;
  options?: QuestionOption[];
  /** Checkboxes: the user may pick several options. */
  multiple?: boolean;
  /** Adds an Other row with a text field; picking it puts `"other"` in the value. */
  allowOther?: boolean;
  /** Adds Tell me more, an answer that asks you to explain before the user picks; it is the value `["more"]`. Picking it opens a field for what the user wants explained, and Send reads Ask. */
  allowMore?: boolean;
  /** Ids of the picked options, plus `"other"` or `"more"`. Controlled when set. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** The Other row's text. Controlled when set. */
  otherText?: string;
  defaultOtherText?: string;
  onOtherTextChange?: (text: string) => void;
  /** The Tell me more field's text: what the user wants explained. Controlled when set. */
  moreText?: string;
  defaultMoreText?: string;
  onMoreTextChange?: (text: string) => void;
  /** The Tell me more field's placeholder. */
  morePlaceholder?: string;
  /** The send button's label; "Send answer" when unset. While Tell me more is the pick it reads "Ask". */
  submitLabel?: string;
  /** Controls the lifecycle: `sending` shows Send busy, `answered` collapses the question to its answer. While undefined, Send answers in place. */
  status?: QuestionStatus;
  /** The conversation about the question, oldest first. */
  thread?: ThreadReply[];
  /** Called with the answer when the user sends it (Send, or ⌘Enter anywhere in the question). */
  onSubmit?: (value: string[], otherText?: string) => void;
  /** Shows the reply field under the thread; called with each reply. */
  onReply?: (text: string) => void;
  /** Whether the body shows. Controlled when set; an answered question starts closed. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const OTHER = "other";
const MORE = "more";
const EFFORT: Record<NonNullable<QuestionOption["effort"]>, string> = { low: "Low effort", medium: "Medium effort", high: "High effort" };
/* Narrow layout (phones, side panels): a container query on the card, so it follows the column it sits in, not the window. */
const NARROW_HIDE = "@max-[32rem]:hidden";

const hasDetails = (o: QuestionOption) => !!(o.description || o.pros?.length || o.cons?.length || o.effort || o.detail);

/** The pick control, drawn: a radio dot or a checkbox, filled with ink when on. */
function Mark({ on, multiple }: { on: boolean; multiple: boolean }) {
  if (multiple) {
    return (
      <span aria-hidden="true" className={cn("pointer-events-none relative grid size-4 shrink-0 place-items-center rounded-hz-chip hz-transition", on ? "bg-hz-ink-fill text-hz-on-ink" : "hz-well")}>
        {on && <Icons.Check className="size-3" />}
      </span>
    );
  }
  return (
    <span aria-hidden="true" className={cn("pointer-events-none relative grid size-4 shrink-0 place-items-center rounded-full hz-transition", on ? "bg-hz-ink-fill" : "hz-well")}>
      {on && <span className="size-1.5 rounded-full bg-hz-on-ink" />}
    </span>
  );
}

/** The hit area of one choice: a Radix radio in single mode, a checkbox button in multiple mode. It covers its row. */
function Pick({ value, multiple, on, disabled, labelledBy, describedBy, onToggle, className }: {
  value: string; multiple: boolean; on: boolean; disabled?: boolean; labelledBy: string; describedBy?: string; onToggle: () => void; className?: string;
}) {
  const cls = cn("absolute inset-0 cursor-pointer rounded-[inherit] hz-focus-ring disabled:cursor-default", className);
  return multiple ? (
    <button type="button" role="checkbox" aria-checked={on} aria-labelledby={labelledBy} aria-describedby={describedBy} disabled={disabled} onClick={onToggle} className={cls} />
  ) : (
    <RRadioGroup.Item value={value} aria-labelledby={labelledBy} aria-describedby={describedBy} disabled={disabled} className={cls} />
  );
}

/**
 * One answer row, shared by Question and DecisionCard (a single-answer row needs a Radix RadioGroup root around it): the
 * pick control over the row, the mark, label, star and description, a chevron when the option has details, and its
 * trade-offs while open. The row list wrapping it needs an `@container` ancestor for the narrow layout.
 */
export function OptionRow({ option: o, id, on, multiple, disabled, open, onPick, onOpenChange }: {
  option: QuestionOption; id: string; on: boolean; multiple: boolean; disabled?: boolean; open: boolean; onPick: () => void; onOpenChange: (open: boolean) => void;
}) {
  const details = hasDetails(o);
  return (
    <div data-option-id={o.id} data-picked={on ? "" : undefined} className={cn("first:rounded-t-hz-card last:rounded-b-hz-card [&+&]:hz-hairline-t", on && "bg-hz-accent/7")}>
      <div className="relative flex min-h-10 items-center gap-2.5 rounded-[inherit] px-3 @max-[32rem]:min-h-12">
        <Pick
          value={o.id} multiple={multiple} on={on} disabled={disabled} labelledBy={`${id}-label`} onToggle={onPick}
          describedBy={[o.recommended && `${id}-rec`, open ? `${id}-more` : o.description && `${id}-desc`].filter(Boolean).join(" ") || undefined}
        />
        <Mark on={on} multiple={multiple} />
        <span id={`${id}-label`} className="pointer-events-none relative min-w-0 text-hz-base font-medium text-hz-fg [overflow-wrap:anywhere]">{o.label}</span>
        {o.recommended && (
          <span id={`${id}-rec`} className="pointer-events-none relative whitespace-nowrap text-hz-sm font-medium text-hz-ai">
            <span aria-hidden="true">★</span><span className="@max-[32rem]:sr-only"> Recommended</span>
          </span>
        )}
        <span className="pointer-events-none relative min-w-0 flex-1">
          {o.description && !open && <span id={`${id}-desc`} className={cn("block truncate text-hz-sm text-hz-fg-muted", NARROW_HIDE)}>{o.description}</span>}
        </span>
        {on && open && !multiple && <span className={cn("relative text-hz-xs text-hz-fg-subtle", NARROW_HIDE)}>Your pick</span>}
        {details && (
          /* The 6-unit circle sits in a box of at least 24px (WCAG 2.5.8 at the small scale); margins keep the 6-unit footprint. */
          <button
            type="button" aria-expanded={open} aria-controls={open ? `${id}-more` : undefined}
            aria-label={`${open ? "Hide" : "Show"} trade-offs: ${o.label}`}
            onClick={() => onOpenChange(!open)}
            className="group/more relative my-[min(0px,calc(var(--spacing)*3_-_12px))] ml-[min(0px,calc(var(--spacing)*3_-_12px))] mr-[calc(min(0px,calc(var(--spacing)*3_-_12px))_-_var(--spacing))] grid size-[max(24px,calc(var(--spacing)*6))] shrink-0 place-items-center outline-none"
          >
            <span className="grid size-6 place-items-center rounded-full text-hz-fg-subtle outline-2 outline-offset-1 outline-transparent hz-transition group-hover/more:bg-hz-hover group-hover/more:text-hz-fg group-focus-visible/more:outline-hz-focus-ring">
              {open ? <Icons.ChevronUp aria-hidden="true" className="size-3.5" /> : <Icons.ChevronDown aria-hidden="true" className="size-3.5" />}
            </span>
          </button>
        )}
      </div>
      {open && <TradeOffs option={o} id={`${id}-more`} />}
    </div>
  );
}

function TradeOffs({ option, id }: { option: QuestionOption; id: string }) {
  const notes = !!(option.pros?.length || option.cons?.length);
  const foot = [option.effort && EFFORT[option.effort], option.detail].filter(Boolean) as string[];
  return (
    <div id={id} className="flex flex-col gap-2 pb-3 pl-[38px] pr-3 @max-[32rem]:pl-3">
      {option.description && <p className="text-hz-sm text-hz-fg">{option.description}</p>}
      {notes && (
        <div className="grid grid-cols-2 gap-3 rounded-hz-key bg-hz-panel px-3 py-2.5 ring-1 ring-hz-line-soft @max-[32rem]:grid-cols-1 @max-[32rem]:gap-2">
          {(["pros", "cons"] as const).map((k) => option[k]?.length ? (
            <div key={k}>
              <span className="hz-caps text-hz-xs text-hz-fg-subtle">{k === "pros" ? "Gains" : "Costs"}</span>
              <ul className="mt-1 flex flex-col gap-1">
                {option[k]!.map((t) => (
                  <li key={t} className="flex gap-1.5 text-hz-sm text-hz-fg">
                    {k === "pros"
                      ? <Icons.Check aria-hidden="true" className="mt-px size-3.5 shrink-0 text-hz-success" />
                      : <Icons.Minus aria-hidden="true" className="mt-px size-3.5 shrink-0 text-hz-fg-subtle" />}
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          ) : <div key={k} />)}
        </div>
      )}
      {foot.length > 0 && <span className="text-hz-xs text-hz-fg-subtle"><InlineText text={foot.join(" · ")} plain /></span>}
    </div>
  );
}

/**
 * A question for the user: one answer (radio rows) or several (checkbox rows). Each option opens to its gains and costs and
 * your recommendation is starred; Other takes free text and Tell me more asks you before the user picks. Send answers it,
 * the thread under it carries the conversation, and an answered question collapses to its answer. Arrow keys move between
 * the answers of a single-answer question; Cmd+Enter sends from anywhere in it.
 *
 * @example
 * ```tsx
 * <Question />
 * ```
 * @see {@link https://horizonui.dev/docs/components/question.md}
 */
export function Question(props: QuestionProps) {
  const demo = isDemo(props, ["multiple", "allowOther", "allowMore", "status"]);
  const {
    title = demo ? DEMO_QUESTION.title : undefined,
    description = demo ? DEMO_QUESTION.description : undefined,
    options = demo ? DEMO_QUESTION.options : [],
    multiple = false,
    allowOther = demo ? true : false,
    allowMore = demo ? true : false,
    value: valueProp, defaultValue = demo ? DEMO_QUESTION.value : [], onValueChange,
    otherText: otherProp, defaultOtherText = "", onOtherTextChange,
    moreText: moreProp, defaultMoreText = "", onMoreTextChange, morePlaceholder = "What should the agent explain?", submitLabel,
    status: statusProp,
    thread = demo ? DEMO_QUESTION.thread : [],
    onSubmit, onReply,
    open: openProp, defaultOpen, onOpenChange,
    disabled = false,
    className, ref,
  } = props;
  const uid = useId();
  const [value, setValue] = useControllable<string[]>({ value: valueProp, defaultValue, onChange: onValueChange });
  const [other, setOther] = useControllable<string>({ value: otherProp, defaultValue: defaultOtherText, onChange: onOtherTextChange });
  const [moreText, setMoreText] = useControllable<string>({ value: moreProp, defaultValue: defaultMoreText, onChange: onMoreTextChange });
  const [sent, setSent] = useState(false);
  const status: QuestionStatus = statusProp ?? (sent ? "answered" : "open");
  const answered = status === "answered";
  const locked = disabled || status !== "open";
  const [open, setOpen] = useControllable<boolean>({ value: openProp, defaultValue: defaultOpen ?? !answered, onChange: onOpenChange });
  const [echo, setEcho] = useState<{ base?: ThreadReply[]; replies: ThreadReply[] }>();
  // Answering collapses the question to its answer (once, when it becomes answered; the reader may open it again).
  const [wasAnswered, setWasAnswered] = useState(answered);
  if (answered !== wasAnswered) {
    setWasAnswered(answered);
    if (answered && openProp === undefined) setOpen(false);
  }
  const [expanded, setExpanded] = useState<string | undefined>(() => {
    const first = options.find((o) => (value.includes(o.id) || (!value.length && o.recommended)) && hasDetails(o));
    return multiple ? undefined : first?.id;
  });

  const picked = (id: string) => value.includes(id);
  const pick = (id: string) => {
    if (locked) return;
    if (!multiple || id === MORE) { setValue(multiple && picked(id) ? [] : [id]); }
    else setValue(picked(id) ? value.filter((v) => v !== id) : [...value.filter((v) => v !== MORE), id]);
    const o = options.find((x) => x.id === id);
    if (!multiple && o && hasDetails(o)) setExpanded(o.id);
  };
  const typeOther = (text: string) => {
    setOther(text);
    if (text && !picked(OTHER)) setValue(multiple ? [...value.filter((v) => v !== MORE), OTHER] : [OTHER]);
  };

  const count = value.filter((v) => v !== MORE).length;
  const ready = value.length > 0 && (!picked(OTHER) || other.trim().length > 0);
  const submit = () => {
    if (locked || !ready) return;
    if (statusProp === undefined) setSent(true);
    onSubmit?.(value, picked(OTHER) ? other.trim() : undefined);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !isComposing(e)) { e.preventDefault(); submit(); }
  };

  const answer = [
    ...options.filter((o) => picked(o.id)).map((o) => o.label),
    ...(picked(OTHER) && other.trim() ? [other.trim()] : []),
    ...(picked(MORE) ? ["Tell me more"] : []),
  ].join(", ");
  const statusLine = status === "sending" ? "Sending…"
    : picked(MORE) ? "Tell me more · not sent yet"
    : count === 0 ? "Nothing picked yet"
    : multiple ? `${count} picked` : `${count} picked · not sent yet`;
  // A reply shows at once; it stays until `thread` changes (the host took it in).
  const shown = [...thread, ...(echo && echo.base === props.thread ? echo.replies : [])];
  const replies = shown.length;
  const reply = (text: string) => {
    setEcho({ base: props.thread, replies: [...(echo && echo.base === props.thread ? echo.replies : []), { author: "You", text }] });
    onReply?.(text);
  };
  // The reply field shows for a host that listens (and in the demo); an answered question takes no more replies.
  const canReply = (!!onReply || demo) && !answered;
  const titleId = `${uid}-title`;
  const bodyId = `${uid}-body`;

  const rows = (
    <div className="flex flex-col rounded-hz-card ring-1 ring-hz-line">
      {options.map((o, i) => {
        const isOpen = hasDetails(o) && expanded === o.id;
        return (
          <OptionRow
            key={o.id} option={o} id={`${uid}-${i}`} on={picked(o.id)} multiple={multiple} disabled={locked} open={isOpen}
            onPick={() => pick(o.id)} onOpenChange={(next) => setExpanded(next ? o.id : undefined)}
          />
        );
      })}
      {allowOther && (
        <div data-option-id={OTHER} data-picked={picked(OTHER) ? "" : undefined} className={cn("first:rounded-t-hz-card last:rounded-b-hz-card [&+&]:hz-hairline-t", picked(OTHER) && "bg-hz-accent/7")}>
          <div className="relative flex min-h-10 items-center gap-2.5 rounded-[inherit] px-3 @max-[32rem]:min-h-12">
            <Pick value={OTHER} multiple={multiple} on={picked(OTHER)} disabled={locked} labelledBy={`${uid}-other`} onToggle={() => pick(OTHER)} className="right-auto w-24" />
            <Mark on={picked(OTHER)} multiple={multiple} />
            <span id={`${uid}-other`} className="pointer-events-none relative text-hz-base font-medium text-hz-fg">Other</span>
            <div className="relative min-w-0 flex-1 py-1">
              <input
                aria-label="Your own answer" placeholder="Your own answer" value={other} disabled={locked}
                onChange={(e) => typeOther(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.metaKey && !e.ctrlKey && !isComposing(e)) { e.preventDefault(); submit(); } }}
                className="hz-field h-hz-field w-full rounded-hz-field px-2.5 text-hz-base text-hz-fg outline-none placeholder:text-hz-fg-subtle disabled:cursor-not-allowed"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // Tell me more: the row, and under it, once picked, the field for what the user wants explained. The pick covers the
  // row only, so the field takes its own clicks.
  const asking = allowMore && picked(MORE);
  const more = allowMore && (
    <div data-option-id={MORE} data-picked={asking ? "" : undefined} className={cn("bg-hz-surface shadow-hz-1 ring-1 ring-hz-line", asking ? "rounded-hz-card" : "rounded-full")}>
      <div className="relative flex min-h-[38px] items-center gap-2 rounded-[inherit] px-3">
        <Pick value={MORE} multiple={multiple} on={picked(MORE)} disabled={locked} labelledBy={`${uid}-more`} describedBy={`${uid}-more-hint`} onToggle={() => pick(MORE)} />
        <Mark on={picked(MORE)} multiple={false} />
        <Icons.Chat aria-hidden="true" className="size-3.5 shrink-0 text-hz-fg-muted" />
        <span id={`${uid}-more`} className="pointer-events-none whitespace-nowrap text-hz-sm font-semibold text-hz-fg">Tell me more</span>
        <span id={`${uid}-more-hint`} className={cn("pointer-events-none min-w-0 truncate text-hz-sm text-hz-fg-muted", NARROW_HIDE)}>None of these yet: the agent answers before you pick.</span>
      </div>
      {asking && (
        <div className="px-3 pb-2.5">
          <input
            aria-label="What should the agent explain?" placeholder={morePlaceholder} value={moreText} disabled={locked}
            onChange={(e) => setMoreText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.metaKey && !e.ctrlKey && !isComposing(e)) { e.preventDefault(); submit(); } }}
            className="hz-field h-hz-field w-full rounded-hz-field px-2.5 text-hz-base text-hz-fg outline-none placeholder:text-hz-fg-subtle disabled:cursor-not-allowed"
          />
        </div>
      )}
    </div>
  );

  // Opt-in for an agent bridge (createAgent({ include: ["Question"] })): its rows, fields and buttons are its parts.
  const self = useRef<HTMLDivElement>(null);
  useAgentNode(() => ({
    kind: "Question", element: self, disabled, state: { value, otherText: other, moreText }, items: options, set: setValue,
    extra: { submit, setOtherText: setOther, setMoreText },
  }));

  return (
    // The outer box is the query container; the card inside follows its width (a container cannot query itself).
    <div ref={setRefs(self, ref)} data-hz-agent-owner="Question" role="group" aria-labelledby={titleId} data-status={status} onKeyDown={onKeyDown} className={cn("@container min-w-0", className)}>
    <div className="flex flex-col gap-3 rounded-hz-card bg-hz-surface p-4 font-hz-sans shadow-hz-1 ring-1 ring-hz-line-soft @max-[32rem]:p-3.5">
      <div className={cn("flex gap-2.5", answered ? "items-center" : "items-start")}>
        {answered ? (
          <span aria-hidden="true" className="grid size-[18px] shrink-0 place-items-center rounded-full bg-hz-success text-hz-on-fill"><Icons.Check className="size-3" /></span>
        ) : (
          <span aria-hidden="true" className="mt-px size-[18px] shrink-0 rounded-full border-[1.5px] border-dashed border-hz-line-strong" />
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <h3 id={titleId} className="text-hz-md font-semibold text-hz-fg">{title}</h3>
          {answered
            ? <span className="text-hz-sm text-hz-fg-muted">Answered{replies ? ` · ${replies} ${replies === 1 ? "reply" : "replies"}` : ""}</span>
            : description && <span className="text-hz-sm text-hz-fg-muted">{description}</span>}
        </div>
        {answered && answer && (
          <span className="inline-flex h-[18px] max-w-[45%] shrink-0 items-center gap-1 rounded-full bg-hz-success-tint px-[7px] text-hz-xs font-medium text-hz-success-fg">
            <Icons.Check aria-hidden="true" className="size-[11px] shrink-0" /><span className="truncate">{answer}</span>
          </span>
        )}
        <button
          type="button" aria-expanded={open} aria-controls={open ? bodyId : undefined} aria-label={open ? "Collapse question" : "Expand question"}
          onClick={() => setOpen(!open)}
          className={cn("-mr-1 grid size-6 shrink-0 place-items-center rounded-full text-hz-fg-subtle hz-transition hover:bg-hz-hover hover:text-hz-fg hz-focus-ring", !answered && "-mt-0.5")}
        >
          {open ? <Icons.ChevronUp aria-hidden="true" className="size-3.5" /> : <Icons.ChevronDown aria-hidden="true" className="size-3.5" />}
        </button>
      </div>
      {open && (
        <div id={bodyId} className="flex flex-col gap-3">
          {multiple ? (
            <div role="group" aria-labelledby={titleId} className={cn("flex flex-col gap-3", disabled && DISABLED)}>{rows}{more}</div>
          ) : (
            <RRadioGroup.Root value={value[0] ?? ""} onValueChange={pick} disabled={locked} aria-labelledby={titleId} className={cn("flex flex-col gap-3", disabled && DISABLED)}>
              {rows}{more}
            </RRadioGroup.Root>
          )}
          {!answered && (
            <div className="flex items-center gap-2">
              <span role="status" className="min-w-0 flex-1 truncate text-hz-xs text-hz-fg-subtle">{statusLine}</span>
              <Button
                variant="primary" size="sm" loading={status === "sending"} disabled={disabled || !ready} onClick={submit}
                className="@max-[32rem]:h-hz-control-lg @max-[32rem]:px-4 @max-[32rem]:text-hz-base"
              >
                {asking ? "Ask" : submitLabel || "Send answer"}
              </Button>
            </div>
          )}
          {(replies > 0 || canReply) && (
            <div className="flex flex-col gap-2.5 pt-3 hz-hairline-t">
              <span className="hz-caps text-hz-xs text-hz-fg-subtle">Conversation</span>
              {replies > 0 && <ThreadMessages replies={shown} />}
              {canReply && <ReplyField placeholder="Reply to the agent…" label="Reply to the agent" onSend={reply} disabled={disabled} />}
            </div>
          )}
        </div>
      )}
    </div>
    </div>
  );
}
