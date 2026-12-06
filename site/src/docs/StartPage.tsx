import type { ReactNode } from "react";
import { Badge, Button, Groove, HorizonProvider, Icons, Key, SegmentedControl, Switch, TextField, Timeline, Tray } from "@horizonloop/ui";
import type { Density, Theme } from "@horizonloop/ui";
import { COMPONENT_COUNT } from "../shared/catalog";
import { siteHref } from "../shared/Chrome";
import { BY_NAME, FAMILIES, START_SECTIONS } from "./data";
import { CodeCard, PropsTable, Section } from "./Parts";
import { GPUI_VERSION, NATIVE_INSTALL, NATIVE_VERSION } from "../shared/snippets";
import { Rail, RailGroup } from "./Rail";
import { href } from "./route";

/** A small gradient stage with its own provider, for the side-by-side demos. */
function Stage({ theme, density, label, children }: { theme: Theme; density?: Density; label: string; children: ReactNode }) {
  return (
    <figure className="doc-card doc-mini">
      <HorizonProvider theme={theme} density={density} className="doc-stage doc-ministage">
        <div className="doc-dots hz-grid-bg" aria-hidden="true" />
        <div className="doc-live">{children}</div>
      </HorizonProvider>
      <figcaption className="doc-bar"><span className="doc-file">{label}</span></figcaption>
    </figure>
  );
}

function Specimen() {
  return (
    <div className="doc-row">
      <Button variant="primary">Deploy</Button>
      <Button>Cancel</Button>
      <Switch defaultChecked>Auto-save</Switch>
      <Badge tone="success">passing</Badge>
    </div>
  );
}

function Keys() {
  return (
    <div className="doc-row">
      <Tray>
        <Key icon={<Icons.Play />} label="Run" />
        <Key icon={<Icons.Debug />} label="Debug" />
        <Groove />
        <Key icon={<Icons.Stop />} label="Stop" tone="danger" />
      </Tray>
      <TextField aria-label="Branch" defaultValue="feature/rate-table" style={{ width: 160 }} />
    </div>
  );
}

const DATA_TIMELINE = `<Timeline
  items={[
    { id: "build", title: "Build", status: "done" },
    { id: "deploy", title: "Deploy eu-west", status: "active" },
  ]}
/>`;

const MATERIALS: { name: string; component: string; text: string; specimen: ReactNode }[] = [
  {
    name: "Key", component: "key",
    text: "A keycap: a raised gradient face that sinks a pixel while pressed. In a toolbar keys are ghost keys, with no surface at rest; only a toggled-on key is raised, so a tray spends its depth once.",
    specimen: <div className="doc-row"><Key icon={<Icons.Play />} label="Run" look="raised" shape="square" /><Key icon={<Icons.StickyNote />} label="Note" defaultPressed live /></div>,
  },
  {
    name: "Tray", component: "tray",
    text: "The raised container for toolbars, action bars and palettes. It pads every side equally, and round keys sit in a pill tray, so the corners stay concentric.",
    specimen: <Tray radius="full"><Key shape="round" look="ghost" icon={<Icons.Pointer />} label="Select" /><Key shape="round" look="ghost" icon={<Icons.Type />} label="Text" defaultPressed /><Key shape="round" look="ghost" icon={<Icons.Image />} label="Image" /></Tray>,
  },
  {
    name: "Well", component: "segmented-control",
    text: "Sunken: text fields, the segmented track, switches and checkboxes sit in wells. Text fields add a focus lift; a choice slides a raised keycap thumb across its well.",
    specimen: <SegmentedControl />,
  },
  {
    name: "Groove", component: "groove",
    text: "The one separator line: a 1px groove between key groups inside a tray, vertical or horizontal.",
    specimen: <Tray radius="full"><Key shape="round" look="ghost" icon={<Icons.ZoomOut />} label="Zoom out" /><Groove /><Key shape="round" look="ghost" icon={<Icons.Scan />} label="Fit" /><Groove /><Key shape="round" look="ghost" icon={<Icons.ZoomIn />} label="Zoom in" /></Tray>,
  },
];

