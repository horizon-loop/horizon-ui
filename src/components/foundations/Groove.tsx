import { cn } from "../../lib/cn";

export interface GrooveProps {
  orientation?: "vertical" | "horizontal";
  className?: string;
  ref?: React.Ref<HTMLSpanElement>;
}

/** Separator between groups inside a Tray: one 1px groove line. Vertical 1 x 18px (it never reaches the tray's lit edge), horizontal full width.
 *
 * @example
 * ```tsx
 * <Tray>
 *   <Key icon={<Icons.PanelLeft />} label="Toggle sidebar" />
 *   <Key icon={<Icons.Search />} label="Search" />
 *   <Groove />
 *   <Key icon={<Icons.Play />} label="Run" />
 *   <Key icon={<Icons.Debug />} label="Debug" />
 *   <Groove />
 *   <Key icon={<Icons.Settings />} label="Settings" />
 * </Tray>
 * ```
 * @see {@link https://horizonui.dev/docs/components/groove.md}
 */
export function Groove({ orientation = "vertical", className, ref }: GrooveProps) {
  return orientation === "vertical" ? (
    <span ref={ref} role="separator" aria-orientation="vertical" className={cn("block h-4.5 w-px shrink-0 rounded-full bg-hz-groove", className)} />
  ) : (
    <span ref={ref} role="separator" aria-orientation="horizontal" className={cn("block h-px w-full shrink-0 bg-hz-groove", className)} />
  );
}
