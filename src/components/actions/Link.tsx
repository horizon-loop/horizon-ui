import type { AnchorHTMLAttributes, Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { isDemo } from "../../lib/demo";

export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Opens in a new tab with `rel="noopener noreferrer"` and shows an external-link glyph. */
  external?: boolean;
  /** Quiet colour for secondary navigation. */
  muted?: boolean;
  ref?: Ref<HTMLAnchorElement>;
}

/** Inline text link.
 *
 * @example
 * ```tsx
 * <>
 *   <Link href="#">Open documentation</Link>
 *   <Link href="https://example.com" external>Release notes</Link>
 *   <Link href="#" muted>Skip for now</Link>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/link.md}
 */
export function Link(props: LinkProps) {
  const demo = isDemo(props);
  const { external, muted, className, children = demo ? "Open documentation" : undefined, ref, ...rest } = props;
  return (
    <a
      ref={ref}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={cn(
        "inline-flex items-center gap-1 rounded-hz-chip underline-offset-2 hover:underline hz-focus-ring",
        muted ? "text-hz-fg-muted hover:text-hz-fg" : "text-hz-accent-fg",
        className,
      )}
      {...rest}
    >
      {children}
      {external && <Icons.ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />}
    </a>
  );
}
