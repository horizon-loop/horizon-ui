import type { CSSProperties, ReactNode } from "react";
import { Badge, Card, Icons, Sparkline, StatusDot } from "@horizonloop/ui";
import type { Tone } from "@horizonloop/ui";
import "./titan.css";
import { CCDS, GPU_LIMIT, MEM_CELLS, MEM_CRASH, MEM_FIRMWARE, VRAM_CELLS, VRAM_RESERVED, useTitan } from "./sim";

/* titan's three big panels (a GPU, the CPU threads, the memory map), rebuilt from its overview on HorizonUI: Card,
 * Badge, StatusDot and Sparkline, plus titan's own Dial, CoreGrid and MemoryMap, styled with HorizonUI tokens.
 * They run on a simulated machine (./sim) that steps every second. */

const ARC = 2 * Math.PI * 47.5 * 0.75; // a 270° dial

function Dial({ value, max, unit, label, detail, tone, trend }: {
  value: number; max: number; unit: string; label: string; detail: string; tone: Tone; trend: number[];
}) {
  const c = `var(--color-hz-${tone})`;
  return (
    <div className="dial" style={{ "--dial-c": c } as CSSProperties}>
      <div className="dial-face">
        <svg viewBox="0 0 104 104" aria-hidden="true">
          <circle className="dial-track" cx="52" cy="52" r="47.5" strokeWidth="9" strokeDasharray={`${ARC} 999`} transform="rotate(135 52 52)" />
          <circle className="dial-arc" cx="52" cy="52" r="47.5" strokeWidth="9" strokeDasharray={`${(ARC * Math.min(value, max)) / max} 999`} transform="rotate(135 52 52)" />
        </svg>
        <div className="dial-readout" role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max}>
          <span className="dial-value">{Math.round(value)}</span><span className="dial-unit">{unit}</span>
        </div>
      </div>
      <span className="dial-label hz-caps">{label}</span>
      <span className="dial-detail">{detail}</span>
      <Sparkline className="dial-trend" data={trend} width="100%" height={30} tone={tone} animate={false} aria-hidden />
    </div>
  );
}

type Cell = { key: string; label: string; cells: number; look?: "free" | "reserved"; color?: string; value: string };

function MemoryMap({ title, capacity, used, unit, cols, cellNote, cells, note }: {
  title: string; capacity: number; used: number; unit: string; cols: number; cellNote: string; cells: Cell[]; note?: ReactNode;
}) {
  return (
    <div className="mm">
      <div className="mm-head"><span className="mm-label hz-caps"><Icons.Grid />{title}</span><span className="mm-total">{capacity.toFixed(1)} GB</span></div>
      <div className="mm-figure"><span className="mm-value">{used.toFixed(1)}</span><span className="mm-unit">{unit}</span><span className="mm-pct">{Math.round((used / capacity) * 100)}%</span></div>
      <div className="mm-grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} aria-hidden="true">
        {cells.flatMap((c) => Array.from({ length: c.cells }, (_, i) => (
          <span key={`${c.key}${i}`} className="mm-cell" data-look={c.look} style={c.color ? ({ "--mm-c": c.color } as CSSProperties) : undefined} />
        )))}
      </div>
      <ul className="mm-legend">
        {cells.map((c) => (
          <li key={c.key} className="mm-key">
            <span className="mm-cell mm-swatch" data-look={c.look} style={c.color ? ({ "--mm-c": c.color } as CSSProperties) : undefined} />
            <span className="mm-key-label">{c.label}</span><span className="mm-key-value">{c.value}</span>
          </li>
        ))}
      </ul>
      <div className="mm-note"><span>{cellNote}</span>{note}</div>
    </div>
  );
}

const gb = (n: number) => `${n.toFixed(n < 1 ? 2 : 1)} GB`;

