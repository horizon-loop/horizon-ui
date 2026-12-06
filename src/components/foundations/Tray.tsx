import { cn } from "../../lib/cn";

const PAD = { sm: "p-1.5", md: "p-hz-tray-pad" } as const;
/* key: card 12, tray: 16, full: a pill (one-row toolbars of round keys, concentric by construction). */
const RADIUS = { key: "rounded-hz-card", tray: "rounded-hz-tray", full: "rounded-full" } as const;

export interface TrayProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: keyof typeof PAD;
  radius?: keyof typeof RADIUS;
  ref?: React.Ref<HTMLDivElement>;
}

/** Raised tactile container for toolbars, action bars and palettes.
 *
 * @example
 * ```tsx
 * <Tray>
 *   <Key icon={<Icons.PanelLeft />} label="Toggle sidebar" />
 *   <Key icon={<Icons.Search />} label="Search" />
 *   <Groove />
 *   <Key icon={<Icons.Play />} label="Run" />
 *   <Key icon={<Icons.Build />} label="Build" pressed />
 *   <Groove />
 *   <Kbd keys={["⌘", "K"]} size="md" />
 * </Tray>
 * ```
 * @see {@link https://horizonui.dev/docs/components/tray.md}
 */
export function Tray({ padding = "md", radius = "tray", className, children, ref, ...rest }: TrayProps) {
  return (
    <div ref={ref} className={cn("hz-tray inline-flex items-center gap-2", PAD[padding], RADIUS[radius], className)} {...rest}>
      {children ?? (
        <>
          <span className="hz-key rounded-hz-key size-hz-key" />
          <span className="hz-key rounded-hz-key size-hz-key" />
          <span className="hz-key rounded-hz-key size-hz-key" />
        </>
      )}
    </div>
  );
}
