import { Icons } from "@horizonloop/ui";
import { siteHref } from "../shared/Chrome";
import results from "../../../scripts/agent-bench/results/bridge.json";
import { HBars, Legend } from "./charts";
import type { BarRow } from "./charts";
import { AGENT_ARMS, UISDK_VENDOR, type AgentRow } from "./data";

const OURS = "var(--color-hz-cat-1)";
const THEIRS = "var(--color-hz-cat-4)";

const rows = results.medians as AgentRow[];

/** One metric per arm, our run beside UI SDK's own figures for the same arm. */
function bars(metric: keyof Pick<AgentRow, "calls" | "tokens" | "seconds" | "cost">, fmt: (v: number) => string): BarRow[] {
  return rows.map((r) => {
    const vendor = UISDK_VENDOR.find((v) => v.arm === r.arm);
    const ours = { segs: [{ value: r[metric], color: OURS, title: `${AGENT_ARMS[r.arm]}, HorizonLoop-run: ${fmt(r[metric])}` }], text: fmt(r[metric]) };
    const theirs = vendor && { segs: [{ value: vendor[metric], color: THEIRS, title: `${AGENT_ARMS[r.arm]}, vendor-run: ${fmt(vendor[metric])}` }], text: fmt(vendor[metric]) };
    return { key: r.arm, label: AGENT_ARMS[r.arm], sub: `${r.correct} correct`, bars: theirs ? [ours, theirs] : [ours] };
  });
}

const LEGEND = <Legend items={[{ label: "HorizonLoop-run, medians of 3", color: OURS }, { label: "UI SDK's vendor-run figures", color: THEIRS }]} />;
const top = (metric: "calls" | "tokens" | "seconds" | "cost") => Math.max(...rows.map((r) => r[metric]), ...UISDK_VENDOR.map((v) => v[metric]));

/** /bench/: an agent doing one task on a page, with browser tools or with the page's own tools (@horizonloop/ui/agent). */
export function AgentBench() {
  const browser = rows.find((r) => r.arm === "horizonui-browser");
  const bridge = rows.find((r) => r.arm === "horizonui-agent");
  return (
    <section id="agents" className="wrap sect">
      <p className="eyebrow">Agents using a page</p>
      <h2 className="display bn-h2">One task, browser tools or the bridge</h2>
      <p className="bn-intro">
        UI SDK's project-settings task (rename, set visibility, make an admin, remove a member and confirm, two switches in a
        section, save) on a HorizonUI screen, done by Sonnet through Claude Code
        {browser && bridge ? `: ${browser.calls} tool calls with browser tools, ${bridge.calls} with the page's own tools from @horizonloop/ui/agent` : ""}.
        UI SDK's own screen with its own bridge ran on the same machine and day. Their published figures are shown beside ours, labelled as theirs.
      </p>
      <div className="bn-grid">
        {([
          ["Tool calls", "calls", (v: number) => String(Math.round(v))],
          ["Tokens", "tokens", (v: number) => `${(v / 1000).toFixed(1)}k`],
          ["Time", "seconds", (v: number) => `${Math.round(v)} s`],
          ["Cost", "cost", (v: number) => `$${v.toFixed(3)}`],
        ] as const).map(([title, metric, fmt]) => (
          <article key={metric} className="bn-card">
            <h3>{title}</h3>
            <p className="bn-cap">Median of three runs per arm. Fewer is better.</p>
            <HBars label={`${title} per arm`} max={top(metric)} labelW={220} rows={bars(metric, fmt)} />
            {LEGEND}
          </article>
        ))}
      </div>
      <div className="bn-downloads">
        <a className="pill bn-dl" href="https://github.com/horizon-loop/horizon-ui/tree/main/scripts/agent-bench"><Icons.ExternalLink />Harness, results and every tool call</a>
        <a className="pill bn-dl" href={siteHref("bench", "docs", "#/agent-bridge")}><Icons.ArrowUpRight />The agent bridge</a>
      </div>
      <p className="bn-meta mono">{results.date} · {results.model} · {results.runs} runs per arm · HorizonLoop-run · UI SDK figures vendor-run, 24 Nov 2026</p>
    </section>
  );
}
