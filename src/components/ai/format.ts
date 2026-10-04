/** Compact token counts: 840, 1.2k, 84.2k, 200k, 1.24M. */
export function formatTokens(n: number): string {
  const abs = Math.abs(n);
  if (abs < 1000) return String(Math.round(n));
  const k = +(n / 1000).toFixed(1);
  if (Math.abs(k) < 1000) return `${k}k`;
  return `${+(n / 1_000_000).toFixed(2)}M`;
}
