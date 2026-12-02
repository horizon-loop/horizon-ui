/* Blueprint's layout: one level of a nested diagram, laid out as layered blocks.
 *
 * The open level (the whole diagram, or one group) is laid out along a base direction: left to right on a wide canvas,
 * top to bottom on a narrow one. Each group inside it is a block laid out the other way, and so on down, so groups stay
 * compact. Within a level, items (nodes and blocks) are ranked by the longest path through the edges between them (cycles
 * broken at DFS back edges), and each item is moved across the flow to line up with the nodes that point at it, so most
 * edges run straight. Edges that leave the open level end at ports: "from X" before the level, "to Y" after it. */
import { roundedPath } from "../../lib/roundedPath";
import type { BlueprintEdge, BlueprintGroup, BlueprintNode } from "./Blueprint";

export type Dir = "h" | "v";
export interface Box { x: number; y: number; w: number; h: number }
export interface LaidNode { vid: string; box: Box; node: BlueprintNode }
/** `count` is everything inside (nodes and groups, the label's number); `nodes` the nodes alone. */
export interface LaidGroup { vid: string; box: Box; group: BlueprintGroup; depth: number; count: number; nodes: number; collapsed: boolean }
export interface LaidPort { vid: string; box: Box; dir: "in" | "out"; label: string }
export interface LaidEdge {
  /** `<from vid>><to vid>`: one drawn edge, which may stand for several edges between collapsed groups. */
  key: string;
  from: string;
  to: string;
  d: string;
  label?: { x: number; y: number; text: string };
  kind: NonNullable<BlueprintEdge["kind"]>;
  members: BlueprintEdge[];
}
export interface BlueprintLayout {
  nodes: LaidNode[];
  groups: LaidGroup[];
  ports: LaidPort[];
  edges: LaidEdge[];
  /** Boxes of the open level's top items, for the minimap. */
  outline: Box[];
  width: number;
  height: number;
  /** The drawn item standing for a node at this level: itself, a collapsed group, a port, or undefined when it is hidden. */
  visualOf: (nodeId: string, end: "from" | "to") => string | undefined;
}

export const NODE_MIN_W = 124;
export const NODE_H = 52;
/** A node is as wide as its text needs (13px label, 11px mono detail), plus its kind chip (28 + 9 gap) and 10px sides; 124 to 200px. */
const cardWidth = (label: string, detail: string, chip = false) =>
  Math.min(200, Math.max(NODE_MIN_W, Math.ceil(Math.max(label.length * 7.3, detail.length * 6.6) + 20 + (chip ? 37 : 18))));
const GAP = { h: 40, v: 44 } as const;
const CROSS_GAP = 20;
/** How far apart an edge and its reverse twin run. */
const TWIN_GAP = 10;
const PAD = { top: 34, side: 12, bottom: 12 } as const;
const PORT_H = 26;
const CORNER = 8;
/** Edge chips are 11px text with 6px padding; Inter averages about 6px a character at that size. */
export const chipWidth = (text: string) => Math.ceil(text.length * 6 + 12);
const portWidth = (label: string, icon: boolean) => Math.ceil(label.length * 6 + 22 + (icon ? 16 : 0));

interface Item { vid: string; w: number; h: number; block?: Block }
interface Block {
  w: number;
  h: number;
  /** Every drawn box inside, relative to the block. */
  boxes: Map<string, Box>;
  items: { item: Item; x: number; y: number }[];
}

const flip = (d: Dir): Dir => (d === "h" ? "v" : "h");
const centre = (b: Box): [number, number] => [b.x + b.w / 2, b.y + b.h / 2];

