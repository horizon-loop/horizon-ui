import { useEffect, useRef, useSyncExternalStore } from "react";
import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { LAYER, TOASTER_ATTR } from "../../lib/layers";
import { TONE_FG, TONE_TEXT, toneIcon } from "../../lib/tone";
import type { Tone } from "../../lib/types";
import { useReducedMotion } from "../../lib/useReducedMotion";
import { useHorizon } from "../foundations/HorizonProvider";
import { Button } from "../actions/Button";
import { IconButton } from "../actions/IconButton";
import * as Icons from "../../icons/index";

export interface ToastOptions {
  title: ReactNode;
  description?: ReactNode;
  tone?: Tone;
  action?: { label: string; onClick: () => void };
  /** Milliseconds before auto-dismiss. Default 5000; `Infinity` keeps it until dismissed. */
  duration?: number;
  icon?: ReactNode;
  /** Reusing an id replaces that toast in place. */
  id?: string;
}
type Extra = Omit<ToastOptions, "title" | "tone">;

interface Entry { opts: ToastOptions; rev: number; leaving: boolean }

/* Module-level store: `toast()` works anywhere; any mounted Toaster renders it. */
let entries: Entry[] = [];
const STORE_CAP = 20;
let mounted = 0;
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => { entries = [...entries]; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const snapshot = () => entries;

function push(opts: ToastOptions): string {
  const id = opts.id ?? `hz-toast-${++seq}`;
  const next: Entry = { opts: { ...opts, id }, rev: 0, leaving: false };
  const i = entries.findIndex((e) => e.opts.id === id);
  if (i >= 0) { next.rev = entries[i].rev + 1; entries[i] = next; } else entries.push(next);
  // Without a Toaster nothing trims the store; keep the newest STORE_CAP so it cannot grow forever.
  if (entries.length > STORE_CAP) entries = entries.slice(-STORE_CAP);
  emit();
  return id;
}
function remove(id: string) {
  entries = entries.filter((e) => e.opts.id !== id);
  emit();
}
function dismiss(id?: string) {
  // With no Toaster mounted there is nothing to animate out.
  if (mounted === 0) { entries = id ? entries.filter((e) => e.opts.id !== id) : []; emit(); return; }
  entries = entries.map((e) => (id === undefined || e.opts.id === id ? { ...e, leaving: true } : e));
  emit();
}

/** Show a notification. Returns its id. Needs a mounted `Toaster`. */
export const toast = Object.assign((opts: ToastOptions) => push(opts), {
  success: (title: ReactNode, opts?: Extra) => push({ ...opts, title, tone: "success" }),
  error: (title: ReactNode, opts?: Extra) => push({ ...opts, title, tone: "danger" }),
  ai: (title: ReactNode, opts?: Extra) => push({ ...opts, title, tone: "ai" }),
  dismiss,
  /** Shows `loading`, then swaps to `success` or `error`. Resolves or rejects exactly as `p` does. */
  promise<T>(p: Promise<T>, msgs: { loading: ReactNode; success: ReactNode; error: ReactNode }): Promise<T> {
    const id = push({ title: msgs.loading, tone: "neutral", icon: <Icons.Refresh className="hz-animate-spin" />, duration: Infinity });
    // A toast dismissed while loading must not come back on settle.
    const alive = () => entries.some((e) => e.opts.id === id && !e.leaving);
    p.then(
      () => { if (alive()) push({ id, title: msgs.success, tone: "success" }); },
      () => { if (alive()) push({ id, title: msgs.error, tone: "danger" }); },
    );
    return p;
  },
});

export interface ToasterProps {
  position?: "bottom-right" | "top-right" | "bottom-left" | "top-center";
  /** Visible toasts; older ones are dropped. Default 5. */
  max?: number;
  /** Renders three static sample toasts (previews, screenshots) instead of the live store. */
  demo?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const POSITION: Record<NonNullable<ToasterProps["position"]>, string> = {
  "bottom-right": "fixed bottom-4 right-4 items-end",
  "top-right": "fixed top-4 right-4 items-end",
  "bottom-left": "fixed bottom-4 left-4 items-start",
  "top-center": "fixed top-4 left-1/2 -translate-x-1/2 items-center",
};

const DEMO: ToastOptions[] = [
  { id: "d1", title: "Pushed 3 commits", description: "main to origin/main", tone: "success" },
  { id: "d2", title: "Apollo finished the refactor", description: "12 files changed. Review the diff.", tone: "ai" },
  { id: "d3", title: "Build failed", description: "Cannot find RateTable", tone: "danger", action: { label: "Open log", onClick: () => {} } },
];

const EXIT_MS = 160;
const DEFAULT_MS = 5000;

function ToastCard({ opts, leaving, slide, onDismiss, ...handlers }: {
  opts: ToastOptions; leaving?: boolean; slide: boolean; onDismiss?: () => void;
  onMouseEnter?: () => void; onMouseLeave?: () => void; onFocus?: () => void; onBlur?: () => void;
}) {
  const tone = opts.tone ?? "neutral";
  return (
    <div
      data-toast=""
      role={tone === "danger" ? "alert" : undefined}
      className={cn(
        "pointer-events-auto relative flex w-[360px] max-w-[calc(100vw-2rem)] items-start gap-3 overflow-hidden rounded-hz-card bg-hz-raised p-3 text-hz-fg shadow-hz-3",
        leaving ? "hz-animate-fade-out" : slide && "hz-animate-slide-up",
      )}
      {...handlers}
    >
      {tone === "ai" && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-hz-ai" />}
      <span aria-hidden="true" className={cn("mt-0.5 shrink-0 [&_svg]:size-4", tone === "ai" ? TONE_TEXT.ai : TONE_FG[tone])}>{opts.icon ?? toneIcon(tone)}</span>
      <div className="min-w-0 flex-1">
        <div data-toast-title="" className="text-hz-md font-medium">{opts.title}</div>
        {opts.description && <div className="mt-0.5 text-hz-base text-hz-fg-muted">{opts.description}</div>}
        {opts.action && (
          <Button variant="ghost" size="sm" className="-ml-2.5 mt-1.5" onClick={opts.action.onClick}>{opts.action.label}</Button>
        )}
      </div>
      <IconButton variant="ghost" size="sm" tooltip={false} label="Dismiss notification" icon={<Icons.Close />} onClick={onDismiss} className="-mr-1 -mt-1" />
    </div>
  );
}

/* One live toast: owns its auto-dismiss timer (paused on hover/focus) and its exit timer. */
function LiveToast({ entry, slide }: { entry: Entry; slide: boolean }) {
  const { opts, rev, leaving } = entry;
  const id = opts.id!;
  const duration = opts.duration ?? DEFAULT_MS;
  const remaining = useRef(duration);
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const paused = useRef(false);
  const hovered = useRef(false);
  const focused = useRef(false);
  const leavingRef = useRef(leaving);
  leavingRef.current = leaving;

  const stop = () => { clearTimeout(timer.current); timer.current = undefined; };
  const start = () => {
    stop();
    if (!Number.isFinite(remaining.current) || paused.current) return;
    startedAt.current = Date.now();
    timer.current = setTimeout(() => dismiss(id), remaining.current);
  };

  // A new revision (promise swap, id reuse) resets the clock.
  useEffect(() => {
    remaining.current = duration;
    if (!leaving) start();
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rev, duration, leaving]);

  // Once dismissed, fade out and then drop from the store (immediately without the slide/fade).
  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => remove(id), slide ? EXIT_MS : 0);
    return () => clearTimeout(t);
  }, [leaving, id, slide]);

  const pause = () => {
    if (leaving || paused.current) return;
    paused.current = true;
    if (timer.current !== undefined) remaining.current -= Date.now() - startedAt.current;
    stop();
  };
  const resume = () => { paused.current = false; if (!leaving) start(); };
  // Hover and focus are tracked separately: the timer resumes only when neither is active.
  const sync = () => (hovered.current || focused.current ? pause() : resume());

  // A leaving entry whose Toaster goes away would otherwise linger in the store.
  useEffect(() => () => { if (leavingRef.current) remove(id); }, [id]);

  return (
    <ToastCard
      opts={opts} leaving={leaving} slide={slide} onDismiss={() => dismiss(id)}
      onMouseEnter={() => { hovered.current = true; sync(); }}
      onMouseLeave={() => { hovered.current = false; sync(); }}
      onFocus={() => { focused.current = true; sync(); }}
      onBlur={() => { focused.current = false; sync(); }}
    />
  );
}

