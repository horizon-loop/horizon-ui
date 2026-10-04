import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Badge, Icons, TextField } from "@horizonloop/ui";
import { sections } from "../../../playground/src/sections/registry";
import type { SectionDef } from "../../../playground/src/sections/registry";
import { AgentDashboard } from "../../../playground/src/screens/AgentDashboard";
import { PageHasToaster } from "../../../playground/src/LocalToaster";
import { CATALOG, COMPONENT_COUNT, groupAnchor } from "../shared/catalog";
import { SiteChrome } from "../shared/Chrome";
import { ScaledFrame } from "../shared/ScaledFrame";
import { utilitySections } from "./Utilities";

/* The playground's specimen sections, plus the two utilities it has no specimen for, in registry order. */
const ALL: SectionDef[] = [...sections.filter((s) => s.group === "Foundations"), ...utilitySections, ...sections.filter((s) => s.group !== "Foundations")];
const GROUPS = [...new Set(ALL.map((s) => s.group))];
const BLURB: Record<string, string> = {
  ...Object.fromEntries(CATALOG.map((g) => [g.group, g.blurb])),
  Screens: "Whole screens composed only from HorizonUI parts, live and scaled to fit.",
};

/** Renders its section only while it is near the viewport, and a placeholder of the last measured height otherwise.
 * Keeping every visited section mounted built ~10k nodes and ~190 never-ending CSS animations (spinners, skeletons,
 * shimmers), which made scrolling and the composed screens crawl.
 * - Mounting runs as a transition, so React renders the section in slices and scroll frames keep coming.
 * - Hysteresis: a section mounts within 1200px of the viewport but unmounts only past 3600px, so scrolling back and forth
 *   does not remount it. Specimen state resets once it is far away; the remembered height keeps the page from jumping. */
