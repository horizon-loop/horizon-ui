import { Fragment } from "react";
import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import type { Language } from "../../lib/highlight";
import { CodeBlock } from "./CodeBlock";
import { DEMO_ANSWER } from "./fixtures";
import { isExternalUrl, isSafeUrl } from "./safeUrl";
import { isDemo } from "../../lib/demo";

export interface MarkdownProps {
  source?: string;
  className?: string;
  /** Called with the code when a fenced block's Copy button is pressed. */
  onCopyCode?: (code: string) => void;
  /** Marks the last block as still arriving (stream-tail fade). Used by StreamedAnswer. */
  streaming?: boolean;
  /** Rendered at the end of the last block's text (StreamedAnswer's caret). */
  trailing?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

type Align = "left" | "center" | "right";
type Block =
  | { kind: "p"; text: string }
  | { kind: "h"; level: number; text: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "quote"; text: string }
  | { kind: "code"; lang: string; code: string }
  | { kind: "table"; head: string[]; align: Align[]; rows: string[][] };

const FENCE = /^\s*```([\w+#.-]*)\s*$/;
const HEADING = /^(#{1,6})\s+(.*)$/;
const UL = /^\s*[-*+]\s+(.*)$/;
const OL = /^\s*\d+[.)]\s+(.*)$/;
const QUOTE = /^\s*>\s?(.*)$/;
const TABLE_SEP = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;

/** Splits a table row on unescaped pipes outside code spans; `\\|` is a literal pipe. */
function cells(line: string): string[] {
  const t = line.trim();
  const out: string[] = [];
  let cur = "";
  let inCode = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (ch === "\\" && t[i + 1] === "|") { cur += "|"; i++; continue; }
    if (ch === "`") inCode = !inCode;
    if (ch === "|" && !inCode) { out.push(cur.trim()); cur = ""; continue; }
    cur += ch;
  }
  out.push(cur.trim());
  if (t.startsWith("|")) out.shift();
  if (out.length && /(^|[^\\])\|$/.test(t)) out.pop();
  return out;
}

function parseBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  const startsBlock = (n: number) => {
    const l = lines[n];
    return FENCE.test(l) || HEADING.test(l) || UL.test(l) || OL.test(l) || QUOTE.test(l) || (l.includes("|") && n + 1 < lines.length && lines[n + 1].includes("-") && TABLE_SEP.test(lines[n + 1]));
  };
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    let m = FENCE.exec(line);
    if (m) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) body.push(lines[i++]);
      i++; // closing fence (an unterminated fence runs to the end while streaming)
      blocks.push({ kind: "code", lang: m[1], code: body.join("\n") });
      continue;
    }
    if ((m = HEADING.exec(line))) { blocks.push({ kind: "h", level: m[1].length, text: m[2] }); i++; continue; }
    if (line.includes("|") && i + 1 < lines.length && lines[i + 1].includes("-") && TABLE_SEP.test(lines[i + 1])) {
      const head = cells(line);
      const align = cells(lines[i + 1]).map((c): Align => (c.startsWith(":") && c.endsWith(":") ? "center" : c.endsWith(":") ? "right" : "left"));
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) rows.push(cells(lines[i++]));
      blocks.push({ kind: "table", head, align, rows });
      continue;
    }
    if (QUOTE.test(line)) {
      const body: string[] = [];
      while (i < lines.length && (m = QUOTE.exec(lines[i]))) { body.push(m[1]); i++; }
      blocks.push({ kind: "quote", text: body.join(" ") });
      continue;
    }
    const listRe = UL.test(line) ? UL : OL.test(line) ? OL : null;
    if (listRe) {
      const items: string[] = [];
      while (i < lines.length && (m = listRe.exec(lines[i]))) { items.push(m[1]); i++; }
      blocks.push({ kind: listRe === UL ? "ul" : "ol", items });
      continue;
    }
    const para: string[] = [line.trim()];
    i++;
    while (i < lines.length && lines[i].trim() && !startsBlock(i)) para.push(lines[i++].trim());
    blocks.push({ kind: "p", text: para.join(" ") });
  }
  return blocks;
}

