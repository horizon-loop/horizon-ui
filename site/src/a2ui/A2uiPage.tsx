import { Fragment, useState } from "react";
import { IconButton, Icons, SYNTAX_CLASS, SegmentedControl, highlight, toast } from "@horizonloop/ui";
import type { Language, Theme } from "@horizonloop/ui";
// @horizonloop/a2ui from this checkout's source, as the playground and the tests use it.
import { FAMILIES, catalogDocument } from "../../../packages/a2ui/src/index";
import { Atmosphere } from "../shared/Atmosphere";
import { COMPONENT_COUNT } from "../shared/catalog";
import { SiteChrome, siteHref } from "../shared/Chrome";
import { AGENT_LINKS, CATALOG_URL, PROTOCOL, RENDERERS } from "./guides";
import { GuideHead, usePlatformGuide } from "../shared/PlatformGuide";
import { Playground } from "./Playground";
import type { PlaygroundLoad } from "./Playground";
import { Samples } from "./Samples";
import { AgentWindow, HeroStage } from "./live/LiveAgent";
import type { WindowAgent } from "./live/LiveAgent";
import { formatMessages, surfaceMessages } from "./live/hooks";
import type { Scenario } from "./live/scenario";
import { KINDS, SCENARIOS } from "./live/scenarios";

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

function Hero({ theme }: { theme: Theme }) {
  return (
    <header className="a2l-hero">
      <div className="wrap a2l-herohead">
        <p className="eyebrow">Generative UI · A2UI 1.0</p>
        <h1 className="display h1">Agents reply <span className="dim">in HorizonUI.</span></h1>
        <p className="lede">
          HorizonUI is agentic-first, and an A2UI catalog. An agent sends a surface as a flat list of HorizonUI components and a data model; your app
          draws it with HorizonUI on the web, in Compose, in SwiftUI, on GPUI and on zgx, light or dark, and sends the user&apos;s actions back.
        </p>
        <div className="a2-catalog">
          <span className="a2-catalog-tag">Catalog</span>
          <a className="mono" href={siteHref("a2ui", "catalog")}>{CATALOG_URL}</a>
          <IconButton variant="ghost" size="sm" label="Copy the catalog URL" icon={<Icons.Copy />} onClick={() => copyText(CATALOG_URL)} />
        </div>
        <div className="ctas">
          <a className="pill bg-hz-ink-fill text-hz-on-ink shadow-hz-fill hz-focus-ring" href="#samples">Browse the samples<Icons.ArrowRight aria-hidden="true" /></a>
          <a className="pill pill-key hz-key hz-focus-ring" href="#playground">Open the playground</a>
          <a className="pill pill-key hz-key hz-focus-ring" href={siteHref("a2ui", "agentSide")}>Agent Integrations</a>
        </div>
      </div>
      <div className="wrap"><HeroStage scenarios={SCENARIOS} theme={theme} /></div>
    </header>
  );
}

/** Out of phase: each window starts on its own scenario, a little later than the last, at its own pace. */
const WINDOWS: WindowAgent[] = [
  { name: "Vega", model: "vega-fast", delay: 0, timing: { typeMs: 22, thinkMs: 800, streamMs: 260 } },
  { name: "Orion", model: "orion-deep", delay: 2400, timing: { thinkMs: 1800, streamMs: 420, liveTicks: 9 } },
  { name: "Lyra", model: "lyra-mini", delay: 1100, timing: { typeMs: 34, streamMs: 300 } },
  { name: "Atlas", model: "atlas-balanced", delay: 3500, timing: { streamMs: 360, liveTicks: 6 } },
].map((w, i, all) => ({ ...w, startAt: 1 + Math.round(((i + 1) * SCENARIOS.length) / (all.length + 1)) }));

