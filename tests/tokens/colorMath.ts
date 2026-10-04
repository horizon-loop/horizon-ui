// OKLCH -> sRGB contrast helpers for token tests. Supports oklch(L% C H [/ a]) and color-mix(in oklch, A p%, B) is not needed.
export type Rgb = [number, number, number];
export interface Rgba { rgb: Rgb; a: number }

export function parseOklch(v: string): Rgba {
  const m = v.match(/^oklch\(([\d.]+)% ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/);
  if (!m) throw new Error(`not an oklch value: ${v}`);
  const [L, C, H] = [Number(m[1]) / 100, Number(m[2]), (Number(m[3]) * Math.PI) / 180];
  const a = C * Math.cos(H), b = C * Math.sin(H);
  const l_ = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin: Rgb = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  return { rgb: lin.map(clamp) as Rgb, a: m[4] === undefined ? 1 : Number(m[4]) };
}

const enc = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const dec = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** Composite fg (with its alpha) over an opaque backdrop the way browsers do: blending in gamma-encoded sRGB. Returns linear light. */
export function over(fg: Rgba, bg: Rgb): Rgb {
  return fg.rgb.map((c, i) => dec(enc(c) * fg.a + enc(bg[i]) * (1 - fg.a))) as Rgb;
}

/** color-mix(in oklch, c, white pct%) for an opaque colour given as oklch(): lightness and chroma interpolate toward white. */
export function mixWhite(v: string, pct: number): string {
  const m = v.match(/^oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)$/);
  if (!m) throw new Error(`not an opaque oklch value: ${v}`);
  const t = pct / 100;
  return `oklch(${Number(m[1]) * (1 - t) + 100 * t}% ${Number(m[2]) * (1 - t)} ${m[3]})`;
}

export function luminance(lin: Rgb): number {
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function ratio(a: Rgb, b: Rgb): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export const solid = (v: string): Rgb => {
  const p = parseOklch(v);
  if (p.a !== 1) throw new Error(`expected opaque: ${v}`);
  return p.rgb;
};
