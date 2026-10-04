import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { setRefs } from "../../lib/setRefs";
import { FLOW_STATUS_TEXT } from "../../lib/stepStatus";
import { TONE_RING } from "../../lib/tone";
import { useRoving } from "../../lib/useRoving";
import * as Icons from "../../icons/index";
import { StatusDot } from "../data/StatusDot";
import { DEMO_FLOW } from "./fixtures";
import { useMotionReduced } from "../../lib/useMotionReduced";
import { isDemo } from "../../lib/demo";

export interface FlowNode { id: string; label: string; kind?: "trigger" | "agent" | "tool" | "condition" | "output"; status?: "idle" | "running" | "done" | "error"; detail?: string }
export interface FlowEdge { from: string; to: string; label?: string }
export interface WorkflowGraphProps {
  nodes?: FlowNode[];
  edges?: FlowEdge[];
  direction?: "vertical" | "horizontal";
  onNodeClick?: (id: string) => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/* Literal maps only: Tailwind must see every class spelled out. */
/** The fade is always on the scroller; its widths are custom properties (0 when nothing is clipped). */
const FADE = "[mask-image:linear-gradient(to_right,transparent,oklch(0%_0_0)_var(--hz-fade-l),oklch(0%_0_0)_calc(100%_-_var(--hz-fade-r)),transparent)]";
const KIND_ICON: Record<NonNullable<FlowNode["kind"]>, ReactNode> = {
  trigger: <Icons.Zap />, agent: <Icons.Sparkles />, tool: <Icons.Tool />, condition: <Icons.GitBranch />, output: <Icons.Flag />,
};
const KIND_CHIP: Record<NonNullable<FlowNode["kind"]>, string> = {
  trigger: "bg-hz-hover-2 text-hz-fg-muted",
  agent: "bg-hz-ai-2/10 text-hz-ai-2",
  tool: "bg-hz-info-tint text-hz-info-fg",
  condition: "bg-hz-warning-tint text-hz-warning-fg",
  output: "bg-hz-success-tint text-hz-success-fg",
};
const KIND_TEXT: Record<NonNullable<FlowNode["kind"]>, string> = { trigger: "Trigger", agent: "Agent", tool: "Tool", condition: "Condition", output: "Output" };
const DOT: Record<NonNullable<FlowNode["status"]>, "idle" | "ai" | "success" | "error"> = { idle: "idle", running: "ai", done: "success", error: "error" };
const NODE_LOOK: Record<NonNullable<FlowNode["status"]>, string> = {
  idle: "ring-1 ring-hz-line shadow-hz-1 hover:shadow-hz-2",
  running: "hz-ai-ring shadow-hz-ai-glow",
  done: "ring-1 ring-hz-line shadow-hz-1 hover:shadow-hz-2",
  error: cn("ring-1 shadow-hz-1 hover:shadow-hz-2", TONE_RING.danger),
};

/* Geometry, in px. "u" runs along ranks (the flow direction), "v" across them. */
const NODE_W = 212;
const NODE_H = 64;
const NO_EDGES: FlowEdge[] = [];
const PAD = 28;
const CORNER = 10;
const LANE_GAP = 18;
const LANE_STEP = 10;
const LABEL_ROOM = 12;
const SIBLING_GAP = 28;
const RANK_GAP = { vertical: 60, horizontal: 80 } as const;

interface Placed { id: string; rank: number; index: number; u: number; v: number; x: number; y: number }
interface Layout {
  placed: Map<string, Placed>;
  rows: string[][];
  edges: { edge: FlowEdge; d: string; label?: { x: number; y: number } }[];
  next: Map<string, string[]>;
  prev: Map<string, string[]>;
  width: number;
  height: number;
}

/** Rounded polyline: each interior corner becomes a quadratic curve that starts and ends `r` px away (or half a segment). */
function roundedPath(points: [number, number][], r: number): string {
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

/**
 * Layered layout. Cycles are broken by dropping DFS back edges; a node's rank is the longest path reaching it; each
 * rank is centred on a shared axis and ordered by the mean position of its predecessors. Edges are elbows between
 * adjacent ranks; edges that skip ranks (or run backwards) travel in a lane beside the graph so they never cross a node.
 */
function layoutFlow(nodes: FlowNode[], edges: FlowEdge[], direction: "vertical" | "horizontal"): Layout {
  const ids = new Set(nodes.map((n) => n.id));
  const valid = edges.filter((e) => ids.has(e.from) && ids.has(e.to) && e.from !== e.to);

  const out = new Map<string, string[]>(nodes.map((n) => [n.id, []]));
  for (const e of valid) out.get(e.from)!.push(e.to);
  const state = new Map<string, 0 | 1 | 2>();
  const post: string[] = [];
  const fwd = new Map<string, string[]>(nodes.map((n) => [n.id, []]));
  const visit = (id: string) => {
    state.set(id, 1);
    for (const t of out.get(id)!) {
      if (state.get(t) === 1) continue; // back edge: closes a cycle
      fwd.get(id)!.push(t);
      if (!state.get(t)) visit(t);
    }
    state.set(id, 2);
    post.push(id);
  };
  for (const n of nodes) if (!state.get(n.id)) visit(n.id);

  const rank = new Map<string, number>(nodes.map((n) => [n.id, 0]));
  for (const id of [...post].reverse()) for (const t of fwd.get(id)!) rank.set(t, Math.max(rank.get(t)!, rank.get(id)! + 1));
  const preds = new Map<string, string[]>(nodes.map((n) => [n.id, []]));
  for (const [id, ts] of fwd) for (const t of ts) preds.get(t)!.push(id);

  const rankCount = nodes.length ? Math.max(...rank.values()) + 1 : 0;
  const rows: string[][] = Array.from({ length: rankCount }, () => []);
  for (const n of nodes) rows[rank.get(n.id)!].push(n.id);

  const uSize = direction === "vertical" ? NODE_H : NODE_W;
  const vSize = direction === "vertical" ? NODE_W : NODE_H;
  const gap = RANK_GAP[direction];
  const rowSpan = (n: number) => n * vSize + Math.max(0, n - 1) * SIBLING_GAP;
  const laneCount = valid.filter((e) => rank.get(e.to)! !== rank.get(e.from)! + 1).length;
  // Lane edges leave and re-enter half a gap beyond the first and last rank, so the flow axis gets that much room plus the label chip.
  const U0 = laneCount ? PAD + gap / 2 + LABEL_ROOM : PAD;
  const widest = rows.reduce((m, r) => Math.max(m, rowSpan(r.length)), 0);
  // Cross-axis start of each node in a row, centred on the shared axis.
  const centre = (row: string[]) => new Map(row.map((id, i) => [id, PAD + (widest - rowSpan(row.length)) / 2 + i * (vSize + SIBLING_GAP)]));
  let v = new Map<string, number>();
  rows.forEach((row) => centre(row).forEach((val, id) => v.set(id, val)));
  for (let r = 1; r < rows.length; r++) {
    const bary = (id: string) => {
      const p = preds.get(id)!;
      return p.length ? p.reduce((s, q) => s + v.get(q)!, 0) / p.length : v.get(id)!;
    };
    rows[r] = rows[r].map((id, i) => ({ id, i, b: bary(id) })).sort((a, b) => a.b - b.b || a.i - b.i).map((o) => o.id);
    centre(rows[r]).forEach((val, id) => v.set(id, val));
  }

  const placed = new Map<string, Placed>();
  rows.forEach((row, r) => row.forEach((id, index) => {
    const u = U0 + r * (uSize + gap);
    const cv = v.get(id)!;
    placed.set(id, { id, rank: r, index, u, v: cv, x: direction === "vertical" ? cv : u, y: direction === "vertical" ? u : cv });
  }));

  const toXY = (u: number, cv: number): [number, number] => (direction === "vertical" ? [cv, u] : [u, cv]);
  const laneBase = PAD + widest + LANE_GAP;
  let lane = 0;
  // Labels sit by the target; when several labelled edges enter one node each moves onto its own run.
  const labelledInto = new Map<string, number>();
  for (const e of valid) if (e.label) labelledInto.set(e.to, (labelledInto.get(e.to) ?? 0) + 1);
  const laid = valid.map((edge) => {
    const a = placed.get(edge.from)!, b = placed.get(edge.to)!;
    const s: [number, number] = [a.u + uSize, a.v + vSize / 2];
    const t: [number, number] = [b.u, b.v + vSize / 2];
    const adjacent = b.rank === a.rank + 1;
    const mid = s[0] + gap / 2, pre = t[0] - gap / 2;
    let pts: [number, number][];
    if (adjacent) pts = s[1] === t[1] ? [s, t] : [s, [mid, s[1]], [mid, t[1]], t];
    else { const lv = laneBase + lane++ * LANE_STEP; pts = [s, [mid, s[1]], [mid, lv], [pre, lv], [pre, t[1]], t]; }
    const crowded = (labelledInto.get(edge.to) ?? 0) > 1;
    const lv = adjacent ? 0 : pts[2][1];
    const labelAt = !crowded ? toXY(t[0] - gap / 4, t[1]) : adjacent ? toXY(s[0] + gap / 4, s[1]) : toXY((mid + pre) / 2, lv);
    return { edge, d: roundedPath(pts.map(([u, cv]) => toXY(u, cv)), CORNER), label: edge.label ? { x: labelAt[0], y: labelAt[1] } : undefined };
  });

  const next = new Map<string, string[]>(nodes.map((n) => [n.id, []]));
  const prev = new Map<string, string[]>(nodes.map((n) => [n.id, []]));
  const order = (a: string, b: string) => placed.get(a)!.rank - placed.get(b)!.rank || placed.get(a)!.index - placed.get(b)!.index;
  for (const e of valid) { next.get(e.from)!.push(e.to); prev.get(e.to)!.push(e.from); }
  for (const m of [next, prev]) for (const list of m.values()) list.sort(order);

  const ranksSpan = rankCount * uSize + Math.max(0, rankCount - 1) * gap;
  const lanes = laneCount ? LANE_GAP + laneCount * LANE_STEP : 0;
  const [width, height] = toXY(U0 * 2 + ranksSpan, PAD * 2 + widest + lanes);
  return { placed, rows, edges: laid, next, prev, width, height };
}

/** A flow diagram: nodes ranked by the longest path through the edges, joined by rounded elbow connectors. Edges into a running node flow. Arrow keys move between nodes along the graph. */
export function WorkflowGraph(props: WorkflowGraphProps) {
  const demo = isDemo(props, ["direction"]);
  const { nodes: nodesProp, edges: edgesProp, direction = "vertical", onNodeClick, className, ref } = props;
  const nodes = nodesProp ?? (demo ? DEMO_FLOW.nodes : []);
  const edges = edgesProp ?? (demo ? DEMO_FLOW.edges : NO_EDGES);
  const uid = useId();
  const reduced = useMotionReduced();
  const rootRef = useRef<HTMLDivElement>(null);
  const layout = useMemo(() => layoutFlow(nodes, edges, direction), [nodes, edges, direction]);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const visual = layout.rows.flat();
  const roving = useRoving({ ids: visual, containerRef: rootRef, attr: "data-node-id", orientation: direction === "vertical" ? "vertical" : "horizontal" });

  const AHEAD = direction === "vertical" ? "ArrowDown" : "ArrowRight";
  const BACK = direction === "vertical" ? "ArrowUp" : "ArrowLeft";
  const BEFORE = direction === "vertical" ? "ArrowLeft" : "ArrowUp";
  const AFTER = direction === "vertical" ? "ArrowRight" : "ArrowDown";
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || ![AHEAD, BACK, BEFORE, AFTER].includes(e.key)) { roving.onKeyDown(e); return; }
    const id = roving.currentId(e);
    const here = id === undefined ? undefined : layout.placed.get(id);
    if (!here) return;
    e.preventDefault();
    const row = layout.rows[here.rank];
    const nearest = (rank: number) => {
      const r = layout.rows[rank];
      return r?.reduce((best, c) => (Math.abs(layout.placed.get(c)!.v - here.v) < Math.abs(layout.placed.get(best)!.v - here.v) ? c : best), r[0]);
    };
    const target =
      e.key === AHEAD ? layout.next.get(here.id)![0] ?? nearest(here.rank + 1)
      : e.key === BACK ? layout.prev.get(here.id)![0] ?? nearest(here.rank - 1)
      : e.key === AFTER ? row[here.index + 1]
      : row[here.index - 1];
    if (target) roving.focusItem(target);
  };

