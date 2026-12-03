import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { FileIcon } from "../../icons/fileTypes";
import type { FileKind } from "../../icons/fileTypes";
import { isDemo } from "../../lib/demo";

export interface PathBarSegment { label: string; kind?: FileKind; icon?: ReactNode }
export interface PathBarProps {
  /** Default: billing › service › InvoiceService › post(). The last segment is the current location. */
  segments?: PathBarSegment[];
  className?: string;
  ref?: Ref<HTMLElement>;
}

const DEFAULT_SEGMENTS: PathBarSegment[] = [
  { label: "billing", kind: "module" },
  { label: "service", kind: "folder" },
  { label: "InvoiceService", kind: "kotlin" },
  { label: "post()" },
];

/** The code location above the editor: module, package, file and symbol. Not interactive.
 *
 * @example
 * ```tsx
 * const shell = "overflow-hidden rounded-hz-tray bg-hz-surface shadow-hz-2";
 *
 * const cap = "text-hz-xs text-hz-fg-subtle";
 *
 * <>
 *   <span className={cap}>Module › folder › class › function</span>
 *   <div className={shell}><PathBar /></div>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/path-bar.md}
 */
export function PathBar(props: PathBarProps) {
  const demo = isDemo(props);
  const { segments = demo ? DEFAULT_SEGMENTS : [], className, ref } = props;
  return (
    <nav ref={ref} aria-label="Code path" className={cn("flex h-7 shrink-0 items-center border-y border-hz-line-soft px-4 text-hz-sm text-hz-fg-muted", className)}>
      <ol className="flex min-w-0 items-center gap-1.5">
        {segments.map((s, i) => {
          const last = i === segments.length - 1;
          return (
            <li key={i} aria-current={last ? "location" : undefined} className={cn("flex min-w-0 items-center gap-1.5", last && "text-hz-fg")}>
              {i > 0 && <Icons.ChevronRight aria-hidden="true" className="size-3 shrink-0 text-hz-fg-subtle" />}
              {s.icon ?? (s.kind ? <FileIcon kind={s.kind} size={14} /> : null)}
              <span className="truncate">{s.label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
