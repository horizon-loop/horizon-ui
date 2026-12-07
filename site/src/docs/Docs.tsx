import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { CommandPalette, Icons, Kbd, SearchField } from "@horizonloop/ui";
import type { CommandItem } from "@horizonloop/ui";
import { SiteChrome } from "../shared/Chrome";
import { DOCS, FAMILIES, START_SECTIONS } from "./data";
import type { ComponentDoc } from "./data";
import { ComponentPage } from "./ComponentPage";
import { IndexPage } from "./IndexPage";
import { StartPage } from "./StartPage";
import { GUIDE_IDS, GUIDES, GuidePage } from "./GuidePage";
import { href, parseRoute, useHash } from "./route";
import type { Route } from "./route";

const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

function NavGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <nav className="doc-group" aria-label={title}>
      <div className="doc-eb">{title}</div>
      {children}
    </nav>
  );
}

function NavLink({ to, on, children }: { to: string; on?: boolean; children: ReactNode }) {
  return <a className={on ? "doc-navlink hz-key" : "doc-navlink"} href={to} aria-current={on ? "page" : undefined}>{children}</a>;
}

/** The left column: a filter over component names (focus it with /), Getting started, the current family, the others. */
function Sidebar({ route }: { route: Route }) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const side = useRef<HTMLElement>(null);
  // The current page's link stays in view inside the sidebar (only the sidebar scrolls, never the page).
  useLayoutEffect(() => {
    const box = side.current!;
    const on = box.querySelector<HTMLElement>('[aria-current="page"]');
    if (!on) return;
    const top = on.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    if (top < box.scrollTop || top + on.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = top - box.clientHeight / 2;
  }, [route]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey && !typing(e.target)) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const current = route.kind === "component" ? route.doc.family : route.kind === "index" ? FAMILIES.find((f) => f.slug === route.family)?.group : undefined;
  const q = query.trim().toLowerCase();
  const matches = q ? FAMILIES.map((f) => ({ ...f, docs: f.docs.filter((d) => d.name.toLowerCase().includes(q)) })).filter((f) => f.docs.length) : [];
  const link = (d: ComponentDoc) => (
    <NavLink key={d.slug} to={href.component(d.slug)} on={route.kind === "component" && route.doc === d}>{d.name}</NavLink>
  );

  return (
    <aside ref={side} className="doc-side" aria-label="Docs">
      <SearchField
        ref={input}
        size="sm"
        aria-label="Filter components"
        placeholder="Filter components"
        shortcut={["/"]}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onClear={() => setQuery("")}
        onKeyDown={(e) => { if (e.key === "Escape") { setQuery(""); e.currentTarget.blur(); } }}
      />
      {q ? (
        matches.length ? (
          matches.map((f) => <NavGroup key={f.group} title={f.group}>{f.docs.map(link)}</NavGroup>)
        ) : (
          <p className="doc-nomatch">No component matches “{query.trim()}”.</p>
        )
      ) : (
        <>
          <NavGroup title="Getting started">
            {START_SECTIONS.map((s) => (
              <NavLink key={s.id} to={href.start(s.id)} on={route.kind === "start" && (route.section ?? START_SECTIONS[0].id) === s.id}>{s.label}</NavLink>
            ))}
            {GUIDE_IDS.map((id) => <NavLink key={id} to={href.guide(id)} on={route.kind === "guide" && route.guide === id}>{GUIDES[id].title}</NavLink>)}
          </NavGroup>
          {current && <NavGroup title={current}>{FAMILIES.find((f) => f.group === current)!.docs.map(link)}</NavGroup>}
          <NavGroup title="Families">
            {FAMILIES.filter((f) => f.group !== current).map((f) => (
              <NavLink key={f.slug} to={href.index(f.slug)}>{f.group}<b>{f.docs.length}</b></NavLink>
            ))}
          </NavGroup>
        </>
      )}
    </aside>
  );
}

/** ⌘K: the library's CommandPalette over every component and the Getting started sections. */
function useSearchItems(): CommandItem[] {
  return useMemo(() => [
    ...START_SECTIONS.map((s) => ({ id: `start-${s.id}`, label: s.label, group: "Getting started", icon: <Icons.FileText />, onSelect: () => { window.location.hash = href.start(s.id); } })),
    ...GUIDE_IDS.map((id) => ({ id, label: GUIDES[id].title, group: "Getting started", icon: <Icons.FileText />, onSelect: () => { window.location.hash = href.guide(id); } })),
    ...DOCS.map((d) => ({ id: d.slug, label: d.name, group: d.family, detail: d.family, onSelect: () => { window.location.hash = href.component(d.slug); } })),
  ], []);
}

function SearchKey({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className="doc-search hz-well hz-focus-ring" onClick={onOpen} aria-label="Search docs" aria-keyshortcuts="Meta+K Control+K">
      <Icons.Search aria-hidden="true" />
      <span>Search docs</span>
      <Kbd keys={["⌘", "K"]} />
    </button>
  );
}

const TITLE = "HorizonUI docs";

export function Docs() {
  const hash = useHash();
  const route = useMemo(() => parseRoute(hash), [hash]);
  const [searching, setSearching] = useState(false);
  const items = useSearchItems();

  // A new page starts at the top; a section link (#/components/toolbar/props, #/theming) scrolls to its heading.
  const pageKey = route.kind === "component" ? route.doc.slug : route.kind;
  const section = route.kind === "component" || route.kind === "start" ? route.section : route.kind === "index" ? route.family : undefined;
  const lastPage = useRef<string | null>(null);
  useEffect(() => {
    const samePage = lastPage.current === pageKey;
    const first = lastPage.current === null;
    lastPage.current = pageKey;
    if (section) {
      const el = document.getElementById(section);
      // "instant": the site's CSS smooth scroll would otherwise animate a jump to another page.
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 72, behavior: samePage ? "smooth" : "instant" });
    } else if (!samePage && !first) window.scrollTo({ top: 0, behavior: "instant" });
  }, [pageKey, section]);

  useEffect(() => {
    document.title = route.kind === "component" ? `${route.doc.name} · ${TITLE}` : route.kind === "index" ? `Components · ${TITLE}` : route.kind === "guide" ? `${GUIDES[route.guide].title} · ${TITLE}` : TITLE;
  }, [route]);

  return (
    <SiteChrome page="docs" search={<SearchKey onOpen={() => setSearching(true)} />}>
      {(theme) => (
        <div className="doc-body">
          <Sidebar route={route} />
          {route.kind === "component" ? (
            <ComponentPage key={route.doc.slug} doc={route.doc} theme={theme} />
          ) : route.kind === "index" ? (
            <IndexPage />
          ) : route.kind === "start" ? (
            <StartPage theme={theme} />
          ) : route.kind === "guide" ? (
            <GuidePage guide={route.guide} />
          ) : (
            <main className="doc-main">
              <h1 className="doc-h1">Not found</h1>
              <p className="doc-lede">Nothing lives at <code className="doc-ic">#/{route.path}</code>. Try the <a className="doc-link" href={href.index()}>component index</a> or press ⌘K.</p>
            </main>
          )}
          <CommandPalette open={searching} onOpenChange={setSearching} items={items} tabs={[]} placeholder="Search components and docs" />
        </div>
      )}
    </SiteChrome>
  );
}
