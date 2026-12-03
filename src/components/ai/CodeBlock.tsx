import { useEffect, useRef, useState } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { highlight, SYNTAX_CLASS } from "../../lib/highlight";
import type { CodeLine, Language } from "../../lib/highlight";
import { TONE_FG } from "../../lib/tone";
import * as Icons from "../../icons/index";
import { FileIcon, fileKindFromName } from "../../icons/fileTypes";
import { Button } from "../actions/Button";
import { Badge } from "../data/Badge";
import { DEMO_CODE } from "./fixtures";
import { isDemo } from "../../lib/demo";

export interface CodeBlockProps {
  /** Source text, tokenized with `language`. With neither `code` nor `lines` the demo snippet is shown. */
  code?: string;
  language?: Language;
  filename?: string;
  /** Pre-tokenized lines. Wins over `code`. */
  lines?: CodeLine[];
  /** `diff` colours added and removed lines (from `lines`, or from `+`/`-` prefixes in `code`). */
  variant?: "code" | "diff";
  showLineNumbers?: boolean;
  /** Pixels. The body scrolls past it. */
  maxHeight?: number;
  wrap?: boolean;
  /** Called with the code when Copy is pressed, before the clipboard write. */
  onCopy?: (code: string) => void;
  /** Shows an Apply button. */
  onApply?: () => void;
  /** Shows an Insert button. */
  onInsert?: () => void;
  /** Accessible name of the scrollable code region. Default: "<file> source" or "Code". */
  label?: string;
  /** Swaps Apply for an Applied badge. */
  applied?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const DIFF_LINE = { add: "bg-hz-success-tint", remove: "bg-hz-danger-tint" } as const;
const DEMO = { code: DEMO_CODE, language: "kotlin" as Language, filename: "RateTable.kt" };

/** The text of a set of lines, one per row (what Copy writes). */
const textOf = (lines: CodeLine[]) => lines.map((l) => l.tokens.map((t) => t.text).join("")).join("\n");

/**
 * A fenced code surface: a panel header with the file, the language and Copy / Apply / Insert, over a syntax-coloured body.
 * Copy writes to the clipboard when one exists and announces "Copied" once through a status region.
 *
 * @example
 * ```tsx
 * <CodeBlock />
 * ```
 * @see {@link https://horizonui.dev/docs/components/code-block.md}
 */
export function CodeBlock(props: CodeBlockProps) {
  const demo = isDemo(props, ["variant", "showLineNumbers", "maxHeight", "wrap", "applied"]);
  const {
    code, language, filename, lines, variant = "code", showLineNumbers = false, maxHeight, wrap = false, onCopy, onApply, onInsert, applied = false, label, className, ref,
  } = props;
  const lang: Language = language ?? (demo ? DEMO.language : variant === "diff" ? "diff" : "plain");
  const name = filename ?? (demo ? DEMO.filename : undefined);
  const source = code ?? (demo ? DEMO.code : lines ? textOf(lines) : "");
  const rows = lines ?? highlight(source, lang);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = () => {
    onCopy?.(source);
    const write = navigator.clipboard?.writeText(source);
    if (!write) return; // no clipboard (insecure context, old webview): nothing was copied, so nothing is announced
    write.then(
      () => {
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1500);
      },
      () => {},
    );
  };

  return (
    <div ref={ref} role="group" aria-label={name ?? `${lang} code`} data-hz-code-block="" className={cn("flex min-w-0 flex-col overflow-hidden rounded-hz-card bg-hz-inset text-hz-fg", className)}>
      <div className="flex h-8 shrink-0 items-center gap-2 bg-hz-panel pl-3 pr-1.5">
        {name && <FileIcon kind={fileKindFromName(name)} />}
        {name && <span className="min-w-0 truncate text-hz-sm font-medium text-hz-fg">{name}</span>}
        <span className={cn("hz-caps shrink-0 text-hz-xs text-hz-fg-subtle", name ? "" : "text-hz-fg-muted")}>{lang === "plain" ? "text" : lang}</span>
        <span className="flex-1" />
        {applied && <Badge tone="success" size="sm" icon={<Icons.Check aria-hidden="true" />}>Applied</Badge>}
        <span role="status" className="sr-only">{copied ? "Copied" : ""}</span>
        <Button size="sm" variant="ghost" aria-label="Copy code" onClick={copy} leading={copied ? <Icons.Check aria-hidden="true" className={cn("hz-animate-fade-in", TONE_FG.success)} /> : <Icons.Copy aria-hidden="true" />}>
          <span aria-hidden="true">{copied ? "Copied" : "Copy"}</span>
        </Button>
        {onInsert && <Button size="sm" variant="ghost" onClick={onInsert}>Insert</Button>}
        {onApply && !applied && <Button size="sm" variant="ai" onClick={onApply}>Apply</Button>}
      </div>
      <pre
        tabIndex={0}
        role="region"
        aria-label={label ?? (name ? `${name} source` : "Code")}
        style={maxHeight !== undefined ? { maxHeight } : undefined}
        className="min-h-0 overflow-auto py-2.5 font-hz-mono text-hz-sm leading-5 hz-focus-ring hz-scrollbar"
      >
        <code className={cn("block", wrap ? "" : "min-w-max")}>
          {rows.map((line, i) => {
            const diff = variant === "diff" ? line.diff : undefined;
            return (
              <span key={i} data-diff={diff} className={cn("flex", diff && DIFF_LINE[diff])}>
                {showLineNumbers && <span data-line-number="" aria-hidden="true" className="w-9 shrink-0 select-none pr-3 text-right text-hz-xs text-hz-fg-subtle hz-tabular">{i + 1}</span>}
                <span className={cn("min-w-0 flex-1 px-3", showLineNumbers && "pl-0", wrap ? "whitespace-pre-wrap break-words" : "whitespace-pre")}>
                  {line.tokens.length === 0
                    ? " "
                    : line.tokens.map((t, ti) => <span key={ti} className={SYNTAX_CLASS[t.kind ?? "plain"]}>{t.text}</span>)}
                </span>
                {i < rows.length - 1 && "\n"}
              </span>
            );
          })}
        </code>
      </pre>
    </div>
  );
}
