import type { ReactNode } from "react";

/** Text with fuzzy-match ranges emphasised (internal; used by CommandPalette and SettingsLayout). */
export function Highlight({ text, ranges }: { text: string; ranges: [number, number][] }) {
  if (!ranges.length) return <>{text}</>;
  const out: ReactNode[] = [];
  let at = 0;
  ranges.forEach(([s, e], i) => {
    if (s > at) out.push(text.slice(at, s));
    out.push(<span key={i} className="font-semibold underline decoration-hz-success decoration-2 underline-offset-2">{text.slice(s, e)}</span>);
    at = e;
  });
  if (at < text.length) out.push(text.slice(at));
  return <>{out}</>;
}