function Windowed({ estimate, children }: { estimate: number; children: () => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const height = useRef(estimate);
  const nearRef = useRef(near);
  nearRef.current = near;
  useEffect(() => {
    const el = ref.current!;
    const enter = new IntersectionObserver(([e]) => { if (e.isIntersecting) startTransition(() => setNear(true)); }, { rootMargin: "1200px 0px" });
    const leave = new IntersectionObserver(([e]) => { if (!e.isIntersecting) setNear(false); }, { rootMargin: "3600px 0px" });
    const ro = new ResizeObserver(() => { if (nearRef.current) height.current = el.offsetHeight; });
    enter.observe(el);
    leave.observe(el);
    ro.observe(el);
    return () => { enter.disconnect(); leave.disconnect(); ro.disconnect(); };
  }, []);
  return <div ref={ref}>{near ? children() : <div className="ks-placeholder" style={{ height: height.current }} />}</div>;
}

/* The site chrome mounts the page's Toaster, so specimens must not add their own (each live Toaster renders every toast). */
const SCREEN_RENDER: Record<string, () => ReactNode> = { "screens-agent-dashboard": () => <AgentDashboard toaster={false} /> };

function SectionBody({ def }: { def: SectionDef }) {
  if (def.bare) {
    const { width, height } = def.viewport ?? { width: 1440, height: 900 };
    return (
      <ScaledFrame width={width} height={height} className="ks-screen">
        <div className="bg-hz-canvas p-3" style={{ height }}>{(SCREEN_RENDER[def.id] ?? def.render)()}</div>
      </ScaledFrame>
    );
  }
  return <PageHasToaster.Provider value={true}><div className="ks-grid">{def.render()}</div></PageHasToaster.Provider>;
}

function Sink() {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(ALL[0].id);

  const q = query.trim().toLowerCase();
  const visible = useMemo(
    () => (q ? ALL.filter((s) => `${s.title} ${s.group} ${s.id}`.toLowerCase().includes(q)) : ALL),
    [q],
  );

  /* Jump to a section or group. Sections near the target mount (as transitions) once it is in view and replace their
   * estimated height with the real one, which moves the target; so it is re-aligned every frame until it has held still
   * for 400ms, giving up after 6s. A user scroll (wheel, touch, key) cancels the re-aligning. */
  const go = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    history.replaceState(null, "", `#${id}`);
    const start = performance.now();
    let stableSince = start;
    let cancelled = false;
    const cancel = () => { cancelled = true; };
    const events = ["wheel", "touchstart", "keydown"] as const;
    events.forEach((t) => window.addEventListener(t, cancel, { once: true, passive: true }));
    const done = () => events.forEach((t) => window.removeEventListener(t, cancel));
    const tick = (now: number) => {
      if (cancelled) return done();
      const off = el.getBoundingClientRect().top - (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
      if (Math.abs(off) > 1) { el.scrollIntoView({ block: "start" }); stableSince = now; }
      if (now - stableSince > 400 || now - start > 6000) return done();
      requestAnimationFrame(tick);
    };
    el.scrollIntoView({ block: "start" });
    requestAnimationFrame(tick);
  };

  useEffect(() => {
    if (location.hash.length > 1) go(decodeURIComponent(location.hash.slice(1))); // the initial deep link only
  }, []);

  /* Scroll spy: the topmost section under the nav is the active one in the sidebar. */
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (hit) setActive(hit.target.id);
    }, { rootMargin: "-80px 0px -65% 0px" });
    document.querySelectorAll(".ks-section").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [visible]);

  const link = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); go(id); };

  return (
    <div className="ks">
      <aside className="ks-nav" aria-label="Sections">
        <TextField size="sm" placeholder="Filter sections" value={query} onChange={(e) => setQuery(e.target.value)} leading={<Icons.Search />} clearable onClear={() => setQuery("")} aria-label="Filter sections" />
        {GROUPS.map((g) => {
          const items = visible.filter((s) => s.group === g);
          if (!items.length) return null;
          return (
            <div key={g} className="grp">
              <a className="ghead" href={`#${groupAnchor(g)}`} onClick={link(groupAnchor(g))}>{g}<span>{items.length}</span></a>
              {items.map((s) => (
                <a key={s.id} className="sec" href={`#${s.id}`} data-active={active === s.id} onClick={link(s.id)}>{s.title}</a>
              ))}
            </div>
          );
        })}
      </aside>

      <main className="ks-main">
        <div className="ks-hero">
          <p className="eyebrow">the kitchen sink</p>
          <h1 className="display h2">Every component, live.</h1>
          <p className="sub">
            All {COMPONENT_COUNT} components in every variant, size and state, most of them side by side in light and dark. Everything here is
            interactive: type, press, open the menus. The theme switch in the nav re-themes the page around them.
          </p>
          <div className="ks-index">
            {CATALOG.map((g) => (
              <a key={g.group} className="cat" href={`#${groupAnchor(g.group)}`} onClick={link(groupAnchor(g.group))}>
                <div className="top"><span className="h3">{g.group}</span><Badge variant="soft" tone={g.group === "AI" ? "ai" : "neutral"}>{g.components.length}</Badge></div>
                <p>{g.blurb}</p>
              </a>
            ))}
          </div>
        </div>

        {visible.length === 0 && <p className="ks-empty">No section matches “{query}”.</p>}
        {GROUPS.map((g) => {
          const items = visible.filter((s) => s.group === g);
          if (!items.length) return null;
          return (
            <section key={g} className="ks-group" id={groupAnchor(g)}>
              <header><h2 className="display">{g}</h2><p>{BLURB[g]}</p></header>
              {items.map((s) => (
                <div key={s.id} className="ks-section" id={s.id}>
                  <h3>{s.title}<a href={`#${s.id}`} onClick={link(s.id)} aria-label={`Link to ${s.title}`}>#</a></h3>
                  <Windowed estimate={s.bare ? 640 : 900}>{() => <SectionBody def={s} />}</Windowed>
                </div>
              ))}
            </section>
          );
        })}
      </main>
    </div>
  );
}

export function KitchenSink() {
  return <SiteChrome page="kitchensink">{() => <Sink />}</SiteChrome>;
}
