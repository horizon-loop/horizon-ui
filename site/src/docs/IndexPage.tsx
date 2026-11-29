import { COMPONENT_COUNT } from "../shared/catalog";
import { siteHref } from "../shared/Chrome";
import { FAMILIES } from "./data";
import { Prose } from "./Parts";
import { Rail, RailGroup } from "./Rail";
import { href } from "./route";

/** Every component by family, each with the first sentence of its JSDoc. */
export function IndexPage() {
  return (
    <>
      <main className="doc-main">
        <nav className="doc-crumb" aria-label="Breadcrumb"><span aria-current="page">Components</span></nav>
        <h1 className="doc-h1">Components</h1>
        <p className="doc-lede">
          {COMPONENT_COUNT} components in {FAMILIES.length} families. Every page has a live preview, the component's stories with their
          code, its props read from the TypeScript source, and where it exists in GPUI, Compose and SwiftUI.
        </p>
        {FAMILIES.map((f) => (
          <section key={f.slug} className="doc-sect" aria-labelledby={f.slug}>
            <h2 id={f.slug} className="doc-h2">{f.group} <span className="doc-count">{f.docs.length}</span></h2>
            <p className="doc-note">{f.blurb}</p>
            <div className="doc-grid">
              {f.docs.map((d) => (
                <a key={d.slug} className="doc-tile" href={href.component(d.slug)}>
                  <b>{d.name}</b>
                  <Prose text={d.summary} />
                </a>
              ))}
            </div>
          </section>
        ))}
      </main>
      <Rail toc={FAMILIES.map((f) => ({ id: f.slug, label: f.group, href: href.index(f.slug) }))}>
        <RailGroup title="Also">
          <a href={siteHref("docs", "kitchensink")}>Open the kitchen sink</a>
          <a href="../llms.txt">llms.txt</a>
        </RailGroup>
      </Rail>
    </>
  );
}
