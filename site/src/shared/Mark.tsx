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

export function GitHubGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 .5C5.7.5.5 5.7.5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.4-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6 4.6-1.5 7.9-5.8 7.9-10.9C23.5 5.7 18.3.5 12 .5z" />
    </svg>
  );
}
