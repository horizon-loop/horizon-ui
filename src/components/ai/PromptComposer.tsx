import { Popover } from "radix-ui";
import { useLayoutEffect, useRef, useState } from "react";
import type { ChangeEvent, KeyboardEvent, ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { isComposing } from "../../lib/ime";
import { DISABLED } from "../../lib/disabled";
import { LAYER, ignoreToaster } from "../../lib/layers";
import { setRefs } from "../../lib/setRefs";
import { toAriaKeyshortcuts } from "../../lib/keyshortcuts";
import { ownsEscape, OWNS_ESCAPE_ATTR } from "../../lib/ownsEscape";
import type { ControlState } from "../../lib/types";
import { useControllable } from "../../lib/useControllable";
import { useListNav } from "../../lib/useListNav";
import * as Icons from "../../icons/index";
import { FileIcon, fileKindFromName } from "../../icons/fileTypes";
import type { FileKind } from "../../icons/fileTypes";
import { IconButton } from "../actions/IconButton";
import { Portal } from "../foundations/Portal";
import { OPTION, TRAY } from "../inputs/list";
import { TextArea } from "../inputs/TextArea";
import type { Attachment } from "./ChatMessage";
import { AttachmentChip } from "./AttachmentChip";
import { DEMO_COMMANDS, DEMO_MENTIONS } from "./fixtures";
import { DEFAULT_MODELS, DEFAULT_MODEL_ID, ModelPicker } from "./ModelPicker";
import type { ModelOption } from "./ModelPicker";
import { isDemo } from "../../lib/demo";
import { useAgentNode } from "../../lib/useAgentNode";

export interface SlashCommand { name: string; description: string; icon?: ReactNode }
export interface MentionItem { id: string; label: string; kind?: FileKind; detail?: string }
export interface PromptComposerProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (v: string) => void;
  onSubmit?: (v: { text: string; attachments: Attachment[]; model?: string }) => void;
  onStop?: () => void;
  /** The agent is working: Send becomes Stop, the tray pulses with the AI border, Enter does not submit. */
  busy?: boolean;
  attachments?: Attachment[];
  onAttachmentsChange?: (a: Attachment[]) => void;
  /** Offered when a line starts with "/". Default: explain, fix, test, refactor, doc. */
  commands?: SlashCommand[];
  /** Offered after "@". Choosing one inserts "@Name " and adds an attachment chip; the text and the chip are independent, so deleting the text leaves the chip. Default: eight files and symbols. */
  mentions?: MentionItem[];
  model?: string;
  models?: ModelOption[];
  onModelChange?: (id: string) => void;
  placeholder?: string;
  /** The assistant's display name. Default "Apollo". */
  assistantName?: string;
  /** `rounded`: tray with a text well and a toolbar row. `pill`: one compact row. */
  variant?: "rounded" | "pill";
  /** Slot in the toolbar, e.g. `<ContextMeter compact />`. */
  contextMeter?: ReactNode;
  disabled?: boolean;
  /** Renders the focused look statically (mocks, docs). */
  state?: ControlState;
  className?: string;
  /** The textarea. */
  ref?: Ref<HTMLTextAreaElement>;
}

type Trigger = { kind: "slash" | "mention"; query: string; start: number; end: number };

/** What the caret is completing: a "/command" at line start, or an "@mention" after whitespace. */
function detect(text: string, caret: number): Trigger | null {
  const before = text.slice(0, caret);
  const lineStart = before.lastIndexOf("\n") + 1;
  const slash = /^\/([\w-]*)$/.exec(before.slice(lineStart));
  if (slash) return { kind: "slash", query: slash[1], start: lineStart, end: caret };
  const at = /(?:^|\s)@([\w./-]*)$/.exec(before);
  if (at) return { kind: "mention", query: at[1], start: caret - at[1].length - 1, end: caret };
  return null;
}

