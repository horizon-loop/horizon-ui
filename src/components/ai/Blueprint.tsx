import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { setRefs } from "../../lib/setRefs";
import { useControllable } from "../../lib/useControllable";
import { useMotionReduced } from "../../lib/useMotionReduced";
import * as Icons from "../../icons/index";
import { Button } from "../actions/Button";
import { DropdownMenu } from "../overlays/DropdownMenu";
import { DEMO_BLUEPRINT } from "./fixtures";
import { layoutBlueprint } from "./blueprintLayout";
import type { Box, LaidEdge } from "./blueprintLayout";
import { isDemo } from "../../lib/demo";

export type BlueprintKind = "agent" | "service" | "stream" | "function" | "store" | "library" | "external";
export interface BlueprintNode {
  id: string;
  label: string;
  /** A short mono line under the label: a protocol, a role, a count. */
  detail?: string;
  /** Picks the chip colour and glyph. Default "service". */
  kind?: BlueprintKind;
  /** Id of the group the node sits in; none for the top level. */
  group?: string;
}
export interface BlueprintGroup {
  id: string;
  label: string;
  /** Id of the enclosing group, for nested groups. */
  parent?: string;
}
export interface BlueprintEdge {
  from: string;
  to: string;
  /** The message, call or data on the edge; drawn as a chip on it. */
  label?: string;
  /** Solid for data, dashed for async, dotted for a dependency. Default "data". */
  kind?: "data" | "async" | "dependency";
}
export interface BlueprintStep {
  /** The edge the step walks: its `from` and `to` node ids. */
  from: string;
  to: string;
  /** What happens on this step, in one sentence. */
  text: string;
}
export interface BlueprintFlow {
  id: string;
  /** The flow's name in the flow menu: "Render a reply". */
  label: string;
  steps: BlueprintStep[];
}
export interface BlueprintProps {
  title?: string;
  nodes?: BlueprintNode[];
  groups?: BlueprintGroup[];
  edges?: BlueprintEdge[];
  /** Walk-throughs of the diagram; the reader picks one from the flow menu and steps through it. */
  flows?: BlueprintFlow[];
  /** Id of the flow shown. Controlled when set; defaults to the first. */
  flow?: string;
  defaultFlow?: string;
  onFlowChange?: (id: string) => void;
  /** Index of the current step of the flow. Controlled when set. Default 0. */
  step?: number;
  defaultStep?: number;
  onStepChange?: (index: number) => void;
  /** Id of the open group, "" for the whole diagram. Controlled when set. */
  level?: string;
  defaultLevel?: string;
  onLevelChange?: (id: string) => void;
  onNodeClick?: (id: string) => void;
  /** Canvas height in px. Default 420, 380 in a narrow column. */
  height?: number;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/* Literal maps only: Tailwind must see every class spelled out. */
const KIND: Record<BlueprintKind, { chip: string; icon: ReactNode; text: string }> = {
  agent: { chip: "bg-hz-ai-2/12 text-hz-ai-2", icon: <Icons.Sparkles />, text: "Agent" },
  service: { chip: "bg-hz-info-tint text-hz-info-fg", icon: <Icons.Box />, text: "Service" },
  stream: { chip: "bg-hz-warning-tint text-hz-warning-fg", icon: <Icons.Broadcast />, text: "Stream" },
  function: { chip: "bg-hz-hover-2 text-hz-fg-muted", icon: <Icons.Cpu />, text: "Function" },
  store: { chip: "bg-hz-success-tint text-hz-success-fg", icon: <Icons.Database />, text: "Store" },
  library: { chip: "bg-hz-accent-tint text-hz-accent-fg", icon: <Icons.Layers />, text: "Library" },
  external: { chip: "text-hz-fg-subtle", icon: <Icons.Globe />, text: "External" },
};
type EdgeState = "off" | "past" | "cur" | "next";
const DASH: Record<NonNullable<BlueprintEdge["kind"]>, string | undefined> = { data: undefined, async: "5 5", dependency: "1.5 4" };
const EDGE_CLASS: Record<EdgeState, string> = {
  off: "stroke-hz-line-strong",
  past: "stroke-hz-accent",
  cur: "stroke-hz-accent [filter:drop-shadow(0_0_4px_color-mix(in_oklab,var(--color-hz-accent)_70%,transparent))]",
  next: "stroke-hz-accent/45",
};
const CHIP_CLASS: Record<EdgeState, string> = {
  off: "bg-hz-surface text-hz-fg-muted ring-hz-line",
  past: "bg-hz-surface text-hz-accent-fg ring-hz-accent/35",
  cur: "bg-hz-accent-tint text-hz-accent-fg ring-hz-accent/35",
  next: "bg-hz-surface text-hz-accent-fg ring-hz-accent/35 opacity-75",
};
const NODE_BASE = "absolute flex items-center gap-[9px] rounded-hz-card px-2.5 text-left hz-transition hz-focus-ring";
const NODE_LOOK = "bg-hz-surface shadow-hz-1 ring-1 ring-hz-line hover:shadow-hz-2";
const NODE_EXTERNAL = "border border-dashed border-hz-line-strong bg-transparent";
const NODE_CURRENT = "shadow-[0_0_0_2px_var(--color-hz-accent),0_0_0_6px_color-mix(in_oklab,var(--color-hz-accent)_18%,transparent),var(--hz-shadow-2)]";
const GROUP_LABEL = "flex items-center gap-1.5 font-hz-mono text-[10px] font-medium uppercase leading-3 tracking-[0.1em] text-hz-fg-subtle";
const ROUND_ICON = "w-hz-control-sm px-0";
const ZOOM = { min: 0.4, max: 2, step: 1.2 } as const;
const NARROW_BELOW = 560;
const clamp = (z: number) => Math.min(ZOOM.max, Math.max(ZOOM.min, z));
/* Stable empties: the layout is memoised on these arrays. */
const NO_NODES: BlueprintNode[] = [];
const NO_EDGES: BlueprintEdge[] = [];
const NO_GROUPS: BlueprintGroup[] = [];
const NO_FLOWS: BlueprintFlow[] = [];

interface View { zoom: number; x: number; y: number }

/**
 * An architecture canvas: groups sink as wells, typed nodes rise as cards, and labelled edges join them (solid data, dashed
 * async, dotted dependency). A flow walks the diagram step by step: the current edge animates, past steps stay lit and the
 * next ones are faint. Drag to pan, Cmd+scroll or pinch to zoom, double-click a group (or press Enter on its label) to open
 * it and Escape to go back up. Arrow keys move between nodes; + and - zoom, 0 fits. In a narrow column it shows one level at
 * a time, top to bottom, with a breadcrumb, and puts the step text over Back and Next.
 *
 * @example
 * ```tsx
 * <Blueprint />
 * ```
 * @see {@link https://horizonui.dev/docs/components/blueprint.md}
 */
export function Blueprint(props: BlueprintProps) {
  // Where the reader is (level, flow, step) is state, not content: it keeps the demo.
  const demo = isDemo(props, ["height", "defaultLevel", "defaultFlow", "defaultStep"]);
  const {
    title = demo ? DEMO_BLUEPRINT.title : undefined,
    nodes = demo ? DEMO_BLUEPRINT.nodes : NO_NODES,
    groups = demo ? DEMO_BLUEPRINT.groups : NO_GROUPS,
    edges = demo ? DEMO_BLUEPRINT.edges : NO_EDGES,
    flows = demo ? DEMO_BLUEPRINT.flows : NO_FLOWS,
    flow: flowProp, defaultFlow, onFlowChange,
    step: stepProp, defaultStep = demo ? 2 : 0, onStepChange,
    level: levelProp, defaultLevel = "", onLevelChange,
    onNodeClick, height, className, ref,
  } = props;
  const uid = useId();
  const reduced = useMotionReduced();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const narrow = width > 0 && width < NARROW_BELOW;
  const [flowId, setFlowId] = useControllable<string>({ value: flowProp, defaultValue: defaultFlow ?? flows[0]?.id ?? "", onChange: onFlowChange });
  const [stepIndex, setStep] = useControllable<number>({ value: stepProp, defaultValue: defaultStep, onChange: onStepChange });
  const [levelId, setLevel] = useControllable<string>({ value: levelProp, defaultValue: defaultLevel, onChange: onLevelChange });
  const groupById = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);
  const level = levelId && groupById.has(levelId) ? levelId : "";
  const [fullscreen, setFullscreen] = useState(false);

