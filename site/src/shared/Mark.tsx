import { useId } from "react";

/** The HorizonUI mark: a keycap with the horizon (the AI gradient sun) on it. Follows the theme through tokens. */
export function Mark({ size = 28, className }: { size?: number; className?: string }) {
  const id = useId();
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}cap`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--color-hz-key-top)" }} />
          <stop offset="1" style={{ stopColor: "var(--color-hz-key-bot)" }} />
        </linearGradient>
        <linearGradient id={`${id}sun`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: "var(--color-hz-ai-1)" }} />
          <stop offset=".55" style={{ stopColor: "var(--color-hz-ai-2)" }} />
          <stop offset="1" style={{ stopColor: "var(--color-hz-ai-3)" }} />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="29" height="29" rx="8.5" fill={`url(#${id}cap)`} style={{ stroke: "var(--color-hz-key-ring)" }} />
      <path d="M8.5 19.5a7.5 7.5 0 0 1 15 0z" fill={`url(#${id}sun)`} />
      <path d="M6.5 19.5h19" style={{ stroke: "var(--color-hz-fg)" }} strokeWidth="2" strokeLinecap="round" />
      <path d="M10.5 23.5h11" style={{ stroke: "var(--color-hz-fg)" }} strokeOpacity=".35" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