const INLINE = /(`[^`\n]+`)|(\*\*\*[^*\n]+\*\*\*)|(\*\*(?=\S)(?:[^*\n]|\*[^*\n]+\*)+?\*\*)|(\*[^*\s][^*\n]*\*)|(\[[^\[\]\n]+\]\((?:[^()\s]|\([^()\s]*\))+\))/;
const LINK = /^\[([^\[\]\n]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)$/;

/** Text nodes only: React escapes everything, nothing is ever injected as HTML. */
function inline(text: string, key = "i"): ReactNode[] {
  const out: ReactNode[] = [];
  let rest = text;
  let n = 0;
  while (rest) {
    const m = INLINE.exec(rest);
    if (!m) { out.push(rest); break; }
    if (m.index > 0) out.push(rest.slice(0, m.index));
    const tok = m[0];
    const k = `${key}-${n++}`;
    if (m[1]) {
      out.push(<code key={k} className="rounded-hz-chip bg-hz-inset px-1 py-px font-hz-mono text-hz-sm">{tok.slice(1, -1)}</code>);
    } else if (m[2]) {
      out.push(<strong key={k} className="font-semibold"><em>{inline(tok.slice(3, -3), k)}</em></strong>);
    } else if (m[3]) {
      out.push(<strong key={k} className="font-semibold">{inline(tok.slice(2, -2), k)}</strong>);
    } else if (m[4]) {
      out.push(<em key={k}>{inline(tok.slice(1, -1), k)}</em>);
    } else {
      const [, label, url] = LINK.exec(tok)!;
      if (isSafeUrl(url)) {
        const external = isExternalUrl(url);
        out.push(
          <a key={k} href={url} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}
            className="rounded-hz-chip text-hz-accent-fg underline-offset-2 hover:underline hz-focus-ring">{label}</a>,
        );
      } else {
        out.push(<Fragment key={k}>{label}</Fragment>); // unsafe scheme: the label survives, the link does not
      }
    }
    rest = rest.slice(m.index + tok.length);
  }
  return out;
}

const LANGS = new Set<string>(["kotlin", "typescript", "tsx", "javascript", "python", "go", "rust", "json", "bash", "diff", "plain"]);
const ALIASES: Record<string, Language> = { kt: "kotlin", ts: "typescript", js: "javascript", py: "python", sh: "bash", shell: "bash", zsh: "bash", rs: "rust", jsx: "tsx" };
function toLanguage(lang: string): Language {
  const l = lang.toLowerCase();
  return LANGS.has(l) ? (l as Language) : ALIASES[l] ?? "plain";
}

function Fence({ lang, code, onCopyCode }: { lang: string; code: string; onCopyCode?: (code: string) => void }) {
  return <CodeBlock code={code} language={toLanguage(lang)} onCopy={onCopyCode} />;
}

const HEADING_CLASS = ["text-hz-xl font-semibold", "text-hz-lg font-semibold", "text-hz-md font-semibold", "text-hz-md font-semibold", "text-hz-base font-semibold", "text-hz-base font-semibold"] as const;
const ALIGN: Record<Align, string> = { left: "text-left", center: "text-center", right: "text-right" };

function renderBlock(b: Block, i: number, tail: boolean, trail: ReactNode, onCopyCode?: (code: string) => void): ReactNode {
  // R86: only the true end of the text fades: an inline span around the last block's inline content, caret outside it.
  const text = (src: string, key: string) => (tail ? <span className="hz-stream-tail">{inline(src, key)}</span> : inline(src, key));
  switch (b.kind) {
    case "h": {
      const H = (`h${Math.min(b.level, 6)}`) as "h1";
      return <H key={i} className={HEADING_CLASS[b.level - 1]}>{text(b.text, `b${i}`)}{trail}</H>;
    }
    case "ul":
      return <ul key={i} className="flex list-disc flex-col gap-1 pl-5 marker:text-hz-fg-subtle">{b.items.map((it, j) => <li key={j}>{j === b.items.length - 1 ? text(it, `b${i}-${j}`) : inline(it, `b${i}-${j}`)}{j === b.items.length - 1 && trail}</li>)}</ul>;
    case "ol":
      return <ol key={i} className="flex list-decimal flex-col gap-1 pl-5 marker:text-hz-fg-muted">{b.items.map((it, j) => <li key={j}>{j === b.items.length - 1 ? text(it, `b${i}-${j}`) : inline(it, `b${i}-${j}`)}{j === b.items.length - 1 && trail}</li>)}</ol>;
    case "quote":
      return <blockquote key={i} className="border-l-2 border-hz-line-strong pl-3 text-hz-fg-muted">{text(b.text, `b${i}`)}{trail}</blockquote>;
    case "code":
      return <Fragment key={i}><Fence lang={b.lang} code={b.code} onCopyCode={onCopyCode} />{trail && <div>{trail}</div>}</Fragment>;
    case "table":
      return (
        <Fragment key={i}>
        <div className="overflow-x-auto rounded-hz-card bg-hz-inset">
          <table className="w-full border-collapse text-hz-base">
            <thead>
              <tr>{b.head.map((h, j) => <th key={j} className={cn("px-3 py-1.5 font-semibold text-hz-fg", ALIGN[b.align[j] ?? "left"])}>{inline(h, `b${i}h${j}`)}</th>)}</tr>
            </thead>
            <tbody>
              {b.rows.map((r, ri) => (
                <tr key={ri} className="hz-hairline-t">
                  {b.head.map((_, j) => <td key={j} className={cn("px-3 py-1.5 text-hz-fg-muted", ALIGN[b.align[j] ?? "left"])}>{inline(r[j] ?? "", `b${i}r${ri}c${j}`)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {trail && <div>{trail}</div>}
        </Fragment>
      );
    default:
      return <p key={i}>{text(b.text, `b${i}`)}{trail}</p>;
  }
}

/** While text is still arriving, an opener on the last line that has not closed yet (`**`, `*`, a backtick) is hidden instead of shown raw. */
function hideDangling(source: string): string {
  const fences = source.match(/^\s*```/gm)?.length ?? 0;
  if (fences % 2 === 1) return source; // inside an open code block everything is literal
  const nl = source.lastIndexOf("\n") + 1;
  let line = source.slice(nl);
  if (line.split("`").length % 2 === 0) { const k = line.lastIndexOf("`"); line = line.slice(0, k) + line.slice(k + 1); return source.slice(0, nl) + line; }
  const bullet = /^\s*(?:[-*+]|\d+[.)])\s+/.exec(line)?.[0].length ?? 0;
  const body = line.slice(bullet);
  const strongs = body.match(/\*\*/g)?.length ?? 0;
  let out = body;
  if (strongs % 2 === 1) { const k = out.lastIndexOf("**"); out = out.slice(0, k) + out.slice(k + 2); }
  const singles = (out.replace(/\*\*/g, "").match(/\*/g)?.length ?? 0);
  if (singles % 2 === 1) { const k = out.lastIndexOf("*"); out = out.slice(0, k) + out.slice(k + 1); }
  return source.slice(0, nl) + line.slice(0, bullet) + out;
}

