import { useEffect, useState } from "react";

/* A believable titan, simulated: two RTX 3090s serving a model and a 16-core Ryzen host, stepped every second by
 * bounded random walks. Numbers drift, never jump, so the gauges and bars move like a busy machine does. */

const HISTORY = 60; // a minute of one-second samples
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const walk = (v: number, step: number, lo: number, hi: number, pull?: number) =>
  clamp(v + (Math.random() - 0.5) * 2 * step + (pull === undefined ? 0 : (pull - v) * 0.08), lo, hi);
const push = (a: number[], v: number) => [...a.slice(-(HISTORY - 1)), v];

export interface GpuState { util: number; power: number; temp: number; sm: number; fan: number; vllmCells: number; otherCells: number;
  hist: { util: number[]; power: number[]; temp: number[] } }
export interface CpuState { threads: number[]; load: [number, number, number]; clock: number; tctl: number; ccdTemp: [number, number]; hist: number[] }
export interface MemState { apps: number; shared: number; cache: number }
export interface TitanState { gpu: GpuState; cpu: CpuState; mem: MemState }

export const GPU_LIMIT = 350;
export const VRAM_CELLS = 96; // 24 GB in 256 MB cells
export const VRAM_RESERVED = 2;
export const MEM_CELLS = 128; // 128 GB in 1 GB cells
export const MEM_CRASH = 4;
export const MEM_FIRMWARE = 2;
/** Thread ids per core, two CCDs of eight cores, SMT siblings side by side (as Linux numbers a 5950X). */
export const CCDS = [0, 1].map((c) => Array.from({ length: 8 }, (_, i) => [c * 8 + i, c * 8 + i + 16] as const));

function initial(): TitanState {
  return {
    gpu: { util: 64, power: 249, temp: 61, sm: 1860, fan: 38, vllmCells: 89, otherCells: 1,
      hist: { util: [], power: [], temp: [] } },
    cpu: { threads: Array.from({ length: 32 }, (_, i) => (i % 16 < 8 ? 20 + Math.random() * 60 : Math.random() * 6)),
      load: [16.5, 18.2, 23.2], clock: 3.74, tctl: 76, ccdTemp: [73, 49], hist: [] },
    mem: { apps: 23.4, shared: 3.4, cache: 80.9 },
  };
}

function step(s: TitanState): TitanState {
  const util = walk(s.gpu.util, 9, 8, 99, 62);
  const power = clamp(70 + util * 2.6 + (Math.random() - 0.5) * 18, 20, GPU_LIMIT);
  const temp = clamp(s.gpu.temp + (38 + util * 0.38 - s.gpu.temp) * 0.12, 34, 84);
  // CCD 0 does the work, CCD 1 mostly idles; a thread now and then spikes to 100 %, as a tokenizer or a compile does.
  const threads = s.cpu.threads.map((v, i) => {
    const busy = i % 16 < 8;
    if (Math.random() < 0.02) return busy ? 100 : 40;
    return walk(v, busy ? 14 : 3, 0, 100, busy ? 45 : 2);
  });
  const avg = threads.reduce((a, b) => a + b, 0) / threads.length;
  const apps = walk(s.mem.apps, 0.4, 21, 29, 24);
  return {
    gpu: { util, power, temp, sm: Math.round(1400 + util * 4.9), fan: Math.round(clamp((temp - 40) * 1.6, 0, 80)),
      vllmCells: 89, otherCells: Math.random() < 0.15 ? (s.gpu.otherCells === 1 ? 2 : 1) : s.gpu.otherCells,
      hist: { util: push(s.gpu.hist.util, util), power: push(s.gpu.hist.power, power), temp: push(s.gpu.hist.temp, temp) } },
    cpu: { threads, load: [walk(s.cpu.load[0], 0.6, 4, 30, avg / 3), s.cpu.load[1], s.cpu.load[2]], clock: walk(s.cpu.clock, 0.05, 3.4, 4.25),
      tctl: clamp(s.cpu.tctl + (52 + avg * 0.9 - s.cpu.tctl) * 0.1, 40, 90), ccdTemp: [Math.round(55 + avg * 0.9), Math.round(45 + avg * 0.2)],
      hist: push(s.cpu.hist, avg) },
    mem: { apps, shared: s.mem.shared, cache: clamp(128 - apps - s.mem.shared - MEM_CRASH - MEM_FIRMWARE - 12 + Math.random(), 70, 90) },
  };
}

/** The simulated machine, one step every `everyMs`. Each component that calls it runs its own copy. */
export function useTitan(everyMs = 1000): TitanState {
  // Start with a full history: run the machine for HISTORY steps before the first paint.
  const [s, set] = useState(() => Array.from({ length: HISTORY }).reduce<TitanState>((acc) => step(acc), initial()));
  useEffect(() => {
    const id = setInterval(() => set(step), everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return s;
}
