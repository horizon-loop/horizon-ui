import { useEffect, useRef } from "react";
import type { Theme } from "@horizonloop/ui";

/** Deterministic PRNG, so the sky is the same on every visit. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Star { x: number; y: number; r: number; a: number; speed: number; phase: number }
interface Mote { x: number; y: number; r: number; vx: number; vy: number; life: number; age: number; hue: number }

/** Planet-edge sky over the hero: twinkling stars above (dark theme only) and glowing motes that rise off the planet's
 * horizon, the top edge of the element `horizon` selects, measured against the canvas. One canvas, paused while off
 * screen or in a background tab; a single static frame under reduced motion. */
export function Starfield({ theme, horizon }: { theme: Theme; horizon: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dark = theme === "dark";
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rand = mulberry32(11);
    // Mote hues: the AI violet and magenta, plus the warm AI-3 for a few sparks.
    const HUES = [275, 275, 305, 305, 60];
    let w = 0, h = 0, horizonY = 0, raf = 0, visible = true, last = 0;
    let stars: Star[] = [];
    let motes: Mote[] = [];

    const spawn = (m: Mote, initial: boolean) => {
      m.x = rand() * w;
      // Motes start on a band just above the horizon and drift up and sideways.
      m.y = horizonY - rand() * 40 - (initial ? rand() * 260 : 0);
      m.r = 0.6 + rand() * 1.6;
      m.vx = (rand() - 0.5) * 6;
      m.vy = -(4 + rand() * 12);
      m.life = 8 + rand() * 12;
      m.age = initial ? rand() * m.life : 0;
      m.hue = HUES[Math.floor(rand() * HUES.length)];
    };

    const seed = () => {
      const count = dark ? Math.round((w * horizonY) / 4200) : 0;
      stars = Array.from({ length: count }, () => {
        const big = rand() < 0.06;
        return { x: rand() * w, y: rand() * (horizonY - 30), r: big ? 1 + rand() * 0.6 : 0.3 + rand() * 0.55, a: 0.25 + rand() * 0.6, speed: 0.4 + rand() * 1.4, phase: rand() * Math.PI * 2 };
      });
      motes = Array.from({ length: Math.round(w / (dark ? 14 : 22)) }, () => {
        const m = {} as Mote;
        spawn(m, true);
        return m;
      });
    };

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      const planet = document.querySelector(horizon);
      horizonY = planet ? planet.getBoundingClientRect().top - canvas.getBoundingClientRect().top : h * 0.5;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };
    // Web fonts can reflow the hero text and move the planet after the first measure.
    void document.fonts?.ready.then(() => { if (canvas.isConnected) resize(); });

    const draw = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        // A star dims as it nears the horizon's glow, like real extinction near a planet's limb.
        const near = Math.max(0, 1 - (horizonY - s.y) / 160);
        const tw = reduce ? 1 : 0.65 + 0.35 * Math.sin(s.phase + (t / 1000) * s.speed);
        ctx.globalAlpha = s.a * tw * (1 - near * 0.8);
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = dark ? "lighter" : "source-over";
      for (const m of motes) {
        if (!reduce) {
          m.age += dt; m.x += m.vx * dt; m.y += m.vy * dt;
          if (m.age > m.life || m.y < 0) spawn(m, false);
        }
        const k = m.age / m.life;
        const fade = Math.min(1, k * 4) * (1 - k); // fade in fast, out slowly
        const glow = m.r * 5;
        const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, glow);
        const l = dark ? 78 : 62;
        g.addColorStop(0, `oklch(${l}% 0.16 ${m.hue} / ${(dark ? 0.9 : 0.55) * fade})`);
        g.addColorStop(0.25, `oklch(${l}% 0.16 ${m.hue} / ${(dark ? 0.35 : 0.2) * fade})`);
        g.addColorStop(1, `oklch(${l}% 0.16 ${m.hue} / 0)`);
        ctx.globalAlpha = 1;
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(m.x, m.y, glow, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      if (!reduce && visible && !document.hidden) raf = requestAnimationFrame(draw);
    };

    const start = () => { cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(draw); };
    resize();
    start();
    const ro = new ResizeObserver(() => { resize(); if (reduce) start(); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); });
    io.observe(canvas);
    const onVis = () => { if (!document.hidden && visible) start(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", onVis); };
  }, [theme, horizon]);
  return <canvas ref={ref} className="stars" aria-hidden="true" />;
}