  const margin = narrow ? { x: 14, top: 14, bottom: 44 } : { x: 16, top: 16, bottom: 44 };
  const layout = useMemo(
    () => layoutBlueprint({ nodes, groups, edges, level, narrow, margin }),
    // `margin` follows `narrow`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nodes, groups, edges, level, narrow],
  );

  /* ---------------------------------------------------------------- flow */
  const flow = flows.find((f) => f.id === flowId) ?? flows[0];
  const steps = flow?.steps ?? [];
  const index = steps.length ? Math.min(Math.max(0, stepIndex), steps.length - 1) : 0;
  const current = steps[index];
  const edgeState = new Map<string, EdgeState>();
  steps.forEach((s, i) => {
    const key = `${layout.visualOf(s.from, "from")}>${layout.visualOf(s.to, "to")}`;
    const st: EdgeState = i < index ? "past" : i === index ? "cur" : "next";
    const was = edgeState.get(key);
    if (!was || st === "cur" || (st === "past" && was === "next")) edgeState.set(key, st);
  });
  const lit = new Set(current ? [layout.visualOf(current.from, "from"), layout.visualOf(current.to, "to")] : []);
  const chip = current && edges.find((e) => e.from === current.from && e.to === current.to)?.label;
  const go = (i: number) => setStep(Math.min(Math.max(0, i), steps.length - 1));