export function TitanGpu() {
  const { gpu: g } = useTitan();
  const free = VRAM_CELLS - g.vllmCells - g.otherCells - VRAM_RESERVED;
  const hot = g.temp >= 80;
  return (
    <Card title={null} description={null} padding="lg" className="titan-card">
      <div className="titan-card-head">
        <div><div className="titan-card-title">GPU 0 · RTX 3090</div><div className="titan-card-sub">top slot · 44:00.0</div></div>
        <span className="titan-actions"><StatusDot status="running" label="Busy" /><Badge tone="accent" variant="soft" size="sm">P2</Badge></span>
      </div>
      <div className="gpu-dials">
        <Dial value={g.util} max={100} unit="%" label="Load" detail={`SM ${g.sm} / 2100 MHz`} tone="accent" trend={g.hist.util} />
        <Dial value={g.power} max={GPU_LIMIT} unit="W" label="Power" detail={`limit ${GPU_LIMIT} W`} tone="warning" trend={g.hist.power} />
        <Dial value={g.temp} max={100} unit="°C" label="Core temp" detail={`fan ${g.fan}%`} tone={hot ? "danger" : "success"} trend={g.hist.temp} />
      </div>
      <div className="titan-rule" />
      <MemoryMap title="VRAM" capacity={24} used={(g.vllmCells + g.otherCells) * 0.25} unit="GB in use" cols={24} cellNote="1 cell = 256 MB"
        cells={[
          { key: "vllm", label: "VLLM::Worker_TP0", cells: g.vllmCells, color: "var(--color-hz-cat-1)", value: gb(g.vllmCells * 0.25) },
          { key: "other", label: "Other", cells: g.otherCells, color: "var(--color-hz-cat-2)", value: gb(g.otherCells * 0.25 - 0.08) },
          { key: "free", label: "Free", cells: free, look: "free", value: gb(free * 0.25) },
          { key: "res", label: "Driver reserve", cells: VRAM_RESERVED, look: "reserved", value: "0.39 GB" },
        ]} />
    </Card>
  );
}

export function TitanCpu() {
  const { cpu: c } = useTitan();
  const avg = c.threads.reduce((a, b) => a + b, 0) / c.threads.length;
  return (
    <Card title={null} description={null} padding="lg" className="titan-card">
      <div className="host-cpu">
        <div className="host-cpu-head">
          <div className="host-figure"><span className="host-figure-label hz-caps"><Icons.Cpu />CPU</span>
            <span className="host-figure-value">{Math.round(avg)}<small>%</small></span></div>
          <dl className="host-facts">
            <div><dt className="hz-caps">Load</dt><dd>{c.load.map((l) => l.toFixed(2)).join(" · ")}</dd></div>
            <div><dt className="hz-caps">Clock</dt><dd>{c.clock.toFixed(2)} GHz</dd></div>
            <div><dt className="hz-caps">Tctl</dt><dd>{c.tctl.toFixed(1)} °C</dd></div>
          </dl>
        </div>
        <div className="cg">
          {CCDS.map((cores, ccd) => {
            const ids = cores.flat();
            const pct = Math.round(ids.reduce((a, i) => a + c.threads[i], 0) / ids.length);
            return (
              <section key={ccd} className="cg-ccd" aria-label={`CCD ${ccd}`}>
                <header className="cg-head"><span className="hz-caps">CCD {ccd}</span><span className="cg-head-meta">{pct}% · {c.ccdTemp[ccd]} °C</span></header>
                <div className="cg-cores">
                  {cores.map((pair, core) => (
                    <div key={core} className="cg-core">
                      {pair.map((t) => (
                        <div key={t} className="cg-thread">
                          <span className="cg-bar" role="meter" aria-label={`CPU ${t}`} aria-valuenow={Math.round(c.threads[t])} aria-valuemin={0} aria-valuemax={100}>
                            <i data-level={c.threads[t] >= 90 ? "hot" : c.threads[t] >= 70 ? "warm" : "ok"} style={{ height: `${c.threads[t]}%` }} />
                          </span>
                          <span className="cg-id">{t}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
        <div className="host-trend">
          <Sparkline data={c.hist} width="100%" height={44} tone="info" animate={false} aria-hidden />
          <span className="host-trend-label">all threads · last minute</span>
        </div>
      </div>
    </Card>
  );
}

export function TitanMemory() {
  const { mem: m } = useTitan();
  const apps = Math.round(m.apps), shared = Math.round(m.shared), cache = Math.round(m.cache);
  const free = MEM_CELLS - apps - shared - cache - MEM_CRASH - MEM_FIRMWARE;
  return (
    <Card title={null} description={null} padding="lg" className="titan-card">
      <MemoryMap title="Memory" capacity={128} used={m.apps + m.shared} unit="GB in use" cols={16} cellNote="1 cell = 1 GB"
        note={<span>Linux sees 121.4 GB; firmware and the crash kernel hold the rest</span>}
        cells={[
          { key: "apps", label: "Apps", cells: apps, color: "var(--color-hz-cat-1)", value: gb(m.apps) },
          { key: "shared", label: "Shared", cells: shared, color: "var(--color-hz-cat-2)", value: gb(m.shared) },
          { key: "cache", label: "Cache", cells: cache, color: "var(--color-hz-cat-7)", value: gb(m.cache) },
          { key: "crash", label: "Crash kernel", cells: MEM_CRASH, color: "var(--color-hz-cat-8)", value: "4.25 GB" },
          { key: "free", label: "Free", cells: free, look: "free", value: gb(free) },
          { key: "fw", label: "Firmware", cells: MEM_FIRMWARE, look: "reserved", value: "2.32 GB" },
        ]} />
    </Card>
  );
}