function formatSize(bytes: number): string {
  return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/* Literal strings only. Focus shows the AI border on the tray itself (the field well inside keeps its rest look). */
const TRAY_BASE = "@container hz-tray relative border border-transparent hz-transition";
const TRAY_FOCUS = "focus-within:hz-ai-ring focus-within:shadow-hz-ai-glow data-[hz-focused]:hz-ai-ring data-[hz-focused]:shadow-hz-ai-glow";
const TRAY_BUSY = "hz-ai-ring shadow-hz-ai-glow";
const SEND_KEYS = toAriaKeyshortcuts("↵");

/** The message box: a tray with an auto-growing text well, attachment chips, slash and @ menus, a model picker and Send/Stop.
 *
 * @example
 * ```tsx
 * <PromptComposer />
 * ```
 * @see {@link https://horizonui.dev/docs/components/prompt-composer.md}
 */
export function PromptComposer(props: PromptComposerProps) {
  const demo = isDemo(props, ["value", "defaultValue", "busy", "variant", "onModelChange"]);
  const {
    value, defaultValue, onValueChange, onSubmit, onStop, busy, attachments, onAttachmentsChange,
    commands = (demo ? DEMO_COMMANDS : []) as SlashCommand[], mentions = demo ? DEMO_MENTIONS : [], model, models, onModelChange,
    assistantName = "Apollo", placeholder = `Ask ${assistantName} to change code, explain, or run a task…`, variant = "rounded", contextMeter, disabled, state, className, ref,
  } = props;
  const [text, setText] = useControllable<string>({ value, defaultValue: defaultValue ?? "", onChange: onValueChange });
  const [atts, setAtts] = useControllable<Attachment[]>({ value: attachments, defaultValue: [], onChange: onAttachmentsChange });
  const modelList = models ?? (demo ? DEFAULT_MODELS : []);
  const [modelId, setModelId] = useControllable<string>({ value: model, defaultValue: modelList.find((m) => m.id === DEFAULT_MODEL_ID)?.id ?? modelList[0]?.id ?? "", onChange: onModelChange });
  const [caret, setCaret] = useState((value ?? defaultValue ?? "").length);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const pendingCaret = useRef<number | null>(null);
  const pendingFocus = useRef<string | null>(null); // attachment id whose remove button takes focus after a removal

  const trigger = detect(text, caret);
  const q = trigger?.query.toLowerCase() ?? "";
  const slashItems = trigger?.kind === "slash" ? commands.filter((c) => c.name.toLowerCase().startsWith(q)) : [];
  const mentionItems = trigger?.kind === "mention" ? mentions.filter((m) => m.label.toLowerCase().includes(q)) : [];
  const count = trigger?.kind === "slash" ? slashItems.length : mentionItems.length;
  const key = `${text}|${caret}`;
  const open = !disabled && !!trigger && count > 0 && dismissed !== key;
  const nav = useListNav({ count, open, onOpenChange: (o) => setDismissed(o ? null : key) });
  const { setActive } = nav;
  useLayoutEffect(() => { if (open) setActive(0); }, [open, trigger?.kind, trigger?.query, setActive]);

  // After an insert the textarea re-renders with the new value; put the caret behind the inserted text.
  useLayoutEffect(() => {
    if (pendingFocus.current != null) {
      const id = pendingFocus.current;
      pendingFocus.current = null;
      const btn = Array.from(tray.current?.querySelectorAll<HTMLElement>("[data-remove-id]") ?? []).find((b) => b.dataset.removeId === id);
      (btn ?? area.current)?.focus();
    }
    if (pendingCaret.current == null) return;
    const el = area.current;
    const at = pendingCaret.current;
    pendingCaret.current = null;
    if (el) { el.focus(); el.setSelectionRange(at, at); }
    setCaret(at);
  });

  const replace = (start: number, end: number, insert: string) => {
    setText(text.slice(0, start) + insert + text.slice(end));
    pendingCaret.current = start + insert.length;
  };
  const choose = (i: number) => {
    if (!trigger) return;
    if (trigger.kind === "slash") {
      const c = slashItems[i];
      if (c) replace(trigger.start, trigger.end, `/${c.name} `);
    } else {
      const m = mentionItems[i];
      if (!m) return;
      replace(trigger.start, trigger.end, `@${m.label} `);
      if (!atts.some((a) => a.id === m.id)) setAtts([...atts, { id: m.id, name: m.label, kind: m.kind }]);
    }
  };

  /** Removing a chip would drop focus to the page: hand it to the next chip, else the previous one, else the textbox. */
  const remove = (id: string) => {
    const i = atts.findIndex((a) => a.id === id);
    pendingFocus.current = (atts[i + 1] ?? atts[i - 1])?.id ?? "";
    setAtts(atts.filter((a) => a.id !== id));
  };

  const canSend = !disabled && (text.trim() !== "" || atts.length > 0);
  const submit = () => {
    if (busy || !canSend) return;
    onSubmit?.({ text: text.trim(), attachments: atts, model: modelId });
    setText("");
    setAtts([]);
    setCaret(0);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // An input method is composing: Enter, Tab and arrows belong to it, not to the menu or Send.
    if (isComposing(e)) return;
    if (open) {
      if ((e.key === "Enter" && !e.shiftKey) || e.key === "Tab") {
        if (nav.active >= 0) { e.preventDefault(); choose(nav.active); return; }
      }
      if (nav.onKeyDown(e as unknown as KeyboardEvent<HTMLInputElement>)) return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };
  const onChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    setCaret(e.target.selectionStart);
    setDismissed(null);
  };

  const insertAt = () => {
    const needsSpace = caret > 0 && !/\s/.test(text[caret - 1]);
    replace(caret, caret, `${needsSpace ? " " : ""}@`);
  };
  const attachFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []).map<Attachment>((f) => ({ id: `${f.name}-${f.size}-${f.lastModified}`, name: f.name, kind: fileKindFromName(f.name), size: formatSize(f.size) }));
    if (picked.length) setAtts([...atts, ...picked.filter((p) => !atts.some((a) => a.id === p.id))]);
    e.target.value = "";
  };

  const pill = variant === "pill";
  const chips = atts.length > 0 && (
    <ul aria-label="Attachments" className={cn("flex flex-wrap gap-1.5", pill && "px-2")}>
      {atts.map((a) => <AttachmentChip key={a.id} attachment={a} disabled={disabled} onRemove={() => remove(a.id)} />)}
    </ul>
  );

  // Opt-in for an agent bridge (include "PromptComposer"): the text area, its buttons and model picker are its parts.
  const self = useRef<HTMLDivElement>(null);
  useAgentNode(() => ({ kind: "PromptComposer", element: self, label: "Prompt", disabled, state: { value: text, model: modelId }, set: setText, extra: { submit, setModel: setModelId } }));

  const textarea = (
    <TextArea
      bare
      ref={setRefs(area, ref)}
      minRows={1}
      maxRows={10}
      value={text}
      placeholder={placeholder}
      disabled={disabled}
      aria-label={`Message ${assistantName}`}
      aria-keyshortcuts={SEND_KEYS}
      aria-autocomplete={open ? "list" : undefined}
      aria-haspopup="listbox"
      aria-controls={open ? nav.listId : undefined}
      aria-activedescendant={nav.activeId}
      {...{ [OWNS_ESCAPE_ATTR]: open ? "" : undefined }}
      onChange={onChange}
      onKeyDown={onKeyDown}
      onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
      className="min-w-0 flex-1"
    />
  );
  const attach = (
    <>
      <input ref={files} type="file" multiple hidden tabIndex={-1} aria-hidden="true" onChange={attachFiles} />
      <IconButton size="sm" label="Attach file" icon={<Icons.Paperclip />} disabled={disabled} onClick={() => files.current?.click()} />
      <IconButton size="sm" label="Mention file" icon={<Icons.At />} disabled={disabled} onClick={() => { insertAt(); }} />
    </>
  );
  const send = busy ? (
    <IconButton variant="ai" size="sm" label="Stop" icon={<Icons.Stop />} disabled={disabled} onClick={onStop} />
  ) : (
    <IconButton variant="ai" size="sm" label="Send" icon={<Icons.ArrowUp />} disabled={!canSend} aria-keyshortcuts={SEND_KEYS} onClick={submit} />
  );
  const picker = modelList.length > 0 ? <ModelPicker compact models={modelList} value={modelId} onValueChange={setModelId} disabled={disabled} /> : null;

  return (
    <div ref={self} data-hz-agent-owner="PromptComposer" className={cn("flex w-full flex-col gap-2", className)}>
      {pill && chips}
      <Popover.Root open={open} onOpenChange={(o) => setDismissed(o ? null : key)}>
        <Popover.Anchor asChild>
          <div
            ref={tray}
            data-hz-focused={state === "focused" ? "" : undefined}
            className={cn(
              TRAY_BASE, TRAY_FOCUS,
              pill ? "flex items-end gap-1 rounded-full px-2 py-1.5" : "flex flex-col gap-2.5 rounded-hz-tray p-3",
              busy && TRAY_BUSY, disabled && DISABLED,
            )}
          >
            {!pill && chips}
            {pill ? (
              <>
                <div className="flex shrink-0 items-center">{attach}</div>
                <div className="flex min-w-0 flex-1 self-center px-1">{textarea}</div>
                <div className="flex shrink-0 items-center gap-0.5">{picker}{contextMeter}{send}</div>
              </>
            ) : (
              <>
                <div className="hz-well flex rounded-hz-card px-3 py-2.5">{textarea}</div>
                <div className="flex items-center gap-1">
                  {attach}
                  {picker}
                  {contextMeter}
                  {busy ? (
                    <span aria-hidden="true" className="hz-ai-shimmer min-w-0 flex-1 truncate text-right text-hz-sm">{assistantName} is working…</span>
                  ) : (
                    <span aria-hidden="true" className="min-w-0 flex-1 text-right"><span className="block truncate text-hz-xs text-hz-fg-subtle @max-[26rem]:hidden">↵ send · ⇧↵ new line</span></span>
                  )}
                  {send}
                </div>
              </>
            )}
            {busy && <span aria-hidden="true" className="hz-animate-ring-pulse pointer-events-none absolute inset-0 rounded-[inherit] text-hz-ai-2" />}
            <span role="status" className="sr-only">{busy ? `${assistantName} is working` : ""}</span>
          </div>
        </Popover.Anchor>
        <Portal>
          <Popover.Content
            aria-label={trigger?.kind === "slash" ? "Commands" : "Files and symbols"}
            side="top"
            align="start"
            sideOffset={8}
            collisionPadding={8}
            onOpenAutoFocus={(e) => e.preventDefault()}
            onCloseAutoFocus={(e) => e.preventDefault()}
            onEscapeKeyDown={(e) => { if (ownsEscape(e)) e.preventDefault(); }}
            onFocusOutside={(e) => e.preventDefault()}
            onPointerDownOutside={ignoreToaster}
            onInteractOutside={(e) => { if (tray.current?.contains(e.target as Node)) e.preventDefault(); else ignoreToaster(e); }}
            className={cn(TRAY, LAYER.overlay, "hz-overlay-motion max-h-64 w-[var(--radix-popover-trigger-width)] overflow-y-auto text-hz-fg")}
          >
            <div id={nav.listId} role="listbox" aria-label={trigger?.kind === "slash" ? "Commands" : "Files and symbols"}>
              {trigger?.kind === "slash" && slashItems.map((c, i) => (
                <div
                  key={c.name}
                  id={nav.optionId(i)}
                  role="option"
                  aria-selected={i === nav.active}
                  data-active={i === nav.active ? "" : undefined}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(i)}
                  className={OPTION}
                >
                  <span aria-hidden="true" className="flex shrink-0 text-hz-fg-subtle [&_svg]:size-4">{c.icon ?? <Icons.Slash />}</span>
                  <span className="shrink-0 font-hz-mono text-hz-base">/{c.name}</span>
                  <span className="min-w-0 truncate text-hz-sm text-hz-fg-muted">{c.description}</span>
                </div>
              ))}
              {trigger?.kind === "mention" && mentionItems.map((m, i) => (
                <div
                  key={m.id}
                  id={nav.optionId(i)}
                  role="option"
                  aria-selected={i === nav.active}
                  data-active={i === nav.active ? "" : undefined}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(i)}
                  className={OPTION}
                >
                  <FileIcon kind={m.kind ?? fileKindFromName(m.label)} />
                  <span className="min-w-0 truncate">{m.label}</span>
                  {m.detail && <span className="ml-auto shrink-0 text-hz-sm text-hz-fg-subtle">{m.detail}</span>}
                </div>
              ))}
            </div>
          </Popover.Content>
        </Portal>
      </Popover.Root>
    </div>
  );
}
