import type { Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { CAT_BG, type CatColor } from "./cat";
import { isDemo } from "../../lib/demo";

export interface TagProps {
  children?: React.ReactNode;
  /** Adds a leading categorical dot. */
  color?: CatColor;
  /** Shows a remove button labelled "Remove <text>". */
  onRemove?: () => void;
  icon?: React.ReactNode;
  className?: string;
  ref?: Ref<HTMLSpanElement>;
}

/** Neutral label chip with an optional categorical dot, icon and remove button.
 *
 * @example
 * ```tsx
 * <>
 *   <Tag>frontend</Tag>
 *   <Tag>billing</Tag>
 *   <Tag>infra</Tag>
 *   <Tag>needs-review</Tag>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/tag.md}
 */
export function Tag(props: TagProps) {
  const demo = isDemo(props);
  const { children = demo ? "frontend" : undefined, color, onRemove, icon, className, ref } = props;
  const text = typeof children === "string" || typeof children === "number" ? String(children) : "tag";
  return (
    <span ref={ref} className={cn("inline-flex h-5.5 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-hz-hover-2 px-2.5 text-hz-sm text-hz-fg-muted [&_svg]:size-3", className)}>
      {color && <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", CAT_BG[color])} />}
      {icon}
      {children}
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${text}`}
          onClick={onRemove}
          className="-mr-0.5 flex size-3.5 items-center justify-center rounded-full text-hz-fg-subtle hz-transition hover:text-hz-fg hz-focus-ring"
        >
          <Icons.Close aria-hidden="true" size={12} />
        </button>
      )}
    </span>
  );
}
