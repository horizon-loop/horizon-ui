import { useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, Ref } from "react";
import { cn } from "../../lib/cn";
import { isComposing } from "../../lib/ime";
import type { ControlState } from "../../lib/types";
import { useMotionReduced } from "../../lib/useMotionReduced";
import { useControllable } from "../../lib/useControllable";
import { TONE_FG } from "../../lib/tone";
import { TabPanel, Tabs } from "../overlays/Tabs";
import { DEMO_TERMINAL } from "./fixtures";
import { isDemo } from "../../lib/demo";

export type TerminalTone = "default" | "muted" | "success" | "warning" | "danger" | "info" | "accent";
/** One styled run of text inside a line (produced by `parseAnsi`). */
export interface TerminalSegment { text: string; tone?: TerminalTone; bold?: boolean }
export interface TerminalLine {
  text: string;
  tone?: TerminalTone;
  /** Shows the prompt glyph and cwd before the text (a typed command). */
  prompt?: boolean;
  /** Styled runs; when present they are rendered instead of `text` (which stays the plain text). */
  segments?: TerminalSegment[];
}
export interface TerminalProps {
  /** Default: a demo test run. Ignored when `ansi` is set. */
  lines?: TerminalLine[];
  /** Raw output with SGR colour codes, parsed by `parseAnsi`. Wins over `lines`. */
  ansi?: string;
  /** Prompt glyph. Default "❯". */
  prompt?: string;
  /** Working directory shown on prompt lines. Default "~/kotlin-service". */
  cwd?: string;
  /** Adds a live input line. Enter calls `onCommand` and appends the command. */
  input?: boolean;
  onCommand?: (cmd: string) => void;
  /** Session tabs strip (display and selection only). Tabs are identified by index, so two sessions may share a name. */
  tabs?: string[];
  /** Index of the selected session tab. Uncontrolled when omitted (starts at `defaultActiveTab`, default 0). */
  activeTab?: number;
  defaultActiveTab?: number;
  onActiveTabChange?: (index: number) => void;
  /** `focused` renders the focused input look (ring, solid blinking caret) statically, for docs and mocks. */
  state?: ControlState;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const TONE: Record<TerminalTone, string> = {
  default: "text-hz-fg",
  muted: "text-hz-fg-muted",
  success: TONE_FG.success,
  warning: TONE_FG.warning,
  danger: TONE_FG.danger,
  info: TONE_FG.info,
  accent: TONE_FG.accent,
};

const SGR_COLOR: Record<number, TerminalTone> = { 30: "muted", 31: "danger", 32: "success", 33: "warning", 34: "info", 35: "accent", 36: "info", 37: "default" };

/* Escape sequences, longest forms first: OSC (title, hyperlinks) up to BEL, ST or the end of input; CSI with
 * parameter bytes 0x30-0x3f, intermediates 0x20-0x2f and a final byte; two-byte and charset escapes (ESC ( B). */
const ESCAPE = /\u001b\](?:[^\u0007\u001b]|\u001b(?!\\))*(?:\u0007|\u001b\\|$)|\u001b\[([\x30-\x3f]*)([\x20-\x2f]*)([\x40-\x7e])|\u001b[\x20-\x2f]+[\x30-\x7e]|\u001b[\x30-\x7e]|\u001b$/g;

/**
 * Parses text with ANSI escapes into lines. Understood SGR codes: 0 reset, 1 bold, 2 dim, 22 normal intensity, 39 default foreground, 30-37 and 90-97 foreground
 * colours (black maps to muted, white to default); the sub-parameters of 38 and 48 (256-colour, truecolour) are skipped
 * without changing the tone. Every other sequence (other SGR codes such as italic and underline, private or unknown CSI, OSC, charset selects) is
 * dropped. State carries across lines. Returns plain data only; nothing is ever turned into markup.
 */
export function parseAnsi(s: string): TerminalLine[] {
  let tone: TerminalTone | undefined;
  let bold = false;
  let dim = false;
  const apply = (params: string) => {
    const list = params === "" ? ["0"] : params.split(";");
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.includes(":")) continue;
      const c = Number(p);
      if (c === 38 || c === 48) { i += list[i + 1] === "5" ? 2 : list[i + 1] === "2" ? 4 : 0; continue; }
      if (c === 0) { tone = undefined; bold = false; dim = false; }
      else if (c === 1) bold = true;
      else if (c === 2) dim = true;
      else if (c === 22) { bold = false; dim = false; }
      else if (c === 39) tone = undefined;
      else if (SGR_COLOR[c]) tone = SGR_COLOR[c];
      else if (SGR_COLOR[c - 60]) tone = SGR_COLOR[c - 60];
    }
  };
  return s.split(/\r?\n/).map((raw) => {
    const segments: TerminalSegment[] = [];
    let text = "";
    let last = 0;
    const push = (chunk: string) => {
      if (!chunk) return;
      const t = dim ? "muted" : tone;
      segments.push({ text: chunk, ...(t ? { tone: t } : null), ...(bold ? { bold: true } : null) });
      text += chunk;
    };
    for (const m of raw.matchAll(ESCAPE)) {
      push(raw.slice(last, m.index));
      last = m.index + m[0].length;
      if (m[3] === "m" && m[2] === "" && /^[\d;:]*$/.test(m[1])) apply(m[1]);
    }
    push(raw.slice(last));
    const lineTone = segments.find((x) => x.tone)?.tone;
    const styled = segments.some((x) => x.tone || x.bold);
    return { text, ...(lineTone ? { tone: lineTone } : null), ...(styled ? { segments } : null) };
  });
}