/** Renders the toast stack (newest at the bottom). Mount once near the app root. The region is a polite live
 * region; error toasts carry `role="alert"` so they are announced assertively. Not portalled: it lives in the tree
 * so it inherits theme and density.
 *
 * @example
 * ```tsx
 * <Toaster demo />
 * ```
 * @see {@link https://horizonui.dev/docs/components/toaster.md}
 */
export function Toaster({ position = "bottom-right", max = 5, demo = false, className, ref }: ToasterProps) {
  const items = useSyncExternalStore(subscribe, snapshot, snapshot);
  const { reducedMotion } = useHorizon();
  const mediaReduced = useReducedMotion();
  const slide = !(reducedMotion || mediaReduced);

  useEffect(() => {
    if (demo) return;
    mounted++;
    return () => {
      mounted--;
      // Entries already dismissed (fading out) have no Toaster left to finish removing them.
      if (mounted === 0 && entries.some((e) => e.leaving)) { entries = entries.filter((e) => !e.leaving); emit(); }
    };
  }, [demo]);

  // Drop the oldest beyond `max` so hidden toasts never leave stale timers or reappear.
  useEffect(() => {
    if (demo) return;
    const over = entries.length - max;
    if (over > 0) { entries = entries.slice(over); emit(); }
  }, [items, max, demo]);

  return (
    <div
      ref={ref}
      role="status"
      aria-live="polite"
      {...{ [TOASTER_ATTR]: "" }}
      className={cn("pointer-events-none flex flex-col gap-2", LAYER.toast, demo ? "items-start" : POSITION[position], className)}
    >
      {demo
        ? DEMO.map((o) => <ToastCard key={o.id} opts={o} slide={false} />)
        : items.slice(-max).map((e) => <LiveToast key={e.opts.id} entry={e} slide={slide} />)}
    </div>
  );
}
