import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ComponentType } from "react";
import * as HZ from "@horizonloop/ui";
import { HorizonProvider, SegmentedControl } from "@horizonloop/ui";
import type { Theme } from "@horizonloop/ui";
import { ScaledFrame } from "../shared/ScaledFrame";
import type { ComponentDoc, StoryDoc } from "./data";
import { loadStory } from "./previews";

const LIB = HZ as unknown as Record<string, ComponentType<Record<string, unknown>>>;

/** Components whose zero-prop render is not the component on its own: they need a parent or neighbours (TabPanel, Radio,
 * StatusBarItem; a Groove, ToolbarSeparator or Divider between other things), have no demo and render empty (Stack,
 * Inline, ScrollArea), show nothing visible (VisuallyHidden, HorizonProvider, Toaster until a toast fires) or render
 * somewhere else (Portal). Their stage shows the first story instead. */
const STORY_PREVIEW = new Set([
  "HorizonProvider", "Stack", "Inline", "Divider", "Groove", "ScrollArea", "VisuallyHidden", "Portal",
  "ToolbarSeparator", "Radio", "Toaster", "TabPanel", "StatusBarItem",
]);

export function previewsStory(doc: ComponentDoc): StoryDoc | undefined {
  return STORY_PREVIEW.has(doc.name) ? doc.stories[0] : undefined;
}

/** The props the stage passes besides `size`, all of which keep the demo (the demo rule ignores them): an overlay that
 * can portal into the stage opens there, non-modal, so it shows without locking the page; the command palette renders in
 * flow. */
function stageProps(doc: ComponentDoc, host: HTMLElement | null): Record<string, unknown> {
  const names = new Set(doc.props.map((p) => p.name));
  const portals = names.has("container");
  return {
    ...(portals && names.has("defaultOpen") ? { defaultOpen: true } : {}),
    ...(portals ? { container: host } : {}),
    ...(names.has("modal") ? { modal: false } : {}),
    ...(names.has("inline") ? { inline: true } : {}),
  };
}

/** The JSX the stage renders, for its caption and the Usage card. */
export function previewJsx(doc: ComponentDoc, size: string | undefined): string {
  const attrs = Object.entries(stageProps(doc, null)).map(([k, v]) => (k === "container" ? ` ${k}={stage}` : v === true ? ` ${k}` : ` ${k}={${String(v)}}`));
  if (size) attrs.unshift(` size="${size}"`);
  return `<${doc.name}${attrs.join("")} />`;
}

/** The size switch: a `size` prop whose type is a set of string literals, its default first. */
export function sizeOptions(doc: ComponentDoc): { values: string[]; initial?: string } {
  const p = doc.props.find((x) => x.name === "size" && x.values);
  if (!p?.values) return { values: [] };
  const initial = p.default?.replace(/^"|"$/g, "");
  return { values: initial && p.values.includes(initial) ? [initial, ...p.values.filter((v) => v !== initial)] : p.values, initial };
}

function InlineStory({ component, story }: { component: string; story: string }) {
  const [C, setC] = useState<ComponentType | null>(null);
  useEffect(() => {
    let live = true;
    loadStory(component, story).then((s) => live && setC(() => s));
    return () => { live = false; };
  }, [component, story]);
  return C ? <C /> : null;
}

/** The live preview: the component with no props (its built-in demo) on the gradient stage, with size and theme switches.
 * Overlays portal into the stage (a transformed box), so an open dialog stays inside it. Full screens (AppFrame,
 * SettingsLayout) render at their design size, scaled to fit. `size` is the switch's value; `explicitSize` is set when it
 * differs from the component's default, and only then is it passed. */
export function MainPreview({ doc, theme, sizes, size, explicitSize, onSize }: {
  doc: ComponentDoc; theme: Theme; sizes: string[]; size?: string; explicitSize?: string; onSize: (s: string) => void;
}) {
  const [stageTheme, setStageTheme] = useState(theme);
  useEffect(() => setStageTheme(theme), [theme]);
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const story = previewsStory(doc);
  const screen = doc.viewport && doc.viewport.width > 1000 ? doc.viewport : undefined;
  const needsHost = doc.props.some((p) => p.name === "container");
  const C = LIB[doc.name];
  const props = { ...stageProps(doc, host), ...(explicitSize ? { size: explicitSize } : {}) };
  const live = story ? <InlineStory component={doc.name} story={story.id} /> : needsHost && !host ? null : <C {...props} />;
  return (
    <section className="doc-card doc-preview" aria-label="Preview">
      <HorizonProvider
        ref={setHost}
        theme={stageTheme}
        className="doc-stage"
        style={{ minHeight: doc.viewport && needsHost ? doc.viewport.height : undefined }}
      >
        <div className="doc-dots hz-grid-bg" aria-hidden="true" />
        {screen ? <ScaledFrame width={screen.width} height={screen.height} className="doc-fit">{live}</ScaledFrame> : <div className="doc-live">{live}</div>}
      </HorizonProvider>
      <div className="doc-bar">
        {!story && sizes.length > 1 && (
          <SegmentedControl size="sm" aria-label="Size" value={size ?? ""} onValueChange={onSize} options={sizes.map((v) => ({ value: v, label: v }))} />
        )}
        <SegmentedControl
          size="sm"
          aria-label="Preview theme"
          value={stageTheme}
          onValueChange={(v) => setStageTheme(v as Theme)}
          options={[{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }]}
        />
        <span className="doc-file">{story ? `${story.title} · from the stories` : `${previewJsx(doc, explicitSize)} · the built-in demo`}</span>
      </div>
    </section>
  );
}

/** One story in an iframe (docs/frame.html): whatever it opens, locks or focuses stays in the frame. The frame grows to
 * its content; stories designed for a wide viewport (Dialog 900, AppFrame 1280) render at that width, scaled to fit. */
export function StoryFrame({ doc, story, theme }: { doc: ComponentDoc; story: StoryDoc; theme: Theme }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const [avail, setAvail] = useState(0);
  const [height, setHeight] = useState<number | null>(null);
  const [src] = useState(() => `frame.html?c=${encodeURIComponent(doc.name)}&s=${encodeURIComponent(story.id)}&t=${theme}`);

  useLayoutEffect(() => {
    const el = box.current!;
    const fit = () => setAvail(el.clientWidth);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && typeof e.data?.hzFrameHeight === "number") setHeight(e.data.hzFrameHeight);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ hzTheme: theme }, window.location.origin);
  }, [theme]);

  const width = doc.viewport && doc.viewport.width > avail ? doc.viewport.width : avail;
  const scale = avail && width > avail ? avail / width : 1;
  const h = Math.max(height ?? 120, doc.viewport?.height ?? 0);
  return (
    <div ref={box} className="doc-frame" style={{ height: h * scale }}>
      {avail > 0 && (
        <iframe
          ref={frame}
          src={src}
          title={`${doc.name} example: ${story.title}`}
          loading="lazy"
          onLoad={() => frame.current?.contentWindow?.postMessage({ hzTheme: themeRef.current }, window.location.origin)}
          style={{ width, height: h, transform: scale < 1 ? `scale(${scale})` : undefined }}
        />
      )}
    </div>
  );
}