/** Markdown-lite renderer, no dependencies: paragraphs, bold, italic, code, safe links, lists, quotes, headings, fenced code and tables. Source HTML is escaped, never injected.
 *
 * @example
 * ```tsx
 * const ANSWER = `### Rate lookup moved
 *
 * I moved the rate handling in **InvoiceService.kt** onto \`RateTable\`, so a missing currency now fails fast instead of defaulting to *zero*.
 *
 * - \`RateTable.lookup\` returns the rate or throws \`MissingRateException\`
 * - \`InvoiceService.post\` no longer keeps its own fallback
 * - Two tests cover the missing-rate path
 *
 * > The ledger is untouched until the billing tests pass.`;
 *
 * <Markdown source={ANSWER} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/markdown.md}
 */
export function Markdown(props: MarkdownProps) {
  const demo = isDemo(props, ["streaming", "trailing"]);
  const { source = demo ? DEMO_ANSWER : "", className, onCopyCode, streaming, trailing, ref } = props;
  const blocks = parseBlocks(streaming ? hideDangling(source) : source);
  return (
    <div ref={ref} className={cn("flex min-w-0 flex-col gap-3 text-hz-md text-hz-fg", className)}>
      {blocks.length === 0 && trailing && <p>{trailing}</p>}
      {blocks.map((b, i) => renderBlock(b, i, !!streaming && i === blocks.length - 1, i === blocks.length - 1 ? trailing : null, onCopyCode))}
    </div>
  );
}