/** A terminal pane: styled output lines, prompt lines with the working directory, an optional live input and a sessions strip.
 *
 * @example
 * ```tsx
 * <Terminal className="flex-1" tabs={["Local", "Tests"]} input />
 * ```
 * @see {@link https://horizonui.dev/docs/components/terminal.md}
 */
export function Terminal(props: TerminalProps) {
  const demo = isDemo(props, ["input", "prompt", "tabs", "activeTab", "defaultActiveTab"]);
  const { lines, ansi, prompt = "❯", cwd = demo ? "~/kotlin-service" : undefined, input = false, onCommand, tabs, activeTab, defaultActiveTab, onActiveTabChange, state, className, ref } = props;
  const base = ansi !== undefined ? parseAnsi(ansi) : lines ?? (demo ? DEMO_TERMINAL : []);
  const [typed, setTyped] = useState<string[]>([]);
  const [value, setValue] = useState("");
  const [pos, setPos] = useState(0);
  const [scroll, setScroll] = useState(0);
  const [hasFocus, setFocused] = useState(false);
  const focused = hasFocus || state === "focused";
  const [tab, setTab] = useControllable<number>({ value: activeTab, defaultValue: defaultActiveTab ?? 0, onChange: onActiveTabChange });
  const reduced = useMotionReduced();
  const field = useRef<HTMLInputElement>(null);
  const all: TerminalLine[] = [...base, ...typed.map((text) => ({ text, prompt: true }))];

  // The browser scrolls the input to keep its caret visible; mirror that offset so the block caret stays aligned.
  useLayoutEffect(() => { if (field.current) setScroll(field.current.scrollLeft); }, [value, pos]);

  const submit = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || isComposing(e)) return;
    const cmd = value.trim();
    if (!cmd) return;
    setTyped((t) => [...t, cmd]);
    setValue("");
    setPos(0);
    onCommand?.(cmd);
  };
  const promptEl = (
    <>
      <span aria-hidden="true" className="text-hz-fg-muted">{prompt}</span>
      <span className="text-hz-accent-fg">{cwd}</span>
    </>
  );
  const blink = focused && !reduced;

  const body = (
    <div role="log" aria-label="Terminal output" className="min-h-0 flex-1 overflow-auto px-3 py-2">
      {all.map((line, i) => (
        <div key={i} data-tone={line.tone ?? "default"} className={cn("flex min-h-4 gap-2 whitespace-pre-wrap break-words leading-5", TONE[line.tone ?? "default"])}>
          {line.prompt && promptEl}
          <span className="min-w-0">
            {line.segments
              ? line.segments.map((s, j) => <span key={j} className={cn(TONE[s.tone ?? line.tone ?? "default"], s.bold && "font-semibold")}>{s.text}</span>)
              : line.text}
          </span>
        </div>
      ))}
      {input && (
        <div className="flex items-center gap-2 leading-5">
          {promptEl}
          <div data-hz-focused={focused || undefined} className="relative min-w-0 flex-1 overflow-hidden rounded-hz-chip hz-focus-ring">
            <input
              ref={field}
              aria-label="Terminal input"
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              value={value}
              onChange={(e) => { setValue(e.target.value); setPos(e.target.selectionStart ?? e.target.value.length); }}
              onSelect={(e) => setPos(e.currentTarget.selectionStart ?? 0)}
              onScroll={(e) => setScroll(e.currentTarget.scrollLeft)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onKeyDown={submit}
              className="block h-5 w-full bg-transparent py-0 pl-0 pr-[1ch] font-hz-mono text-hz-sm text-hz-fg caret-transparent outline-none"
            />
            <span
              data-caret
              data-caret-state={focused ? "focused" : "idle"}
              aria-hidden="true"
              style={{ left: `calc(${pos}ch - ${scroll}px)` }}
              className={cn("pointer-events-none absolute top-0.5 h-4 w-[1ch]", focused ? "bg-hz-fg/70" : "border border-hz-fg-muted", blink && "hz-animate-caret")}
            />
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div ref={ref} className={cn("flex min-h-0 flex-col bg-hz-inset font-hz-mono text-hz-sm text-hz-fg", className)}>
      {tabs && tabs.length > 0 ? (
        <Tabs
          variant="underline" size="sm" aria-label="Terminal sessions"
          items={tabs.map((t, i) => ({ value: String(i), label: t }))}
          value={String(tab)} onValueChange={(v) => setTab(Number(v))}
          className="min-h-0 flex-1 gap-0"
        >
          {/* Every session has a panel so each tab's aria-controls resolves; only the active one is shown and holds the output. */}
          {tabs.map((_, i) => (
            <TabPanel key={i} value={String(i)} forceMount hidden={i !== tab} className="flex min-h-0 flex-1 flex-col rounded-none text-hz-sm text-hz-fg">
              {i === tab ? body : null}
            </TabPanel>
          ))}
        </Tabs>
      ) : body}
    </div>
  );
}