export function layoutBlueprint(opts: {
  nodes: BlueprintNode[];
  groups: BlueprintGroup[];
  edges: BlueprintEdge[];
  /** Id of the open group, or "" for the whole diagram. */
  level: string;
  narrow: boolean;
  /** Canvas padding around the content. */
  margin: { x: number; top: number; bottom: number };
}): BlueprintLayout {
  const { nodes, groups, edges, level, narrow, margin } = opts;
  const groupById = new Map(groups.map((g) => [g.id, g]));
  const parentOf = (gid: string | undefined) => (gid && groupById.has(gid) ? groupById.get(gid)!.parent ?? "" : "");
  const containerOf = (n: BlueprintNode) => (n.group && groupById.has(n.group) ? n.group : "");
  /** Whether container `c` sits at or below `ancestor` ("" is the root). */
  const within = (c: string, ancestor: string) => {
    for (let cur = c, guard = 0; guard < 64; guard++) {
      if (cur === ancestor) return true;
      if (cur === "") return false;
      cur = parentOf(cur);
    }
    return false;
  };
  const depthOf = (gid: string) => {
    let d = 0;
    for (let cur = gid; cur && d < 64; cur = parentOf(cur)) d++;
    return d;
  };
  // On a narrow canvas the overview shows its groups closed; opening one shows its insides.
  const collapsed = (gid: string) => narrow && level === "" && parentOf(gid) === "";
  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  /** The drawn item a node is part of at this level, or undefined when it is outside the open level. */
  const inside = (nodeId: string): string | undefined => {
    const n = nodeById.get(nodeId);
    if (!n || !within(containerOf(n), level)) return undefined;
    let vid = `n:${n.id}`;
    for (let cur = containerOf(n); cur !== level && cur !== ""; cur = parentOf(cur)) if (collapsed(cur)) vid = `g:${cur}`;
    return vid;
  };

  // Drawn edges: endpoints mapped to drawn items; edges leaving the level end at a port per outside node.
  const portLabels = new Map<string, { dir: "in" | "out"; label: string }>();
  const drawn = new Map<string, { from: string; to: string; members: BlueprintEdge[] }>();
  for (const e of edges) {
    const a = inside(e.from), b = inside(e.to);
    if ((!a && !b) || !nodeById.has(e.from) || !nodeById.has(e.to)) continue;
    let from = a, to = b;
    if (!from) { from = `p:in:${e.from}`; portLabels.set(from, { dir: "in", label: `from ${nodeById.get(e.from)!.label}` }); }
    if (!to) { to = `p:out:${e.to}`; portLabels.set(to, { dir: "out", label: `to ${nodeById.get(e.to)!.label}` }); }
    if (from === to) continue;
    const key = `${from}>${to}`;
    const entry = drawn.get(key) ?? { from, to, members: [] };
    entry.members.push(e);
    drawn.set(key, entry);
  }
  const drawnEdges = [...drawn.values()];
  const labelOf = (members: BlueprintEdge[]) => members.find((m) => m.label)?.label;

  const baseDir: Dir = narrow ? "v" : "h";

  function layoutContainer(cid: string, dir: Dir): Block {
    const items: Item[] = [];
    // Items in first-appearance order: groups where their first node appears, then nodes.
    const seen = new Set<string>();
    const push = (it: Item) => { if (!seen.has(it.vid)) { seen.add(it.vid); items.push(it); } };
    for (const [vid, p] of portLabels) if (cid === level && p.dir === "in") push({ vid, w: portWidth(p.label, true), h: PORT_H });
    for (const n of nodes) {
      const c = containerOf(n);
      if (!within(c, cid)) continue;
      if (c === cid) { push({ vid: `n:${n.id}`, w: cardWidth(n.label, n.detail ?? "", true), h: NODE_H }); continue; }
      // The child group of `cid` that holds this node.
      let child = c;
      while (parentOf(child) !== cid) child = parentOf(child);
      const vid = `g:${child}`;
      if (seen.has(vid)) continue;
      if (collapsed(child)) push({ vid, w: cardWidth(groupById.get(child)!.label, "00 nodes"), h: NODE_H });
      else {
        const inner = layoutContainer(child, flip(dir));
        push({ vid, w: inner.w + PAD.side * 2, h: inner.h + PAD.top + PAD.bottom, block: inner });
      }
    }
    for (const g of groups) {
      // Empty groups still show, after the rest.
      if (parentOf(g.id) === cid && g.parent !== g.id && !seen.has(`g:${g.id}`)) {
        const inner = collapsed(g.id) ? undefined : layoutContainer(g.id, flip(dir));
        push(inner ? { vid: `g:${g.id}`, w: Math.max(inner.w + PAD.side * 2, NODE_MIN_W), h: inner.h + PAD.top + PAD.bottom, block: inner } : { vid: `g:${g.id}`, w: cardWidth(g.label, ""), h: NODE_H });
      }
    }
    for (const [vid, p] of portLabels) if (cid === level && p.dir === "out") push({ vid, w: portWidth(p.label, false), h: PORT_H });

    // Which item holds a drawn item; its box inside that item (relative).
    const holder = new Map<string, Item>();
    const relBox = new Map<string, Box>();
    for (const it of items) {
      holder.set(it.vid, it);
      relBox.set(it.vid, { x: 0, y: 0, w: it.w, h: it.h });
      if (it.block) for (const [vid, b] of it.block.boxes) { holder.set(vid, it); relBox.set(vid, { x: b.x + PAD.side, y: b.y + PAD.top, w: b.w, h: b.h }); }
    }
    const local = drawnEdges
      .filter((e) => holder.has(e.from) && holder.has(e.to) && holder.get(e.from) !== holder.get(e.to))
      .map((e) => ({ ...e, a: holder.get(e.from)!, b: holder.get(e.to)! }));

    // Rank by longest path, dropping DFS back edges.
    const out = new Map<Item, Item[]>(items.map((i) => [i, []]));
    for (const e of local) if (!out.get(e.a)!.includes(e.b)) out.get(e.a)!.push(e.b);
    const state = new Map<Item, 1 | 2>();
    const order: Item[] = [];
    const fwd = new Map<Item, Item[]>(items.map((i) => [i, []]));
    const visit = (i: Item) => {
      state.set(i, 1);
      for (const t of out.get(i)!) {
        if (state.get(t) === 1) continue;
        fwd.get(i)!.push(t);
        if (!state.get(t)) visit(t);
      }
      state.set(i, 2);
      order.push(i);
    };
    for (const i of items) if (!state.get(i)) visit(i);
    const rank = new Map<Item, number>(items.map((i) => [i, 0]));
    for (const i of order.reverse()) for (const t of fwd.get(i)!) rank.set(t, Math.max(rank.get(t)!, rank.get(i)! + 1));
    const ranks: Item[][] = Array.from({ length: Math.max(0, ...rank.values()) + 1 }, () => []);
    for (const i of items) ranks[rank.get(i)!].push(i);

    const main = (b: { w: number; h: number }) => (dir === "h" ? b.w : b.h);
    const cross = (b: { w: number; h: number }) => (dir === "h" ? b.h : b.w);
    const crossOf = (b: Box) => (dir === "h" ? b.y + b.h / 2 : b.x + b.w / 2);

    // Main-axis gap after each rank: room for the labels of the edges that cross it.
    const rankSize = ranks.map((r) => Math.max(0, ...r.map(main)));
    const gaps = ranks.map((_, r) => {
      let g: number = GAP[dir];
      for (const e of local) {
        const text = labelOf(e.members);
        const ra = rank.get(e.a)!, rb = rank.get(e.b)!;
        if (!text || Math.min(ra, rb) !== r || Math.max(ra, rb) !== r + 1) continue;
        if (dir === "h") g = Math.max(g, chipWidth(text) + 12 - (e.a.block ? PAD.side : 0) - (e.b.block ? PAD.side : 0));
        // A labelled edge and its labelled reverse share the gap: room for two chips, one above the other.
        else if (local.some((o) => o.a === e.b && o.b === e.a && labelOf(o.members))) g = Math.max(g, 72);
      }
      return g;
    });

    // Cross positions: each rank in barycentre order, each item pulled in line with the items that point at it.
    const placedCross = new Map<Item, number>();
    const absCross = (vid: string) => {
      const it = holder.get(vid)!;
      return placedCross.get(it)! + crossOf(relBox.get(vid)!);
    };
    ranks.forEach((row) => {
      const want = new Map<Item, number | undefined>();
      for (const it of row) {
        const ins = local.filter((e) => e.b === it && placedCross.has(e.a));
        want.set(it, ins.length ? ins.reduce((s, e) => s + absCross(e.from) - crossOf(relBox.get(e.to)!), 0) / ins.length : undefined);
      }
      const keyOf = (it: Item) => want.get(it) ?? Infinity;
      row.sort((p, q) => keyOf(p) - keyOf(q) || items.indexOf(p) - items.indexOf(q));
      let end = -Infinity;
      for (const it of row) {
        const w = want.get(it);
        const pos = end === -Infinity ? w ?? 0 : Math.max(w ?? end + CROSS_GAP, end + CROSS_GAP);
        placedCross.set(it, pos);
        end = pos + cross(it);
      }
    });
    const minCross = Math.min(0, ...placedCross.values());

    const placed: Block["items"] = [];
    let at = 0;
    ranks.forEach((row, r) => {
      for (const it of row) {
        const m = at + (rankSize[r] - main(it)) / 2;
        const c = placedCross.get(it)! - minCross;
        placed.push({ item: it, x: dir === "h" ? m : c, y: dir === "h" ? c : m });
      }
      at += rankSize[r] + (r < ranks.length - 1 ? gaps[r] : 0);
    });
    const boxes = new Map<string, Box>();
    let w = 0, h = 0;
    for (const { item, x, y } of placed) {
      boxes.set(item.vid, { x, y, w: item.w, h: item.h });
      if (item.block) for (const [vid, b] of item.block.boxes) boxes.set(vid, { x: x + PAD.side + b.x, y: y + PAD.top + b.y, w: b.w, h: b.h });
      w = Math.max(w, x + item.w);
      h = Math.max(h, y + item.h);
    }
    return { w, h, boxes, items: placed };
  }

  const root = layoutContainer(level, baseDir);
  const off = (b: Box): Box => ({ x: b.x + margin.x, y: b.y + margin.top, w: b.w, h: b.h });
  const abs = new Map([...root.boxes].map(([vid, b]) => [vid, off(b)]));

  const laidNodes: LaidNode[] = [];
  const laidGroups: LaidGroup[] = [];
  const laidPorts: LaidPort[] = [];
  const countIn = (gid: string) => nodes.filter((n) => within(containerOf(n), gid)).length + groups.filter((g) => g.id !== gid && within(g.id, gid)).length;
  for (const [vid, box] of abs) {
    if (vid.startsWith("n:")) laidNodes.push({ vid, box, node: nodeById.get(vid.slice(2))! });
    else if (vid.startsWith("g:")) {
      const g = groupById.get(vid.slice(2))!;
      laidGroups.push({ vid, box, group: g, depth: depthOf(g.id), count: countIn(g.id), nodes: nodes.filter((n) => within(containerOf(n), g.id)).length, collapsed: collapsed(g.id) });
    } else laidPorts.push({ vid, box, dir: portLabels.get(vid)!.dir, label: portLabels.get(vid)!.label });
  }
  // Outer groups first, so inner ones draw over them.
  laidGroups.sort((a, b) => a.depth - b.depth);

  const laidEdges: LaidEdge[] = drawnEdges.map(({ from, to, members }) => {
    const twin = drawn.has(`${to}>${from}`);
    const pts = route(abs.get(from)!, abs.get(to)!, baseDir, twin ? (from < to ? -TWIN_GAP : TWIN_GAP) : 0);
    const text = labelOf(members);
    let label: LaidEdge["label"];
    if (text) {
      // On the longest segment: its middle, or a third of the way along for twins (which run opposite ways), so their
      // two chips sit at opposite ends.
      const f = twin ? 0.3 : 0.5;
      let best = 0, at: [number, number] = pts[0];
      for (let i = 1; i < pts.length; i++) {
        const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (len > best) { best = len; at = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; }
      }
      label = { x: at[0], y: at[1], text };
    }
    return { key: `${from}>${to}`, from, to, d: roundedPath(pts, CORNER), label, kind: members[0].kind ?? "data", members };
  });

  const outline = root.items.map(({ item }) => abs.get(item.vid)!).filter(Boolean);
  const visualOf = (nodeId: string, end: "from" | "to") => {
    const v = inside(nodeId);
    if (v) return v;
    const port = `p:${end === "from" ? "in" : "out"}:${nodeId}`;
    return portLabels.has(port) ? port : undefined;
  };
  return {
    nodes: laidNodes, groups: laidGroups, ports: laidPorts, edges: laidEdges, outline, visualOf,
    width: root.w + margin.x * 2, height: root.h + margin.top + margin.bottom,
  };
}

