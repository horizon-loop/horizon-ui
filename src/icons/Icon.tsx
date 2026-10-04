import type { SVGProps } from "react";
import type { LucideIcon } from "lucide-react";

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "children" | "ref"> { size?: number; strokeWidth?: number }

/** Wraps a Lucide icon with HorizonUI defaults so apps depend on HorizonUI names. */
export function wrapIcon(name: string, Lucide: LucideIcon) {
  function Icon({ size = 16, strokeWidth = 1.6, ...rest }: IconProps) {
    const labelled = rest["aria-label"] !== undefined;
    return (
      <Lucide
        size={size}
        strokeWidth={strokeWidth}
        absoluteStrokeWidth={false}
        aria-hidden={labelled ? undefined : true}
        role={labelled ? "img" : undefined}
        focusable="false"
        {...(rest as object)}
      />
    );
  }
  Icon.displayName = `Icons.${name}`;
  return Icon;
}
