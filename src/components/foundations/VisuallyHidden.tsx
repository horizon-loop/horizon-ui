import { cn } from "../../lib/cn";
import { isDemo } from "../../lib/demo";

/** Text for screen readers only: kept in the accessibility tree, hidden on screen (an icon-only control's label, a state a colour already shows).
 *
 * @example
 * ```tsx
 * const iconBtn = "hz-key rounded-hz-key size-hz-key inline-flex items-center justify-center text-hz-fg";
 *
 * <Inline gap={3}>
 *   <button type="button" className={iconBtn}>
 *     <Icons.Play size={16} />
 *     <VisuallyHidden>Run tests</VisuallyHidden>
 *   </button>
 *   <Stack gap={1}>
 *     <span className="text-hz-sm text-hz-fg">Icon-only key</span>
 *     <span className="text-hz-xs text-hz-fg-muted">Screen readers announce “Run tests”</span>
 *   </Stack>
 * </Inline>
 * ```
 * @see {@link https://horizonui.dev/docs/components/visually-hidden.md}
 */
export function VisuallyHidden(props: { children?: React.ReactNode; className?: string; ref?: React.Ref<HTMLSpanElement> }) {
  const { children = isDemo(props) ? "Hidden label" : undefined, className, ref } = props;
  return <span ref={ref} className={cn("sr-only", className)}>{children}</span>;
}