  /* ---------------------------------------------------------------- view: size, pan, zoom */
  const canvasHeight = height ?? (narrow ? 380 : 420);
  const [view, setView] = useState<View>({ zoom: 1, x: 0, y: 0 });
  const touched = useRef(false);
  const [vh, setVh] = useState(canvasHeight);
  useLayoutEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const measure = () => { setWidth(el.clientWidth); setVh(el.clientHeight || canvasHeight); };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [canvasHeight]);
  // Fit: scaled down to the canvas when the level is bigger, never up; centred across, from the top down.
  const fitView = (): View => {
    const vw = width || layout.width;
    const z = clamp(Math.min(1, vw / layout.width, vh / layout.height));
    return { zoom: z, x: Math.round((vw - layout.width * z) / 2), y: 0 };
  };
  // A new level or layout fits again; so does a resize until the reader pans or zooms.
  useLayoutEffect(() => { touched.current = false; }, [layout]);
  useLayoutEffect(() => {
    if (!touched.current) setView(fitView());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, width, vh]);
  const zoomAt = (factor: number, cx = (width || layout.width) / 2, cy = vh / 2) => {
    touched.current = true;
    setView((v) => {
      const z = clamp(v.zoom * factor);
      return { zoom: z, x: cx - ((cx - v.x) * z) / v.zoom, y: cy - ((cy - v.y) * z) / v.zoom };
    });
  };
  const fit = () => { touched.current = false; setView(fitView()); };

  // Cmd/Ctrl + wheel zooms at the pointer; a plain wheel scrolls the page.
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.metaKey && !e.ctrlKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0025), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  });

  // Drag pans (from anywhere, nodes included: a press that moves is a drag, not a click); two pointers pinch.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number } | null>(null);
  const dragged = useRef(false);
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (pointers.current.size === 0) dragged.current = false;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y) };
    }
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    if (!dragged.current) {
      if (Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 4) return;
      dragged.current = true;
    }
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    touched.current = true;
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const r = e.currentTarget.getBoundingClientRect();
      zoomAt(dist / pinch.current.dist, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      pinch.current = { dist };
      return;
    }
    setView((v) => ({ ...v, x: v.x + e.clientX - prev.x, y: v.y + e.clientY - prev.y }));
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };
  // The click that ends a drag does not reach the node under the pointer.
  const onClickCapture = (e: ReactMouseEvent) => {
    if (dragged.current) { e.stopPropagation(); e.preventDefault(); dragged.current = false; }
  };

  /* ---------------------------------------------------------------- focus and keys */
  const focusables = useMemo(() => {
    const list: { vid: string; box: Box }[] = [];
    for (const g of layout.groups) list.push({ vid: g.vid, box: g.collapsed ? g.box : { x: g.box.x, y: g.box.y, w: Math.min(g.box.w, 160), h: 28 } });
    for (const n of layout.nodes) list.push({ vid: n.vid, box: n.box });
    return list;
  }, [layout]);
  const [stop, setStop] = useState<string>();
  const tabStop = focusables.some((f) => f.vid === stop) ? stop : [...lit].find((v) => v && focusables.some((f) => f.vid === v)) ?? focusables[0]?.vid;
  const reveal = (b: Box) => {
    const vw = width || layout.width;
    setView((v) => {
      const left = v.x + b.x * v.zoom, top = v.y + b.y * v.zoom, right = left + b.w * v.zoom, bottom = top + b.h * v.zoom;
      const dx = left < 8 ? 8 - left : right > vw - 8 ? vw - 8 - right : 0;
      const dy = top < 8 ? 8 - top : bottom > vh - 8 ? vh - 8 - bottom : 0;
      return dx || dy ? { ...v, x: v.x + dx, y: v.y + dy } : v;
    });
  };
  const openLevel = (gid: string) => setLevel(gid);
  const up = () => { if (level) setLevel(groupById.get(level)?.parent ?? ""); };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomAt(ZOOM.step); return; }
    if (e.key === "-") { e.preventDefault(); zoomAt(1 / ZOOM.step); return; }
    if (e.key === "0") { e.preventDefault(); fit(); return; }
    if (e.key === "Escape" && level) { e.preventDefault(); up(); return; }
    const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (!dir) return;
    const vid = (e.target as HTMLElement).closest<HTMLElement>("[data-bp-id]")?.dataset.bpId;
    const here = focusables.find((f) => f.vid === vid);
    if (!here) return;
    e.preventDefault();
    const [hx, hy] = [here.box.x + here.box.w / 2, here.box.y + here.box.h / 2];
    let best: { vid: string; score: number } | undefined;
    for (const f of focusables) {
      if (f.vid === here.vid) continue;
      const dx = f.box.x + f.box.w / 2 - hx, dy = f.box.y + f.box.h / 2 - hy;
      const along = dx * dir[0] + dy * dir[1];
      if (along <= 4) continue;
      const score = along + Math.abs(dx * dir[1] + dy * dir[0]) * 2;
      if (!best || score < best.score) best = { vid: f.vid, score };
    }
    if (best) canvasRef.current?.querySelector<HTMLElement>(`[data-bp-id="${CSS.escape(best.vid)}"]`)?.focus();
  };
  const focusProps = (vid: string, box: Box) => ({
    "data-bp-id": vid,
    tabIndex: tabStop === vid ? 0 : -1,
    onFocus: () => { setStop(vid); reveal(box); },
  });

  /* ---------------------------------------------------------------- fullscreen */
  useEffect(() => {
    const sync = () => setFullscreen(typeof document !== "undefined" && document.fullscreenElement === rootRef.current && !!rootRef.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else void rootRef.current?.requestFullscreen?.();
  };

  /* ---------------------------------------------------------------- parts */
  const crumbs: BlueprintGroup[] = [];
  for (let g = groupById.get(level), guard = 0; g && guard < 64; g = g.parent ? groupById.get(g.parent) : undefined, guard++) crumbs.unshift(g);
  const breadcrumb = level ? (
    <nav aria-label="Diagram level" className="flex min-w-0 items-center gap-[5px] text-hz-sm text-hz-fg-muted">
      <button type="button" onClick={up} aria-label="Up one level" className="-ml-1 grid size-5 shrink-0 place-items-center rounded-full hz-transition hover:bg-hz-hover hover:text-hz-fg hz-focus-ring">
        <Icons.ChevronLeft aria-hidden="true" className="size-3.5" />
      </button>
      <button type="button" onClick={() => setLevel("")} className="shrink-0 rounded-hz-chip hz-transition hover:text-hz-fg hz-focus-ring">Overview</button>
      {crumbs.map((g, i) => (
        <span key={g.id} className="flex min-w-0 items-center gap-[5px]">
          <span aria-hidden="true" className="text-hz-fg-subtle">/</span>
          {i === crumbs.length - 1
            ? <span aria-current="location" className="truncate font-medium text-hz-fg">{g.label}</span>
            : <button type="button" onClick={() => setLevel(g.id)} className="truncate rounded-hz-chip hz-transition hover:text-hz-fg hz-focus-ring">{g.label}</button>}
        </span>
      ))}
    </nav>
  ) : null;
  const flowMenu = flows.length > 0 && flow && (
    <DropdownMenu
      align="end"
      items={[{ type: "radio", id: "flows", value: flow.id, options: flows.map((f) => ({ value: f.id, label: f.label })), onValueChange: (id) => { setFlowId(id); setStep(0); } }]}
      trigger={
        <Button size="sm" variant="secondary" aria-label={`Flow: ${flow.label}`} leading={<Icons.Play aria-hidden="true" />} trailing={<Icons.ChevronDown aria-hidden="true" />} className="max-w-56 shrink-0">
          <span className="truncate">{flow.label}</span>
        </Button>
      }
    />
  );
  const fullscreenButton = (
    <Button size="sm" variant="secondary" aria-label={fullscreen ? "Exit full screen" : "Full screen"} aria-pressed={fullscreen} onClick={toggleFullscreen} className={ROUND_ICON} leading={fullscreen ? <Icons.Minimize aria-hidden="true" /> : <Icons.Maximize aria-hidden="true" />} />
  );
  const percent = <span aria-live="polite" className="min-w-8 text-center font-hz-mono text-hz-xs text-hz-fg-muted hz-tabular">{Math.round(view.zoom * 100)}%</span>;
  const groupCount = groups.length, nodeCount = nodes.length;
  const summary = [groupCount ? `${groupCount} ${groupCount === 1 ? "group" : "groups"}` : "", `${nodeCount} ${nodeCount === 1 ? "node" : "nodes"}`, "drag to pan", "⌘ scroll to zoom", groupCount ? "double-click a group to open it" : ""].filter(Boolean).join(" · ");
  const marker = (accent: boolean) => `${uid}-arrow-${accent ? "accent" : "plain"}`;
  const kindsUsed = new Set(layout.edges.map((e) => e.kind));
  const vwNow = width || layout.width;

  const dots = steps.length > 0 && (
    <span aria-hidden="true" className="inline-flex shrink-0 gap-1">
      {steps.map((_, i) => <i key={i} className={cn("h-1.5 rounded-full hz-transition", i < index ? "w-1.5 bg-hz-accent/50" : i === index ? "w-4 bg-hz-accent" : "w-1.5 bg-hz-line-strong")} />)}
    </span>
  );
  const stepCount = steps.length > 0 && <span className="shrink-0 whitespace-nowrap text-hz-xs font-semibold text-hz-accent-fg">Step {index + 1} of {steps.length}</span>;
  const stepChip = chip && <span className="inline-flex h-[18px] shrink-0 items-center whitespace-nowrap rounded-full bg-hz-accent-tint px-[7px] font-hz-mono text-hz-xs font-medium text-hz-accent-fg">{chip}</span>;

  return (
    <div
      ref={setRefs(rootRef, ref)} role="group" aria-label={title ?? "Blueprint"}
      className={cn("flex min-w-0 flex-col overflow-hidden rounded-hz-card bg-hz-surface font-hz-sans text-hz-fg shadow-hz-1 ring-1 ring-hz-line-soft", fullscreen && "h-full rounded-none", className)}
    >
      {narrow ? (
        <div className="flex flex-col gap-2 px-3.5 py-3">
          <div className="flex items-center gap-2">
            <h3 className="min-w-0 flex-1 text-hz-md font-semibold">{title}</h3>
            {fullscreenButton}
          </div>
          {(breadcrumb || flowMenu) && (
            <div className="flex items-center gap-2">
              {breadcrumb}
              <span className="flex-1" />
              {flowMenu}
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2.5 px-3.5 py-3">
          <div className="flex min-w-0 flex-1 flex-col">
            <h3 className="truncate text-hz-md font-semibold">{title}</h3>
            {breadcrumb ?? <span className="truncate text-hz-xs text-hz-fg-muted">{summary}</span>}
          </div>
          {flowMenu}
          <span className="hz-well inline-flex h-hz-control-sm shrink-0 items-center gap-0.5 rounded-full px-0.5">
            <Button size="sm" variant="ghost" aria-label="Zoom out" disabled={view.zoom <= ZOOM.min} onClick={() => zoomAt(1 / ZOOM.step)} className={ROUND_ICON} leading={<Icons.Minus aria-hidden="true" />} />
            {percent}
            <Button size="sm" variant="ghost" aria-label="Zoom in" disabled={view.zoom >= ZOOM.max} onClick={() => zoomAt(ZOOM.step)} className={ROUND_ICON} leading={<Icons.Plus aria-hidden="true" />} />
            <Button size="sm" variant="ghost" aria-label="Fit to view" onClick={fit} className={ROUND_ICON} leading={<Icons.Scan aria-hidden="true" />} />
          </span>
          {fullscreenButton}
        </div>
      )}

      <div
        ref={canvasRef}
        role="group"
        aria-label={level ? `${groupById.get(level)?.label}, opened` : "Diagram"}
        aria-roledescription="canvas"
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={onClickCapture}
        style={fullscreen ? undefined : { height: canvasHeight }}
        className={cn("relative touch-none select-none overflow-hidden bg-hz-panel hz-grid-bg cursor-grab active:cursor-grabbing", fullscreen && "min-h-0 flex-1")}
      >
        <div
          data-bp-content=""
          className="absolute left-0 top-0 origin-top-left"
          style={{ width: layout.width, height: layout.height, transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` } as CSSProperties}
        >
          {layout.groups.filter((g) => !g.collapsed).map((g) => (
            <div
              key={g.vid} data-group-id={g.group.id} onDoubleClick={() => openLevel(g.group.id)}
              style={{ left: g.box.x, top: g.box.y, width: g.box.w, height: g.box.h }}
              className={cn("absolute", g.depth <= 1 ? "rounded-hz-tray bg-hz-well shadow-hz-well" : "rounded-hz-card border border-dashed border-hz-line-strong bg-hz-surface/45")}
            >
              <button
                type="button" {...focusProps(g.vid, { x: g.box.x, y: g.box.y, w: Math.min(g.box.w, 160), h: 28 })}
                onClick={() => openLevel(g.group.id)} aria-label={`Open ${g.group.label}, ${g.nodes} ${g.nodes === 1 ? "node" : "nodes"}`}
                className={cn("absolute top-[9px] rounded-hz-chip hz-focus-ring", GROUP_LABEL, narrow ? "right-3" : "left-3")}
              >
                {g.group.label}<span className="font-normal opacity-70">{g.count}</span>
              </button>
            </div>
          ))}
          <svg aria-hidden="true" width={layout.width} height={layout.height} className="pointer-events-none absolute inset-0 overflow-visible">
            <defs>
              {[false, true].map((accent) => (
                <marker key={String(accent)} id={marker(accent)} viewBox="0 0 8 8" refX={8} refY={4} markerWidth={8} markerHeight={8} markerUnits="userSpaceOnUse" orient="auto">
                  <path d="M0 0L8 4L0 8Z" className={accent ? "fill-hz-accent" : "fill-hz-line-strong"} />
                </marker>
              ))}
            </defs>
            {layout.edges.map((e: LaidEdge) => {
              const st = edgeState.get(e.key) ?? "off";
              return (
                <path
                  key={e.key} d={e.d} data-edge={e.key} data-state={st} fill="none" strokeLinecap="round" strokeLinejoin="round"
                  strokeWidth={st === "cur" ? 2.25 : 1.5}
                  strokeDasharray={st === "cur" ? "6 4" : st === "next" ? "4 4" : DASH[e.kind]}
                  markerEnd={`url(#${marker(st !== "off")})`}
                  className={cn(EDGE_CLASS[st], st === "cur" && !reduced && "hz-animate-flow")}
                />
              );
            })}
          </svg>
          {layout.groups.filter((g) => g.collapsed).map((g) => (
            <button
              key={g.vid} type="button" {...focusProps(g.vid, g.box)} data-group-id={g.group.id}
              onClick={() => openLevel(g.group.id)} aria-label={`Open ${g.group.label}, ${g.nodes} ${g.nodes === 1 ? "node" : "nodes"}`}
              style={{ left: g.box.x, top: g.box.y, width: g.box.w, height: g.box.h }}
              className={cn(NODE_BASE, "bg-hz-well shadow-hz-well hover:bg-hz-hover", lit.has(g.vid) && NODE_CURRENT)}
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-hz-base font-medium text-hz-fg">{g.group.label}</span>
                <span className="truncate font-hz-mono text-hz-xs text-hz-fg-muted">{g.nodes} {g.nodes === 1 ? "node" : "nodes"}</span>
              </span>
              <Icons.ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-hz-fg-subtle" />
            </button>
          ))}
          {layout.nodes.map(({ vid, box, node }) => {
            const kind = node.kind ?? "service";
            const k = KIND[kind];
            return (
              <button
                key={vid} type="button" {...focusProps(vid, box)} data-node-id={node.id} data-kind={kind} data-current={lit.has(vid) ? "" : undefined}
                onClick={() => onNodeClick?.(node.id)}
                style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
                className={cn(NODE_BASE, kind === "external" ? NODE_EXTERNAL : NODE_LOOK, lit.has(vid) && NODE_CURRENT)}
              >
                <span aria-hidden="true" className={cn("grid size-7 shrink-0 place-items-center rounded-hz-key [&_svg]:size-4", k.chip)}>{k.icon}</span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-hz-base font-medium text-hz-fg"><span className="sr-only">{k.text}: </span>{node.label}</span>
                  {node.detail && <span className="truncate font-hz-mono text-hz-xs text-hz-fg-muted">{node.detail}</span>}
                </span>
              </button>
            );
          })}
          {layout.ports.map((p) => (
            <span
              key={p.vid} data-port={p.dir}
              style={{ left: p.box.x, top: p.box.y, width: p.box.w, height: p.box.h }}
              className="absolute inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full border border-dashed border-hz-line-strong bg-hz-surface px-2.5 text-hz-xs text-hz-fg-muted"
            >
              {p.dir === "in" && <Icons.CornerDownRight aria-hidden="true" className="size-3 shrink-0" />}{p.label}
            </span>
          ))}
          {layout.edges.map((e) => e.label && (
            <span
              key={e.key} aria-hidden="true" data-edge-label=""
              style={{ left: e.label.x, top: e.label.y }}
              className={cn("pointer-events-none absolute h-[18px] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-hz-chip px-1.5 text-hz-xs leading-[18px] ring-1", CHIP_CLASS[edgeState.get(e.key) ?? "off"])}
            >{e.label.text}</span>
          ))}
        </div>

        {!narrow && layout.edges.length > 0 && (
          <div aria-hidden="true" className="pointer-events-none absolute bottom-2.5 left-3.5 flex gap-3 text-hz-xs text-hz-fg-muted">
            {kindsUsed.has("data") && <span className="flex items-center gap-[5px]"><i className="inline-block w-[18px] border-t-[1.5px] border-hz-line-strong" />data</span>}
            {kindsUsed.has("async") && <span className="flex items-center gap-[5px]"><i className="inline-block w-[18px] border-t-[1.5px] border-dashed border-hz-line-strong" />async</span>}
            {kindsUsed.has("dependency") && <span className="flex items-center gap-[5px]"><i className="inline-block w-[18px] border-t-2 border-dotted border-hz-line-strong" />dependency</span>}
            {steps.length > 0 && <span className="flex items-center gap-[5px]"><i className="inline-block w-[18px] border-t-2 border-hz-accent" />flow</span>}
          </div>
        )}
        {!narrow && layout.outline.length > 0 && (
          <Minimap outline={layout.outline} width={layout.width} height={layout.height} view={view} viewport={{ w: vwNow, h: vh }}
            onJump={(x, y) => { touched.current = true; setView((v) => ({ ...v, x: vwNow / 2 - x * v.zoom, y: vh / 2 - y * v.zoom })); }} />
        )}
        {narrow && (
          <span className="absolute bottom-2.5 right-2.5 flex h-[26px] items-center gap-1.5 rounded-full bg-hz-surface pl-2 pr-0.5 shadow-hz-1 ring-1 ring-hz-line">
            {percent}
            <button type="button" aria-label="Fit to view" onClick={fit} className="grid size-[22px] place-items-center rounded-full text-hz-fg-muted hz-transition hover:bg-hz-hover hover:text-hz-fg hz-focus-ring">
              <Icons.Scan aria-hidden="true" className="size-3.5" />
            </button>
          </span>
        )}
      </div>

      {steps.length > 0 && current && (narrow ? (
        <div className="flex flex-col gap-2 px-3.5 pb-3.5 pt-3">
          <div className="flex items-center gap-2">{dots}{stepCount}<span className="flex-1" />{stepChip}</div>
          <p aria-live="polite" className="text-hz-sm text-hz-fg">{current.text}</p>
          <div className="flex gap-2">
            <Button variant="secondary" disabled={index === 0} onClick={() => go(index - 1)} leading={<Icons.ChevronLeft aria-hidden="true" />} className="h-hz-control-lg flex-1 text-hz-base">Back</Button>
            <Button variant="primary" disabled={index >= steps.length - 1} onClick={() => go(index + 1)} trailing={<Icons.ChevronRight aria-hidden="true" />} className="h-hz-control-lg flex-1 text-hz-base">Next</Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 hz-hairline-t">
          <Button size="sm" variant="secondary" aria-label="Previous step" disabled={index === 0} onClick={() => go(index - 1)} className={ROUND_ICON} leading={<Icons.ChevronLeft aria-hidden="true" />} />
          <Button size="sm" variant="secondary" aria-label="Next step" disabled={index >= steps.length - 1} onClick={() => go(index + 1)} className={ROUND_ICON} leading={<Icons.ChevronRight aria-hidden="true" />} />
          {dots}{stepCount}
          <span aria-live="polite" className="min-w-0 flex-1 text-hz-sm text-hz-fg">{current.text}</span>
          {stepChip}
        </div>
      ))}
    </div>
  );
}

/** Where the view is: the open level's top items as blocks and the visible area as an accent frame. Click to move there. */
function Minimap({ outline, width, height, view, viewport, onJump }: {
  outline: Box[]; width: number; height: number; view: View; viewport: { w: number; h: number }; onJump: (x: number, y: number) => void;
}) {
  const W = 104, H = 60, P = 3;
  const s = Math.min((W - P * 2) / width, (H - P * 2) / height);
  const ox = (W - width * s) / 2, oy = (H - height * s) / 2;
  const vx = Math.max(0, -view.x / view.zoom), vy = Math.max(0, -view.y / view.zoom);
  const vw = Math.min(width - vx, viewport.w / view.zoom), vh = Math.min(height - vy, viewport.h / view.zoom);
  return (
    <div
      aria-hidden="true"
      onPointerDown={(e) => {
        e.stopPropagation();
        const r = e.currentTarget.getBoundingClientRect();
        onJump((e.clientX - r.left - ox) / s, (e.clientY - r.top - oy) / s);
      }}
      className="absolute bottom-2.5 right-3 h-[60px] w-[104px] cursor-pointer rounded-hz-control bg-hz-surface/85 shadow-hz-1 ring-1 ring-hz-line"
    >
      {outline.map((b, i) => (
        <i key={i} className="absolute bg-hz-line-strong opacity-70" style={{ left: ox + b.x * s, top: oy + b.y * s, width: Math.max(2, b.w * s), height: Math.max(2, b.h * s) }} />
      ))}
      <b className="absolute rounded-hz-chip border-[1.5px] border-hz-accent" style={{ left: ox + vx * s - 1, top: oy + vy * s - 1, width: Math.max(6, vw * s) + 2, height: Math.max(6, vh * s) + 2 }} />
    </div>
  );
}

