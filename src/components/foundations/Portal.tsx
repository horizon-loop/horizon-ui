import { Portal as RPortal } from "radix-ui";
import { useHorizon } from "./HorizonProvider";

/** Portals children while re-wrapping them in the current theme, density and scale.
 *
 * @example
 * ```tsx
 * // Renders into document.body (or `container`), still in the dark theme.
 * <HorizonProvider theme="dark">
 *   <Portal>
 *     <Badge tone="success" variant="soft">42 tests passed</Badge>
 *   </Portal>
 * </HorizonProvider>
 * ```
 * @see {@link https://horizonui.dev/docs/components/portal.md}
 */
export function Portal({ children, container }: { children?: React.ReactNode; container?: HTMLElement | null }) {
  const { theme, density, scale, reducedMotion } = useHorizon();
  const wrapped = (
    <div data-hz-theme={theme} data-hz-density={density} data-hz-scale={scale} data-hz-reduced-motion={reducedMotion ? "true" : undefined} className="hz-root contents">
      {children}
    </div>
  );
  // Check-only: scripts/check-classes.tsx sets this so static markup includes overlay content (ruling R31).
  if ((globalThis as { __HZ_INLINE_PORTAL__?: boolean }).__HZ_INLINE_PORTAL__) return wrapped;
  return <RPortal.Root container={container}>{wrapped}</RPortal.Root>;
}