  // Edge fades say the graph scrolls sideways: they show only on the sides that are clipped.
  const [fade, setFade] = useState({ l: 0, r: 0 });
  const measure = () => {
    const el = rootRef.current;
    if (!el) return;
    const l = el.scrollLeft > 1 ? 24 : 0;
    const r = el.scrollLeft + el.clientWidth < el.scrollWidth - 1 ? 24 : 0;
    setFade((f) => (f.l === l && f.r === r ? f : { l, r }));
  };
  useEffect(() => {
    measure();
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [layout.width]);
  const markerId = (flowing: boolean) => `${uid}-arrow-${flowing ? "ai" : "plain"}`;
  return (
    // The outline (ring, radius, clip) lives on the outer box; the fade mask is on the inner scroller, or it would clip the ring.
    <div className={cn("relative flex flex-col overflow-hidden rounded-hz-card bg-hz-surface ring-1 ring-hz-line hz-grid-bg font-hz-sans", className)}>
    <div
      ref={setRefs(rootRef, ref)}
      role="group"
      aria-label="Workflow"
      onKeyDown={onKeyDown}
      onScroll={measure}
      style={{ "--hz-fade-l": `${fade.l}px`, "--hz-fade-r": `${fade.r}px` } as React.CSSProperties}
      className={cn(FADE, "min-h-0 flex-1 overflow-auto hz-scrollbar")}
    >
      <div className="relative mx-auto" style={{ width: layout.width, height: layout.height }}>
        <svg aria-hidden="true" width={layout.width} height={layout.height} className="pointer-events-none absolute inset-0">
          <defs>
            {([false, true] as const).map((flowing) => (
              <marker key={String(flowing)} id={markerId(flowing)} viewBox="0 0 8 8" refX={8} refY={4} markerWidth={8} markerHeight={8} markerUnits="userSpaceOnUse" orient="auto">
                <path d="M0 0 L8 4 L0 8 Z" className={flowing ? "fill-hz-ai-2" : "fill-hz-line-strong"} />
              </marker>
            ))}
          </defs>
          {layout.edges.map(({ edge, d }, i) => {
            const flowing = byId.get(edge.to)?.status === "running";
            return (
              <path
                key={`${edge.from}>${edge.to}#${i}`} d={d} data-edge="" data-flowing={flowing ? "true" : undefined}
                fill="none" strokeWidth={1.5} strokeLinecap="round" markerEnd={`url(#${markerId(flowing)})`}
                strokeDasharray={flowing ? "4 6" : undefined}
                className={cn(flowing ? "stroke-hz-ai-2" : "stroke-hz-line-strong", flowing && !reduced && "hz-animate-flow")}
              />
            );
          })}
        </svg>
        {layout.edges.map(({ edge, label }, i) => label && (
          <span
            key={`${edge.from}>${edge.to}#${i}`} data-edge-label="" aria-hidden="true"
            style={{ left: label.x, top: label.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-hz-chip bg-hz-surface px-1.5 text-hz-xs text-hz-fg-muted ring-1 ring-hz-line"
          >{edge.label}</span>
        ))}
        {visual.map((id) => {
          const node = byId.get(id)!;
          const p = layout.placed.get(id)!;
          const status = node.status ?? "idle";
          const kind = node.kind ?? "tool";
          return (
            <button
              key={id} type="button" data-node-id={id} data-status={status} data-kind={kind}
              tabIndex={roving.tabId === id ? 0 : -1}
              aria-describedby={`${uid}-next-${id}`}
              onFocus={() => roving.onItemFocus(id)}
              onClick={() => { roving.onItemFocus(id); onNodeClick?.(id); }}
              style={{ position: "absolute", left: p.x, top: p.y, width: NODE_W, height: NODE_H }}
              className={cn("flex items-center gap-2.5 rounded-hz-card bg-hz-surface px-3 text-left hz-transition hz-focus-ring", NODE_LOOK[status])}
            >
              <span aria-hidden="true" className={cn("grid size-8 shrink-0 place-items-center rounded-hz-key [&_svg]:size-4", KIND_CHIP[kind])}>{KIND_ICON[kind]}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-hz-base font-medium text-hz-fg"><span className="sr-only">{KIND_TEXT[kind]}: </span>{node.label}</span>
                {node.detail && <span className="truncate text-hz-sm text-hz-fg-muted">{node.detail}</span>}
                <span className="sr-only">{FLOW_STATUS_TEXT[status]}</span>
              </span>
              <span aria-hidden="true" className="self-start pt-3"><StatusDot status={DOT[status]} /></span>
            </button>
          );
        })}
        {visual.map((id) => {
          const followers = layout.next.get(id)!.map((t) => {
            const label = edges.find((e) => e.from === id && e.to === t)?.label;
            return `${byId.get(t)!.label}${label ? ` (${label})` : ""}`;
          });
          return <span key={id} id={`${uid}-next-${id}`} hidden>{followers.length ? `Next: ${followers.join(", ")}` : "No next steps"}</span>;
        })}
      </div>
    </div>
    </div>
  );
}