function AgentsAtWork({ theme }: { theme: Theme }) {
  return (
    <section className="sect wrap" id="agents-at-work">
      <div className="head2">
        <div><p className="eyebrow">Agents at work</p><h2 className="display h2">Four agents, <span className="dim">four surfaces.</span></h2></div>
        <p className="sub">Scripted agents answering different prompts at once, each over its own A2UI stream. They pause while off screen.</p>
      </div>
      <div className="a2l-wins">
        {WINDOWS.map((w) => <AgentWindow key={w.name} agent={w} scenarios={SCENARIOS} theme={theme} />)}
      </div>
    </section>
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
        {/* The grid's last cell: the rest of the library, and a way to ask for the next catalog component. */}
        <div className="cat cat-more">
          <span className="top"><b>More on the way</b><Icons.Plus aria-hidden="true" /></span>
          <p>HorizonUI has {COMPONENT_COUNT} components; {COMPONENTS} are in the catalog so far. Need one your agent can&apos;t send yet? Ask for it.</p>
          <span className="cat-more-actions">
            <a className="pill pill-key hz-key hz-focus-ring" href={`${siteHref("a2ui", "github")}/issues/new?title=${encodeURIComponent("A2UI catalog: add ")}`}>Request a component<Icons.ArrowUpRight aria-hidden="true" /></a>
            <a className="more" href={siteHref("a2ui", "components")}>Browse all {COMPONENT_COUNT}<Icons.ArrowRight aria-hidden="true" /></a>
          </span>
        </div>
      </div>
      <div className="a2-protocol">
        {PROTOCOL.map((p) => (
          <div key={p.title} className="a2-fact"><b>{p.title}</b><p>{p.body}</p></div>
        ))}
      </div>
    </section>
  );
}

/** The renderers under the home page's install tabs (Web, Mobile, Desktop) and its framework switch. */
function Renderers() {
  const state = usePlatformGuide(RENDERERS);
  const guide = state.variant;
  return (
    <section className="sect wrap a2-renderers" id="renderers">
      <div>
        <p className="eyebrow">Renderers</p>
        <h2 className="display h2">One surface, <span className="dim">every platform.</span></h2>
        <p className="sub">Five renderers draw the catalog with each platform&apos;s HorizonUI: React, Compose, SwiftUI, GPUI and zgx. Data binding, functions, checks and actions behave the same everywhere, and the same fixtures check all five.</p>
      </div>
      <div className="codecard">
        <GuideHead tabs={RENDERERS} state={state} label="Platform" pick />
        <div className="a2-steps">
          {[guide.install, guide.use].map((step, i) => (
            <div key={`${state.tab.id}-${guide.id}-${i}`} className="a2-step">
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
      <div className="catalog catalog-4">
        {AGENT_LINKS.map((l) => (
          <a key={l.title} className="cat" href={l.href}>
            <span className="top"><b>{l.title}</b><Icons.ArrowRight aria-hidden="true" className="a2-out" /></span>
            <p>{l.body}</p>
          </a>
        ))}
      </div>
    </section>
  );
}

export function A2uiPage() {
  const [load, setLoad] = useState<PlaygroundLoad>();
  const open = (s: Scenario) => {
    setLoad((last) => ({ serial: (last?.serial ?? 0) + 1, label: s.title, text: formatMessages(surfaceMessages(s)) }));
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => document.getElementById("playground")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" }));
  };
  return (
    <SiteChrome page="a2ui">
      {(theme) => (
        <main className="a2-page">
          <Atmosphere theme={theme} horizon=".planet" />
          <Hero theme={theme} />
          <AgentsAtWork theme={theme} />
          <section className="sect wrap" id="samples">
            <div className="head2">
              <div><p className="eyebrow">Samples</p><h2 className="display h2">{SCENARIOS.length} answers, <span className="dim">drawn from messages.</span></h2></div>
              <p className="sub">Every scenario the agents play, rendered from its messages with strict validation. Open one in the playground to edit it.</p>
            </div>
            <Samples scenarios={SCENARIOS} kinds={KINDS} theme={theme} onOpen={open} />
          </section>
          <section className="sect wrap" id="playground">
            <div className="head2">
              <div><p className="eyebrow">Playground</p><h2 className="display h2">Paste messages, <span className="dim">see the surface.</span></h2></div>
              <p className="sub">A2UI 1.0 messages, drawn live by @horizonloop/a2ui. Start from a fixture or a sample, edit it, and watch the actions the surface sends.</p>
            </div>
            <Playground siteTheme={theme} load={load} />
          </section>
          <Supported />
          <Renderers />
          <AgentSide />
        </main>
      )}
    </SiteChrome>
  );
}
