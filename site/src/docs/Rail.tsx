import { useEffect, useState } from "react";
import type { ReactNode } from "react";

export interface TocItem { id: string; label: string; href: string }

/** The right rail: "On this page" with the section in view marked, then any extra groups (Related, Source). */
export function Rail({ toc, children }: { toc: TocItem[]; children?: ReactNode }) {
  const [active, setActive] = useState(toc[0]?.id);
  useEffect(() => {
    // The section in view is the last heading above the upper third of the viewport.
    const onScroll = () => {
      let cur = toc[0]?.id;
      for (const t of toc) {
        const el = document.getElementById(t.id);
        if (el && el.getBoundingClientRect().top < window.innerHeight / 3) cur = t.id;
      }
      setActive(cur);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [toc]);
  return (
    <aside className="doc-rail" aria-label="On this page">
      <div className="doc-eb">On this page</div>
      <nav className="doc-toc">
        {toc.map((t) => <a key={t.id} href={t.href} aria-current={t.id === active ? "true" : undefined}>{t.label}</a>)}
      </nav>
      {children}
    </aside>
  );
}

export function RailGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <div className="doc-eb">{title}</div>
      <nav className="doc-toc">{children}</nav>
    </>
  );
}
