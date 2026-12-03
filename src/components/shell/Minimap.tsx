import type { Ref } from "react";
import { cn } from "../../lib/cn";
import type { CodeLine, SyntaxKind } from "../../lib/highlight";
import { DEMO_CODE_LINES } from "./fixtures";
import { isDemo } from "../../lib/demo";

export interface MinimapProps {
  /** Default: the demo source. */
  lines?: CodeLine[];
  /** 1-based inclusive range currently visible in the editor. Default: the first 12 lines. */
  viewport?: { from: number; to: number };
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const BAR: Record<SyntaxKind, string> = {
  plain: "bg-hz-fg",
  keyword: "bg-hz-syn-keyword",
  string: "bg-hz-syn-string",
  number: "bg-hz-syn-number",
  comment: "bg-hz-syn-comment",
  doc: "bg-hz-syn-doc",
  function: "bg-hz-syn-function",
  type: "bg-hz-syn-type",
  constant: "bg-hz-syn-constant",
  field: "bg-hz-syn-field",
  annotation: "bg-hz-syn-annotation",
  operator: "bg-hz-syn-operator",
  tag: "bg-hz-syn-tag",
};
/** Pixels per character, and the vertical pitch of one line (2px bar plus 1px gap). */
const CHAR = 0.8;
const PITCH = 3;

/** A 64px overview of a file: one 2px row per line made of token-coloured bars, with the visible range as a lighter rect. Decorative.
 *
 * @example
 * ```tsx
 * <>
 *   <div className="mb-2 text-hz-xs text-hz-fg-subtle">Inside CodeEditor (showMinimap)</div>
 *   <div className="flex flex-col overflow-hidden rounded-hz-tray bg-hz-surface shadow-hz-2" style={{ height: 300, maxWidth: 640 }}>
 *     <CodeEditor className="flex-1" showMinimap fontSize={12} />
 *   </div>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/minimap.md}
 */
export function Minimap(props: MinimapProps) {
  const demo = isDemo(props, ["viewport"]);
  const { lines = demo ? DEMO_CODE_LINES : [], viewport = demo ? { from: 1, to: 12 } : undefined, className, ref } = props;
  return (
    <div ref={ref} aria-hidden="true" data-minimap className={cn("w-16 shrink-0 overflow-hidden p-2", className)}>
      <div className="relative">
        {viewport && <div
          data-minimap-viewport
          className="absolute inset-x-0 rounded-hz-chip bg-hz-hover"
          style={{ top: (viewport.from - 1) * PITCH, height: Math.max(1, viewport.to - viewport.from + 1) * PITCH }}
        />}
        {lines.map((line, i) => (
          <div key={i} data-minimap-row className="relative mb-px flex h-0.5 overflow-hidden opacity-40">
            {line.tokens.map((t, j) => {
              const body = t.text.trim().length;
              const lead = t.text.length - t.text.trimStart().length;
              const trail = t.text.length - lead - body;
              return (
                <span key={j} className="flex shrink-0">
                  {lead > 0 && <span style={{ width: lead * CHAR }} />}
                  {body > 0 && <span className={BAR[t.kind ?? "plain"]} style={{ width: body * CHAR }} />}
                  {trail > 0 && <span style={{ width: trail * CHAR }} />}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
