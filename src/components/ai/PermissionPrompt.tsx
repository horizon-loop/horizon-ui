import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { isComposing } from "../../lib/ime";
import { setRefs } from "../../lib/setRefs";
import { toAriaKeyshortcuts } from "../../lib/keyshortcuts";
import { OWNS_ESCAPE_ATTR } from "../../lib/ownsEscape";
import { TONE_FG } from "../../lib/tone";
import type { Tone } from "../../lib/types";
import * as Icons from "../../icons/index";
import { Button } from "../actions/Button";
import { Kbd } from "../foundations/Kbd";
import { Badge } from "../data/Badge";
import { TextField } from "../inputs/TextField";
import { isDemo } from "../../lib/demo";
import { useAgentNode } from "../../lib/useAgentNode";

export type PermissionDecision = "allow-once" | "allow-always" | "deny";
export interface PermissionAction { tool: string; summary: string; command?: string; files?: string[]; risk?: "low" | "medium" | "high" }
export interface PermissionPromptProps {
  /** The assistant's display name in the default title and the denial note. Default "Apollo". */
  assistantName?: string;
  title?: string;
  description?: ReactNode;
  action?: PermissionAction;
  /** Called once with the decision; the note comes only from a denial. */
  onDecision?: (decision: PermissionDecision, note?: string) => void;
  /** Controls the outcome. While undefined the prompt is pending and decides for itself. */
  decided?: PermissionDecision;
  /** The note shown on the receipt of a controlled denial. */
  decidedNote?: string;
  /** Starts with the denial note field open (docs, mocks). */
  defaultNoteOpen?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_ACTION: PermissionAction = {
  tool: "bash", summary: "Run the InvoiceService tests", command: "./build test --only InvoiceServiceTest", files: ["billing/InvoiceServiceTest.kt"], risk: "medium",
};

/* Literal maps only: Tailwind must see every class spelled out. */
const RISK: Record<NonNullable<PermissionAction["risk"]>, { tone: Tone; label: string }> = {
  low: { tone: "success", label: "Low risk" }, medium: { tone: "warning", label: "Medium risk" }, high: { tone: "danger", label: "High risk" },
};
const RECEIPT: Record<PermissionDecision, { text: string; icon: ReactNode }> = {
  "allow-once": { text: "Allowed once", icon: <Icons.Check className={cn("size-4", TONE_FG.success)} /> },
  "allow-always": { text: "Always allowed", icon: <Icons.ShieldCheck className={cn("size-4", TONE_FG.success)} /> },
  deny: { text: "Denied", icon: <Icons.Ban className={cn("size-4", TONE_FG.neutral)} /> },
};
const TRAY = "hz-tray relative flex flex-col gap-3 rounded-hz-card p-4.5 font-hz-sans hz-focus-ring";
const SHORTCUTS = [toAriaKeyshortcuts("⎋"), toAriaKeyshortcuts("⏎"), toAriaKeyshortcuts("⌘⏎"), "Control+Enter"].join(" ");
const hint = (key: string) => <span aria-hidden="true" className="flex"><Kbd keys={[key]} /></span>;

/**
 * The approval tray for one risky action. While pending it owns Escape (Deny), Enter (Allow once) and Cmd+Enter (Always allow)
 * for focus inside it; Deny opens a note field so the agent learns what to do instead. A decision collapses it to a receipt.
 *
 * @example
 * ```tsx
 * <PermissionPrompt />
 * ```
 * @see {@link https://horizonui.dev/docs/components/permission-prompt.md}
 */
export function PermissionPrompt(props: PermissionPromptProps) {
  const demo = isDemo(props, ["decided", "decidedNote", "defaultNoteOpen"]);
  const action = props.action ?? (demo ? DEFAULT_ACTION : undefined);
  if (!action) return null;
  return (
    <PermissionPromptView
      {...props} action={action} assistantName={props.assistantName ?? "Apollo"}
      description={props.description !== undefined ? props.description : demo ? "The run checks the InvoiceService change. Nothing is written outside the workspace." : undefined}
    />
  );
}

function PermissionPromptView(props: PermissionPromptProps & { action: PermissionAction; assistantName: string }) {
  const {
    assistantName,
    title = `${assistantName} wants to run a command`,
    description,
    action, onDecision, decided, decidedNote, defaultNoteOpen = false, className, ref,
  } = props;
  const [local, setLocal] = useState<{ decision: PermissionDecision; note?: string } | undefined>();
  const [noteOpen, setNoteOpen] = useState(defaultNoteOpen);
  const [note, setNote] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  // Focus moves into the note only when the user opens it (Deny), never on mount with defaultNoteOpen: a prompt that
  // renders with the note open must not grab focus and scroll the page to itself.
  const noteFocus = useRef(false);
  const decision = decided ?? local?.decision;
  const receiptNote = decided !== undefined ? decidedNote : local?.note;
  const pending = decision === undefined;
  const risk = RISK[action.risk ?? "low"];

  // Buttons unmount with the decision; if focus was inside, it lands on the receipt instead of dropping to the page.
  useEffect(() => {
    if (decision !== undefined && refocus.current) { refocus.current = false; rootRef.current?.focus(); }
  }, [decision]);

  const decide = (d: PermissionDecision, n?: string) => {
    refocus.current = !!rootRef.current?.contains(document.activeElement);
    setLocal({ decision: d, note: n });
    setNoteOpen(false);
    onDecision?.(d, n);
  };
  const submitDeny = () => decide("deny", note.trim() || undefined);
  const startDeny = () => { noteFocus.current = true; setNoteOpen(true); };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!pending || isComposing(e)) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (noteOpen) submitDeny(); else startDeny();
    } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      // In the denial note the chord belongs to the note: it sends the denial, never a grant.
      if ((e.target as HTMLElement).tagName === "INPUT") submitDeny(); else decide("allow-always");
    } else if (e.key === "Enter" && !e.altKey && !e.shiftKey) {
      const el = e.target as HTMLElement;
      if (el.tagName === "INPUT") { e.preventDefault(); submitDeny(); }
      else if (el.tagName !== "BUTTON") { e.preventDefault(); decide("allow-once"); }
    }
  };

  // Opt-in for an agent bridge (include "PermissionPrompt"), read-only: every action fails with "Needs a person".
  // Its buttons are its parts, so an agent never presses Allow, included or not.
  useAgentNode(() => ({ kind: "PermissionPrompt", element: rootRef, label: title, state: { decided: decision ?? null } }));
  return (
    <div
      ref={setRefs(rootRef, ref)}
      data-hz-agent-owner="PermissionPrompt"
      role="group"
      aria-label={title}
      tabIndex={-1}
      {...(pending ? { [OWNS_ESCAPE_ATTR]: "", "aria-keyshortcuts": SHORTCUTS } : {})}
      onKeyDown={onKeyDown}
      className={cn(TRAY, pending && "hz-ai-ring", className)}
    >
      <span role="status" className="sr-only">{decision ? RECEIPT[decision].text : ""}</span>
      {!pending ? (
        <div aria-hidden="true" className="hz-animate-fade-in flex min-h-6 items-center gap-2 text-hz-base">
          {RECEIPT[decision].icon}
          <span className="font-medium text-hz-fg">{RECEIPT[decision].text}</span>
          {action.command && <code className="min-w-0 flex-1 truncate font-hz-mono text-hz-sm text-hz-fg-muted">{action.command}</code>}
          {receiptNote && <span className="min-w-0 truncate text-hz-sm text-hz-fg-muted">{receiptNote}</span>}
        </div>
      ) : (
        <>
          <div className="flex items-start gap-2">
            <Icons.Shield aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-hz-ai-2" />
            <h3 className="min-w-0 flex-1 text-balance text-hz-md font-medium text-hz-fg">{title}</h3>
            <Badge tone={risk.tone} size="sm" className="shrink-0 self-start">{risk.label}</Badge>
          </div>
          <div className="text-hz-base text-hz-fg-muted">{description}</div>
          <div className="flex flex-col gap-1.5">
            <span className="text-hz-base text-hz-fg"><span className="hz-caps mr-2 text-hz-xs text-hz-fg-subtle">{action.tool}</span>{action.summary}</span>
            {action.command && (
              <div className="hz-well flex items-baseline gap-2 overflow-x-auto rounded-hz-field px-3 py-2 font-hz-mono text-hz-sm hz-scrollbar">
                <span aria-hidden="true" className="select-none text-hz-fg-subtle">$</span>
                <code className="whitespace-pre text-hz-fg">{action.command}</code>
              </div>
            )}
            {action.files && action.files.length > 0 && (
              <ul aria-label="Files" className="flex flex-wrap gap-1.5">
                {action.files.map((f) => <li key={f} className="inline-flex h-5.5 items-center rounded-hz-chip bg-hz-hover-2 px-2 font-hz-mono text-hz-xs text-hz-fg-muted">{f}</li>)}
              </ul>
            )}
          </div>
          {noteOpen && (
            <div className="hz-animate-fade-in flex items-center gap-2">
              <TextField
                autoFocus={noteFocus.current}
                size="sm"
                aria-label={`Tell ${assistantName} what to do instead`}
                placeholder={`Tell ${assistantName} what to do instead`}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="flex-1"
              />
              <Button size="sm" variant="secondary" onClick={submitDeny}>Send</Button>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="secondary" aria-expanded={noteOpen} aria-keyshortcuts={toAriaKeyshortcuts("⎋")} onClick={startDeny} trailing={hint("Esc")}>Deny</Button>
            <Button variant="secondary" aria-keyshortcuts={toAriaKeyshortcuts("⏎")} onClick={() => decide("allow-once")} trailing={hint("⏎")}>Allow once</Button>
            <Button variant={action.risk === "high" ? "secondary" : "accent"} aria-keyshortcuts="Meta+Enter Control+Enter" onClick={() => decide("allow-always")} trailing={hint("⌘⏎")}>Always allow</Button>
          </div>
        </>
      )}
    </div>
  );
}
