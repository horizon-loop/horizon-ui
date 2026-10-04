import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { isExternalUrl, isSafeUrl } from "./safeUrl";

/** A source pill: an anchor when the url is safe (external ones open in a new tab without a referrer), a plain span otherwise. Internal. */
export function SourceChip({ url, className, children }: { url?: string; className: string; children: ReactNode }) {
  if (!isSafeUrl(url)) return <span className={className}>{children}</span>;
  const external = isExternalUrl(url);
  return (
    <a href={url} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined} className={cn(className, "hz-transition hover:bg-hz-hover hz-focus-ring")}>
      {children}
    </a>
  );
}
