/** Rounded polyline: each interior corner becomes a quadratic curve that starts and ends `r` px away (or half a segment). */
export function roundedPath(points: [number, number][], r: number): string {
  const pts = points.filter((p, i) => i === 0 || p[0] !== points[i - 1][0] || p[1] !== points[i - 1][1]);
  if (pts.length < 2) return "";
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1];
    const la = Math.hypot(ax - bx, ay - by), lc = Math.hypot(cx - bx, cy - by);
    const k = Math.min(r, la / 2, lc / 2);
    d += ` L${+(bx + ((ax - bx) / la) * k).toFixed(2)} ${+(by + ((ay - by) / la) * k).toFixed(2)} Q${bx} ${by} ${+(bx + ((cx - bx) / lc) * k).toFixed(2)} ${+(by + ((cy - by) / lc) * k).toFixed(2)}`;
  }
  const last = pts[pts.length - 1];
  return `${d} L${last[0]} ${last[1]}`;
}