/** Getting started: install, the provider, theming and density, the demo rule and the four materials. */
export function StartPage({ theme }: { theme: Theme }) {
  const provider = BY_NAME.get("HorizonProvider")!;
  return (
    <>
      <main className="doc-main">
        <nav className="doc-crumb" aria-label="Breadcrumb"><span aria-current="page">Getting started</span></nav>
        <h1 id="introduction" className="doc-h1">Getting started</h1>
        <p className="doc-lede">
          HorizonUI is an agentic-first tactile design system for AI agents, IDEs and dense tools: agents build with it and answer in it. On the web it is React 19, built on Tailwind 4 and Radix.
          It ships a light and a dark theme, two densities, and everything an IDE-style app needs: window chrome, dock panels, a code
          editor surface, data grids, settings screens and a full set of components for AI agents.
        </p>
        <p className="doc-more">
          {COMPONENT_COUNT} components in {FAMILIES.length} families. Each has a page with a live preview, its examples and code, its props
          and where it exists in GPUI, Compose and SwiftUI. Press ⌘K to jump to one, or open the{" "}
          <a className="doc-link" href={siteHref("docs", "kitchensink")}>kitchen sink</a> to see them all at once.
        </p>
        <div className="doc-grid">
          {FAMILIES.map((f) => (
            <a key={f.slug} className="doc-tile" href={href.index(f.slug)}>
              <b>{f.group} <span className="doc-count">{f.docs.length}</span></b>
              <p>{f.blurb}</p>
            </a>
          ))}
        </div>

        <Section id="installation" title="Installation">
          <p className="doc-p">HorizonUI is published on npm as <code className="doc-ic">@horizonloop/ui</code>. React and React DOM 19 are peer dependencies; <code className="doc-ic">radix-ui</code>, <code className="doc-ic">lucide-react</code>, <code className="doc-ic">clsx</code> and <code className="doc-ic">tailwind-merge</code> install with it.</p>
          <CodeCard tabs={[{ tab: "sh", file: "Terminal", language: "bash", code: "npm install @horizonloop/ui" }]} />
          <p className="doc-p">Import the stylesheet once, and the components from the package:</p>
          <CodeCard tabs={[{ tab: "tsx", file: "main.tsx", language: "tsx", code: `import "@horizonloop/ui/styles.css";\nimport { HorizonProvider, Button } from "@horizonloop/ui";` }]} />
          <p className="doc-p">The stylesheet is a compiled Tailwind 4 build. Its preflight reset applies inside <code className="doc-ic">HorizonProvider</code> only, so the rest of the page keeps its own base styles. It merges with a host Tailwind 4 setup: the layer order is the same and every HorizonUI token is prefixed (<code className="doc-ic">--color-hz-*</code>, <code className="doc-ic">--radius-hz-*</code>). In the Next.js App Router, server layouts and pages import the components directly: the package marks them <code className="doc-ic">"use client"</code>.</p>
          <p className="doc-p">The native libraries, v{NATIVE_VERSION}, come from <a className="doc-link" href={siteHref("docs", "mobile")}>horizon-native</a>: Jetpack Compose for Android and Compose Desktop (macOS, Windows, Linux) on Maven Central, and SwiftUI for iOS and macOS as a Swift package. The Rust port on GPUI, v{GPUI_VERSION}, comes from <a className="doc-link" href="https://github.com/horizon-loop/horizon-gpui">horizon-gpui</a> by git tag (macOS).</p>
          <CodeCard tabs={[
            { tab: "kts", file: "build.gradle.kts", language: "kotlin", code: NATIVE_INSTALL.kotlin },
            { tab: "swift", file: "Package.swift", language: "kotlin", code: NATIVE_INSTALL.swift },
            { tab: "toml", file: "Cargo.toml", language: "plain", code: NATIVE_INSTALL.cargo },
          ]} />
        </Section>

        <Section id="provider" title="Provider">
          <p className="doc-p">Every component needs a <a className="doc-link" href={href.component(provider.slug)}>HorizonProvider</a> above it. It sets the theme tokens, the density and the reduced-motion switch for everything inside. Menus, popovers, dialogs and toasts portal out of the tree and re-apply the nearest provider's theme, so a dark screen gets dark overlays.</p>
          <CodeCard tabs={[{ tab: "tsx", file: "App.tsx", language: "tsx", code: `<HorizonProvider theme="dark" density="compact">\n  <App />\n</HorizonProvider>` }]} />
          <PropsTable props={provider.props} inherits={provider.inherits} />
        </Section>

        <Section id="theming" title="Theming">
          <p className="doc-p"><code className="doc-ic">theme</code> is <code className="doc-ic">"light"</code> or <code className="doc-ic">"dark"</code>, and a nested provider re-themes one subtree. Tokens are Tailwind utilities with the <code className="doc-ic">hz</code> prefix (<code className="doc-ic">bg-hz-surface</code>, <code className="doc-ic">text-hz-fg-muted</code>, <code className="doc-ic">rounded-hz-card</code>, <code className="doc-ic">shadow-hz-2</code>): use them in your own markup and it follows the theme. Paint the page with <code className="doc-ic">bg-hz-canvas</code>, panels with <code className="doc-ic">bg-hz-panel</code>, cards with <code className="doc-ic">bg-hz-surface</code>.</p>
          <div className="doc-pair">
            <Stage theme="light" label={'theme="light"'}><Specimen /></Stage>
            <Stage theme="dark" label={'theme="dark"'}><Specimen /></Stage>
          </div>
          <p className="doc-p">The violet-to-amber AI gradient marks AI at work: live activity (a streaming caret, a running agent) and actions that come from or invoke the AI. Data visualisation, settings and decoration never use it.</p>
        </Section>

        <Section id="density" title="Density">
          <p className="doc-p"><code className="doc-ic">density</code> is <code className="doc-ic">"comfortable"</code> (the default) or <code className="doc-ic">"compact"</code>. It changes control, key and row heights, so a dense tool fits more rows on screen.</p>
          <div className="doc-pair">
            <Stage theme={theme} density="comfortable" label={'density="comfortable"'}><Keys /></Stage>
            <Stage theme={theme} density="compact" label={'density="compact"'}><Keys /></Stage>
          </div>
        </Section>

        <Section id="demo-rule" title="The demo rule">
          <p className="doc-p">A component rendered with no props shows realistic demo content, so <code className="doc-ic">{"<DataGrid />"}</code> is a full table. Passing any data or content prop, even <code className="doc-ic">cost={"{undefined}"}</code>, turns the demo off: the component renders only what you pass, and unset parts come out empty or neutral, never mixed with invented data. Inert props (<code className="doc-ic">className</code>, <code className="doc-ic">ref</code>, <code className="doc-ic">aria-*</code>, handlers) and presentation props (<code className="doc-ic">size</code>, <code className="doc-ic">variant</code>, <code className="doc-ic">tone</code>, <code className="doc-ic">open</code>, <code className="doc-ic">state</code>) keep it. Once you pass data, pass all of it.</p>
          <div className="doc-pair">
            <Stage theme={theme} label="<Timeline /> · the demo"><Timeline /></Stage>
            <Stage theme={theme} label="<Timeline items={…} /> · your data"><Timeline items={[{ id: "build", title: "Build", status: "done" }, { id: "deploy", title: "Deploy eu-west", status: "active" }]} /></Stage>
          </div>
          <CodeCard tabs={[{ tab: "tsx", file: "Pipeline.tsx", language: "tsx", code: DATA_TIMELINE }]} />
        </Section>

        <Section id="materials" title="Soft depth 1.1: four materials">
          <p className="doc-p">Every surface is one of four materials. Depth is spent once per group: one raised tray, one raised key in it.</p>
          <div className="doc-materials">
            {MATERIALS.map((m) => (
              <figure key={m.name} className="doc-card doc-material">
                <HorizonProvider theme={theme} className="doc-stage doc-ministage">
                  <div className="doc-dots hz-grid-bg" aria-hidden="true" />
                  <div className="doc-live">{m.specimen}</div>
                </HorizonProvider>
                <figcaption>
                  <b><a className="doc-link" href={href.component(m.component)}>{m.name}</a></b>
                  <p>{m.text}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </Section>
      </main>
      <Rail toc={START_SECTIONS.map((s) => ({ id: s.id, label: s.label, href: href.start(s.id) }))}>
        <RailGroup title="Also">
          <a href={href.index()}>All components</a>
          <a href={siteHref("docs", "kitchensink")}>Kitchen sink</a>
          <a href="../llms.txt">llms.txt</a>
        </RailGroup>
      </Rail>
    </>
  );
}
