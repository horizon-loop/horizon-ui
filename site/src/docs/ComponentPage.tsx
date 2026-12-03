import { Fragment, useMemo, useState } from "react";
import { Icons } from "@horizonloop/ui";
import type { Theme } from "@horizonloop/ui";
import { SNIPPETS } from "../shared/snippets";
import { DOCS, REPOS, familyOf, nativesOf } from "./data";
import type { ComponentDoc } from "./data";
import { CodeCard, KeyboardTable, PropsTable, Prose, Section } from "./Parts";
import type { CodeTab } from "./Parts";
import { MainPreview, StoryFrame, previewJsx, previewsStory, sizeOptions } from "./Preview";
import { Rail, RailGroup } from "./Rail";
import type { TocItem } from "./Rail";
import { href } from "./route";

const RUNTIME_ROWS = [
  { id: "gpui", label: "GPUI · Rust", repo: REPOS.gpui },
  { id: "compose", label: "Jetpack Compose", repo: REPOS.mobile },
  { id: "swiftui", label: "SwiftUI", repo: REPOS.mobile },
] as const;

function RuntimesTable({ doc }: { doc: ComponentDoc }) {
  const natives = nativesOf(doc.name);
  const closest = SNIPPETS[doc.name]?.mobileClosest;
  return (
    <div className="doc-tablewrap">
      <table className="doc-table">
        <colgroup><col style={{ width: "26%" }} /><col style={{ width: "26%" }} /><col /></colgroup>
        <thead><tr><th>Runtime</th><th>Component</th><th>Source</th></tr></thead>
        <tbody>
          <tr>
            <td>React</td>
            <td><code className="doc-type">{doc.name}</code></td>
            <td><a className="doc-link" href={REPOS.react + doc.source}>{doc.source}</a></td>
          </tr>
          {RUNTIME_ROWS.map((r) => {
            const n = natives[r.id];
            return (
              <tr key={r.id}>
                <td>{r.label}</td>
                <td>{n ? <code className="doc-type">{n.name}</code> : <span className="doc-none">Not available{r.id !== "gpui" && closest ? ` · closest: ${closest}` : ""}</span>}</td>
                <td>{n ? <a className="doc-link" href={r.repo + n.path}>{n.path}</a> : <span className="doc-none">–</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** The JSDoc as lede and body: a long first paragraph gives its opening sentences to the lede, the rest follows at body size. */
function splitLede(description: string[]): { lede: string; more: string[] } {
  const [first = "", ...rest] = description;
  if (first.length <= 260) return { lede: first, more: rest };
  const sentences = first.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) ?? [first];
  let lede = "";
  while (sentences.length && lede.length < 140) lede += sentences.shift();
  return { lede: lede.trim(), more: [sentences.join("").trim(), ...rest].filter(Boolean) };
}

/** A file path that may wrap after each slash. */
function Path({ path }: { path: string }) {
  return <>{path.split("/").map((part, i, all) => <Fragment key={i}>{part}{i < all.length - 1 && <>/<wbr /></>}</Fragment>)}</>;
}

export function ComponentPage({ doc, theme }: { doc: ComponentDoc; theme: Theme }) {
  const family = familyOf(doc);
  const { lede, more } = splitLede(doc.description);
  const natives = nativesOf(doc.name);
  const snippets = SNIPPETS[doc.name];
  const story = previewsStory(doc);
  const sizes = sizeOptions(doc);
  const [size, setSize] = useState(sizes.initial);
  const explicitSize = size !== sizes.initial ? size : undefined;

  const usage: CodeTab[] = useMemo(() => {
    if (snippets) return snippets.runtimes.map((r) => ({ tab: r.tab, file: r.file, language: r.language, code: r.code }));
    if (story) return [{ tab: "tsx", file: `${story.id}.tsx`, language: "tsx", code: story.code }];
    return [{ tab: "tsx", file: `${doc.name}Demo.tsx`, language: "tsx", code: `import { ${doc.name} } from "@horizonloop/ui";\n\n${previewJsx(doc, explicitSize)}\n` }];
  }, [doc, snippets, story, explicitSize]);

  const runtimes = ["React", natives.gpui && "GPUI", natives.compose && "Compose", natives.swiftui && "SwiftUI"].filter(Boolean).join(" · ");
  const mobile = natives.compose?.name ?? natives.swiftui?.name ?? snippets?.mobileClosest;
  const i = DOCS.indexOf(doc);
  const prev = DOCS[i - 1];
  const next = DOCS[i + 1];
  const at = (section: string) => href.component(doc.slug, section);
  const toc: TocItem[] = [
    { id: "preview", label: "Preview", href: at("preview") },
    { id: "usage", label: "Usage", href: at("usage") },
    ...(doc.stories.length ? [{ id: "examples", label: "Examples", href: at("examples") }] : []),
    { id: "props", label: "Props", href: at("props") },
    ...(doc.keyboard.length ? [{ id: "keyboard", label: "Keyboard", href: at("keyboard") }] : []),
    { id: "runtimes", label: "Runtimes", href: at("runtimes") },
  ];

  return (
    <>
      <main className="doc-main">
        <nav className="doc-crumb" aria-label="Breadcrumb">
          <a href={href.index()}>Components</a><Icons.ChevronRight aria-hidden="true" />
          <a href={href.index(family.slug)}>{family.group}</a><Icons.ChevronRight aria-hidden="true" />
          <span aria-current="page">{doc.name}</span>
        </nav>
        <h1 id="preview" className="doc-h1">{doc.name}</h1>
        <Prose text={lede} className="doc-lede" />
        {more.map((p, n) => <Prose key={n} text={p} className="doc-more" />)}
        <div className="doc-tags">
          {doc.radix.map((r) => <span key={r} className="doc-tag">Radix {r}</span>)}
          <span className="doc-tag">{runtimes}</span>
          {mobile && <span className="doc-tag">Mobile: {mobile}</span>}
          <span className="doc-tag mono">import {"{"} {doc.name} {"}"} from "@horizonloop/ui"</span>
        </div>

        <MainPreview doc={doc} theme={theme} sizes={sizes.values} size={size} explicitSize={explicitSize} onSize={setSize} />
        <CodeCard id="usage" tabs={usage} />

        {doc.stories.length > 0 && (
          <Section id="examples" title="Examples">
            <p className="doc-note">The stories from <code className="doc-ic">.design-sync/previews/{doc.name}.tsx</code>, live; each runs in its own frame.</p>
            {doc.stories.map((s) => (
              <article key={s.id} className="doc-example" aria-labelledby={`example-${s.id}`}>
                <h3 id={`example-${s.id}`} className="doc-h3">{s.title}</h3>
                <div className="doc-card doc-excard">
                  <StoryFrame doc={doc} story={s} theme={theme} />
                  <CodeCard tabs={[{ tab: "tsx", file: `${s.id}.tsx`, language: "tsx", code: s.code }]} className="doc-excode" />
                </div>
              </article>
            ))}
          </Section>
        )}

        <Section id="props" title="Props">
          <PropsTable props={doc.props} inherits={doc.inherits} />
        </Section>

        {doc.keyboard.length > 0 && (
          <Section id="keyboard" title="Keyboard">
            <KeyboardTable rows={doc.keyboard} />
          </Section>
        )}

        <Section id="runtimes" title="Runtimes">
          <RuntimesTable doc={doc} />
        </Section>

        <nav className="doc-pager" aria-label="Previous and next">
          {prev ? <a href={href.component(prev.slug)}><span>Previous</span><b>{prev.name}</b></a> : <span />}
          {next ? <a href={href.component(next.slug)}><span>Next</span><b>{next.name}</b></a> : <span />}
        </nav>
      </main>
      <Rail toc={toc}>
        {doc.related.length > 0 && (
          <RailGroup title="Related">
            {doc.related.map((r) => <a key={r} href={href.component(DOCS.find((d) => d.name === r)!.slug)}>{r}</a>)}
          </RailGroup>
        )}
        {/* The page as Markdown, for agents: the same content as a static file they can fetch (scripts/agent-docs.ts). */}
        <RailGroup title="For agents">
          <a className="mono doc-src" href={`../docs/components/${doc.slug}.md`}>{doc.slug}.md</a>
        </RailGroup>
        <RailGroup title="Source">
          <a className="mono doc-src" href={REPOS.react + doc.source}><Path path={doc.source.replace(/^src\/(components\/)?/, "")} /></a>
          {natives.gpui && <a className="mono doc-src" href={REPOS.gpui + natives.gpui.path}><Path path={natives.gpui.path.replace(/^crates\/[^/]+\/src\/(components\/)?/, "")} /></a>}
        </RailGroup>
      </Rail>
    </>
  );
}