/** Points of an orthogonal route from box `s` to box `t`: straight where they overlap across the line, an elbow when `t`
 * lies ahead along the base direction, an L that comes back into `t`'s near side otherwise. `shift` moves a straight edge
 * sideways, so an edge and its reverse twin run side by side instead of on top of each other. */
function route(s: Box, t: Box, dir: Dir, shift: number): [number, number][] {
  const [scx, scy] = centre(s), [tcx, tcy] = centre(t);
  const ox = Math.min(s.x + s.w, t.x + t.w) - Math.max(s.x, t.x);
  const oy = Math.min(s.y + s.h, t.y + t.h) - Math.max(s.y, t.y);
  if (ox >= 24) {
    const x = Math.round(Math.max(s.x, t.x) + ox / 2) + shift;
    return t.y >= s.y + s.h ? [[x, s.y + s.h], [x, t.y]] : [[x, s.y], [x, t.y + t.h]];
  }
  if (oy >= 16) {
    const y = Math.round(Math.max(s.y, t.y) + oy / 2) + shift;
    return t.x >= s.x + s.w ? [[s.x + s.w, y], [t.x, y]] : [[s.x, y], [t.x + t.w, y]];
  }
  if (dir === "h") {
    if (t.x >= s.x + s.w) {
      const mx = Math.round((s.x + s.w + t.x) / 2);
      return [[s.x + s.w, scy], [mx, scy], [mx, tcy], [t.x, tcy]];
    }
    const sx = tcx < scx ? s.x : s.x + s.w;
    return [[sx, scy], [tcx, scy], [tcx, scy > tcy ? t.y + t.h : t.y]];
  }
  if (t.y >= s.y + s.h) {
    const my = Math.round((s.y + s.h + t.y) / 2);
    return [[scx, s.y + s.h], [scx, my], [tcx, my], [tcx, t.y]];
  }
  const sy = tcy < scy ? s.y : s.y + s.h;
  return [[scx, sy], [scx, tcy], [scx > tcx ? t.x + t.w : t.x, tcy]];
}
