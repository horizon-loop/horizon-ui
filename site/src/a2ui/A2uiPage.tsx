import { Fragment, useState } from "react";
import { IconButton, Icons, SYNTAX_CLASS, SegmentedControl, highlight, toast } from "@horizonloop/ui";
import type { Language } from "@horizonloop/ui";
// @horizonloop/a2ui from this checkout's source, as the playground and the tests use it.
import { FAMILIES, catalogDocument } from "../../../packages/a2ui/src/index";
import { SiteChrome, siteHref } from "../shared/Chrome";
import { AGENT_LINKS, CATALOG_URL, PROTOCOL, RENDERERS } from "./guides";
import type { RendererGuide } from "./guides";
import { Playground } from "./Playground";

const COMPONENTS = FAMILIES.reduce((n, f) => n + f.components.length, 0);

function copyText(text: string) {
  navigator.clipboard?.writeText(text).then(
    () => toast.success("Copied to the clipboard", { description: text, duration: 2500 }),
    () => {},
  );
}

function Code({ code, language, label }: { code: string; language: Language; label: string }) {
  return (
    <pre aria-label={label}>
      {highlight(code, language).map((line, i) => (
        <Fragment key={i}>
          {i > 0 && "\n"}
          {line.tokens.map((t, j) => <span key={j} className={SYNTAX_CLASS[t.kind ?? "plain"]}>{t.text}</span>)}
        </Fragment>
      ))}
    </pre>
  );
}

function Hero() {
  return (
    <header className="a2-hero wrap">
      <p className="eyebrow">Generative UI · A2UI 1.0</p>
      <h1 className="display h1">Agents answer <span className="dim">in HorizonUI.</span></h1>
      <p className="lede">
        HorizonUI is an A2UI catalog. An agent sends a surface as a flat list of HorizonUI components and a data model; your app
        draws it with HorizonUI on the web, in SwiftUI, in Compose and on GPUI, light or dark, and sends the user&apos;s actions back.
      </p>
      <div className="a2-catalog">
        <span className="a2-catalog-tag">Catalog</span>
        <a className="mono" href={siteHref("a2ui", "catalog")}>{CATALOG_URL}</a>
        <IconButton variant="ghost" size="sm" label="Copy the catalog URL" icon={<Icons.Copy />} onClick={() => copyText(CATALOG_URL)} />
      </div>
      <div className="ctas">
        <a className="pill bg-hz-ink-fill text-hz-on-ink shadow-hz-fill hz-focus-ring" href="#playground">Try the playground<Icons.ArrowRight aria-hidden="true" /></a>
        <a className="pill pill-key hz-key hz-focus-ring" href="#renderers">Install a renderer</a>
      </div>
    </header>
  );
}

function Supported() {
  return (
    <section className="sect wrap" id="supported">
      <div className="head2">
        <div><p className="eyebrow">What&apos;s supported</p><h2 className="display h2">{COMPONENTS} components, <span className="dim">one catalog.</span></h2></div>
        <p className="sub">The A2UI basic components, drawn by HorizonUI and extended with its props, and the HorizonUI components an agent needs for approvals, runs, forms, data and diffs.</p>
      </div>
      <div className="catalog">
        {FAMILIES.map((f) => (
          <div key={f.family} className="cat">
            <span className="top"><b>{f.family}</b><span className="mono">{f.components.length}</span></span>
            <ul className="a2-chips" aria-label={`${f.family} components`}>
              {f.components.map((c) => <li key={c} title={catalogDocument.components[c]?.description}>{c}</li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="a2-protocol">
        {PROTOCOL.map((p) => (
          <div key={p.title} className="a2-fact"><b>{p.title}</b><p>{p.body}</p></div>
        ))}
      </div>
    </section>
  );
}

function Renderers() {
  const [id, setId] = useState<RendererGuide["id"]>("web");
  const guide = RENDERERS.find((r) => r.id === id) ?? RENDERERS[0];
  return (
    <section className="sect wrap a2-renderers" id="renderers">
      <div>
        <p className="eyebrow">Renderers</p>
        <h2 className="display h2">One surface, <span className="dim">four platforms.</span></h2>
        <p className="sub">Each renderer is the platform&apos;s official A2UI renderer with HorizonUI drawing the components, so data binding, functions, checks and actions behave the same everywhere. The same fixtures check all four.</p>
      </div>
      <div className="codecard">
        <div className="codehead hz-hairline-b">
          <SegmentedControl aria-label="Platform" value={id} onValueChange={(v) => setId(v as RendererGuide["id"])}
            options={RENDERERS.map((r) => ({ value: r.id, label: r.label }))} />
          <span className="mono">{guide.stack}</span>
        </div>
        <div className="a2-steps">
          {[guide.install, guide.use].map((step, i) => (
            <div key={`${guide.id}-${i}`} className="a2-step">
              <span className="a2-file">{String(i + 1).padStart(2, "0")} · {step.file}</span>
              <div className="guide-code hz-well">
                <Code code={step.code} language={step.language} label={`${guide.label}: ${step.file}`} />
                <IconButton variant="ghost" size="sm" label={`Copy ${step.file}`} icon={<Icons.Copy />} onClick={() => copyText(step.code)} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function AgentSide() {
  return (
    <section className="sect wrap" id="agents">
      <div className="head2">
        <div><p className="eyebrow">Agent side</p><h2 className="display h2">Give the agent <span className="dim">the catalog.</span></h2></div>
        <p className="sub">Load the catalog in your agent with the A2UI agent SDK, or hand it to a coding agent. llms.txt points agents at it too.</p>
      </div>
      <div className="catalog">
        {AGENT_LINKS.map((l) => (
          <a key={l.title} className="cat" href={l.href}>
            <span className="top"><b>{l.title}</b><Icons.ArrowUpRight aria-hidden="true" className="a2-out" /></span>
            <p>{l.body}</p>
          </a>
        ))}
      </div>
    </section>
  );
}

export function A2uiPage() {
  return (
    <SiteChrome page="a2ui">
      {(theme) => (
        <main className="a2-page">
          <Hero />
          <section className="sect wrap" id="playground">
            <div className="head2">
              <div><p className="eyebrow">Playground</p><h2 className="display h2">Paste messages, <span className="dim">see the surface.</span></h2></div>
              <p className="sub">A2UI 1.0 messages, drawn live by @horizonloop/a2ui. Start from a fixture, edit it, and watch the actions the surface sends.</p>
            </div>
            <Playground siteTheme={theme} />
          </section>
          <Supported />
          <Renderers />
          <AgentSide />
        </main>
      )}
    </SiteChrome>
  );
}
