/* The benchmark page's charts: plain SVG drawn at the card's measured width (the viewBox is the width in px), so text
 * stays 11-12px on a phone and a desktop alike. Colours are the HorizonUI categorical tokens; text is the theme's. */
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

/** The element's content width, kept current. */
function useWidth(): [(el: HTMLElement | null) => void, number] {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return [setEl, w];
}

/** An SVG as wide as its box, as tall as `height(width)`; `label` is what a screen reader hears instead. */
export function Chart({ label, height, children }: { label: string; height: (w: number) => number; children: (w: number, h: number) => ReactNode }) {
  const [ref, w] = useWidth();
  const h = w ? height(w) : 0;
  return (
    <div ref={ref} className="bn-chart" role="img" aria-label={label}>
      {w > 0 && <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">{children(w, h)}</svg>}
    </div>
  );
}

/** A legend under a chart: a swatch per series. `light` draws the swatch as a bar's lighter extension. */
export function Legend({ items }: { items: { label: ReactNode; color: string; light?: boolean; dot?: boolean }[] }) {
  return (
    <ul className="bn-legend">
      {items.map((it, i) => (
        <li key={i}><i data-dot={it.dot || undefined} style={{ background: it.color, opacity: it.light ? 0.35 : 1 }} />{it.label}</li>
      ))}
    </ul>
  );
}

/* ---------- horizontal bars: stacked segments, one or more bars per row ---------- */
export interface Seg { value: number; color: string; light?: boolean; title?: string }
export interface BarRow { key: string; label: string; sub?: string; strong?: boolean; bars: { segs: Seg[]; text?: ReactNode }[] }

const BAR = 10;
const BAR_GAP = 4;
/** Below this width a row's label sits above its bars instead of beside them. */
const NARROW = 460;

/** Rows of horizontal bars on one scale. Wide: label (and caption) left, bars right. Narrow: label over the bars. */
export function HBars({ rows, max, ticks, tick = String, labelW = 200, label, track, barH = BAR }: {
  rows: BarRow[]; max: number; ticks?: number[]; tick?: (v: number) => string; labelW?: number; label: string;
  /** Draw a faint track to `max` behind each bar. */
  track?: boolean; barH?: number;
}) {
  const axis = ticks ? 22 : 4;
  const inner = (r: BarRow) => r.bars.length * barH + (r.bars.length - 1) * BAR_GAP;
  const rowH = (r: BarRow, wide: boolean) => (wide ? Math.max(r.sub ? 40 : 26, inner(r) + 14) : 20 + inner(r) + 14);
  const height = (w: number) => axis + rows.reduce((s, r) => s + rowH(r, w >= NARROW), 0) + 4;
  return (
    <Chart label={label} height={height}>
      {(w, h) => {
        const wide = w >= NARROW;
        const x0 = wide ? labelW : 0;
        const span = w - x0 - 64;
        const X = (v: number) => (Math.min(v, max) / max) * span;
        let y = axis;
        return (
          <>
            {ticks?.map((t) => (
              <g key={t}>
                <line className="bn-grid" x1={x0 + X(t)} x2={x0 + X(t)} y1={axis - 4} y2={h} />
                <text className="bn-num" x={x0 + X(t)} y={12} textAnchor={t === 0 ? "start" : "middle"}>{tick(t)}</text>
              </g>
            ))}
            {rows.map((r) => {
              const top = y;
              const rh = rowH(r, wide);
              y += rh;
              const by = wide ? top + (rh - inner(r)) / 2 : top + 20;
              return (
                <g key={r.key}>
                  {wide ? (
                    <>
                      <text className={r.strong ? "bn-fg bn-strong" : "bn-fg"} x={0} y={top + rh / 2 + (r.sub ? -2 : 4)}>{r.label}</text>
                      {r.sub && <text className="bn-sub" x={0} y={top + rh / 2 + 13}>{r.sub}</text>}
                    </>
                  ) : (
                    <text x={0} y={top + 14}>
                      <tspan className={r.strong ? "bn-fg bn-strong" : "bn-fg"}>{r.label}</tspan>
                      {r.sub && <tspan className="bn-sub">{`  ${r.sub}`}</tspan>}
                    </text>
                  )}
                  {r.bars.map((b, i) => {
                    const yy = by + i * (barH + BAR_GAP);
                    let acc = 0;
                    return (
                      <g key={i}>
                        {track && <rect className="bn-track" x={x0} y={yy} width={X(max)} height={barH} rx={barH / 2 - 1} />}
                        {b.segs.map((s, j) => {
                          const x = x0 + X(acc);
                          acc += s.value;
                          const width = Math.max(0, X(acc) - (x - x0) - (j < b.segs.length - 1 ? 1 : 0));
                          return width > 0 && (
                            <rect key={j} x={x} y={yy} width={width} height={barH} rx={Math.min(3, width / 2)} fill={s.color} fillOpacity={s.light ? 0.35 : 1}>
                              {s.title && <title>{s.title}</title>}
                            </rect>
                          );
                        })}
                        {b.text !== undefined && <text className="bn-num" x={x0 + X(acc) + 8} y={yy + barH / 2 + 4}>{b.text}</text>}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </>
        );
      }}
    </Chart>
  );
}

/* ---------- scatter: labelled points, an optional lane for points without an x value ---------- */
export interface Pt { key: string; label: string; x: number | null; y: number; color: string; title: string }
export interface Axis { min: number; max: number; ticks: number[]; fmt: (v: number) => string; log?: boolean; title: string }

interface Box { x: number; y: number; w: number; h: number }
const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/** Label offsets tried in order: right, left, above, below, then the corners. */
const SPOTS: [number, number, "start" | "end" | "middle"][] = [
  [9, 4, "start"], [-9, 4, "end"], [0, -10, "middle"], [0, 18, "middle"], [8, -9, "start"], [8, 16, "start"], [-8, -9, "end"], [-8, 16, "end"],
];

export function Scatter({ points, x, y, lane, label }: { points: Pt[]; x: Axis; y: Axis; lane?: string; label: string }) {
  return (
    <Chart label={label} height={(w) => (w < NARROW ? 320 : 400)}>
      {(w, h) => {
        const narrow = w < NARROW;
        const pl = 40, pr = 8, pt = 26, pb = 44;
        const laneW = lane && points.some((p) => p.x === null) ? (narrow ? 78 : 132) : 0;
        const px0 = pl, px1 = w - pr - (laneW ? laneW + 12 : 0);
        const t = (v: number, a: Axis) => (a.log ? (Math.log10(v) - Math.log10(a.min)) / (Math.log10(a.max) - Math.log10(a.min)) : (v - a.min) / (a.max - a.min));
        const X = (v: number) => px0 + t(v, x) * (px1 - px0);
        const Y = (v: number) => pt + (1 - t(v, y)) * (h - pt - pb);
        const laneX0 = px1 + 12;
        const lanePts = points.filter((p) => p.x === null);
        const placed = points.map((p) => ({
          p,
          cx: p.x === null ? laneX0 + ((lanePts.indexOf(p) + 1) * laneW) / (lanePts.length + 1) : X(p.x),
          cy: Y(p.y),
        }));
        // Labels: greedy, best points first; a label that fits nowhere is dropped (the point keeps its tooltip).
        // Points and the y axis title are taken; labels stay right of the y tick labels and above the x axis.
        const taken: Box[] = [...placed.map((q) => ({ x: q.cx - 6, y: q.cy - 6, w: 12, h: 12 })), { x: 0, y: 0, w: pl + y.title.length * 6.2, h: 16 }];
        const bounds = { x0: pl - 2, x1: w, y0: 0, y1: h - pb + 4 };
        const labels = new Map<string, { x: number; y: number; anchor: "start" | "end" | "middle" }>();
        for (const q of [...placed].sort((a, b) => b.p.y - a.p.y)) {
          const tw = q.p.label.length * 6.1;
          for (const [dx, dy, anchor] of SPOTS) {
            const lx = q.cx + dx, ly = q.cy + dy;
            const box = { x: anchor === "start" ? lx : anchor === "end" ? lx - tw : lx - tw / 2, y: ly - 10, w: tw, h: 13 };
            if (box.x < bounds.x0 || box.x + box.w > bounds.x1 || box.y < bounds.y0 || box.y + box.h > bounds.y1) continue;
            if (taken.some((b) => hit(b, box))) continue;
            taken.push(box);
            labels.set(q.p.key, { x: lx, y: ly, anchor });
            break;
          }
        }
        return (
          <>
            {y.ticks.map((v) => (
              <g key={v}>
                <line className="bn-grid" x1={px0} x2={laneW ? w - pr : px1} y1={Y(v)} y2={Y(v)} />
                <text className="bn-num" x={pl - 6} y={Y(v) + 4} textAnchor="end">{y.fmt(v)}</text>
              </g>
            ))}
            {x.ticks.map((v) => (
              <g key={v}>
                <line className="bn-grid" x1={X(v)} x2={X(v)} y1={pt} y2={h - pb} />
                <text className="bn-num" x={X(v)} y={h - pb + 16} textAnchor="middle">{x.fmt(v)}</text>
              </g>
            ))}
            <text className="bn-sub" x={(px0 + px1) / 2} y={h - 6} textAnchor="middle">{x.title}</text>
            <text className="bn-sub" x={pl - 6} y={12}>{y.title}</text>
            {laneW > 0 && (
              <>
                <rect className="bn-lane" x={laneX0} y={pt} width={laneW} height={h - pt - pb} rx={8} />
                <text className="bn-sub" x={laneX0 + laneW / 2} y={h - pb + 16} textAnchor="middle">{narrow ? "no price" : "no per-token price"}</text>
              </>
            )}
            {placed.map(({ p, cx, cy }) => (
              <circle key={p.key} className="bn-pt" cx={cx} cy={cy} r={5.5} fill={p.color}><title>{p.title}</title></circle>
            ))}
            {placed.map(({ p }) => {
              const l = labels.get(p.key);
              return l && <text key={p.key} className="bn-fg bn-pl" x={l.x} y={l.y} textAnchor={l.anchor}>{p.label}</text>;
            })}
          </>
        );
      }}
    </Chart>
  );
}

/* ---------- heatmap: rows × columns of shares, shaded by value ---------- */
export function Heatmap({ rows, cols, label, color }: { rows: { key: string; label: string; strong?: boolean; cells: number[] }[]; cols: string[]; label: string; color: string }) {
  const CELL = 28;
  const labelW = (w: number) => (w >= NARROW ? 190 : 124);
  const head = (w: number) => ((w - labelW(w)) / cols.length < 70 ? 62 : 28);
  return (
    <Chart label={label} height={(w) => head(w) + rows.length * CELL + 4}>
      {(w) => {
        const lw = labelW(w);
        // A label longer than its column is cut to fit (≈6px a character), the full one in the row's tooltips.
        const fit = (s: string) => (s.length * 6.2 > lw - 8 ? `${s.slice(0, Math.floor((lw - 8) / 6.2) - 1)}…` : s);
        const cw = (w - lw) / cols.length;
        const hh = head(w);
        const tilt = hh > 28;
        return (
          <>
            {cols.map((c, i) => {
              const cx = lw + i * cw + cw / 2;
              return tilt
                ? <text key={c} className="bn-sub" x={cx - 4} y={hh - 8} transform={`rotate(-40 ${cx - 4} ${hh - 8})`}>{c}</text>
                : <text key={c} className="bn-sub" x={cx} y={hh - 10} textAnchor="middle">{c}</text>;
            })}
            {rows.map((r, ri) => {
              const y = hh + ri * CELL;
              return (
                <g key={r.key}>
                  <text className={r.strong ? "bn-fg bn-strong" : "bn-fg"} x={0} y={y + CELL / 2 + 4}>{fit(r.label)}<title>{r.label}</title></text>
                  {r.cells.map((v, ci) => (
                    <g key={ci}>
                      <rect x={lw + ci * cw + 1.5} y={y + 1.5} width={cw - 3} height={CELL - 3} rx={5} fill={color} fillOpacity={Math.max(0.05, Math.min(0.62, ((v - 0.4) / 0.6) * 0.62))}>
                        <title>{`${r.label} · ${cols[ci]}: ${Math.round(v * 100)}% valid`}</title>
                      </rect>
                      <text className={v === 1 ? "bn-num bn-fg" : "bn-num"} x={lw + ci * cw + cw / 2} y={y + CELL / 2 + 4} textAnchor="middle">{Math.round(v * 100)}</text>
                    </g>
                  ))}
                </g>
              );
            })}
          </>
        );
      }}
    </Chart>
  );
}
