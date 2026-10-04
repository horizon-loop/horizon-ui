# HorizonUI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build HorizonUI, a proprietary React 19 + Tailwind v4 design system for desktop tooling and ADE/AI apps (~120 components, light + dark, tactile layer), then sync it to a new Claude Design project.

**Architecture:** A single npm package. Tokens are authored once in TypeScript and generated into a Tailwind v4 `@theme` stylesheet with a dark override block. Components are one-per-file React function components styled with Tailwind utilities from literal variant maps, with Radix primitives (bundled) for accessible overlays and composite widgets. A Vite playground renders every component in both themes and is the visual test bed; vitest covers behaviour, a generic smoke test covers every export, and a class-check script proves every rendered class exists in the compiled CSS.

**Tech Stack:** React 19.3, TypeScript 5.9.3, Tailwind CSS 4.3 (`@tailwindcss/cli`), radix-ui 1.6 (unified package), lucide-react 1.49 (icons, ISC), clsx 2.1, tailwind-merge 3.7, esbuild 0.28, vitest 5 + @testing-library/react 16 + jsdom 30, Vite 8 + @vitejs/plugin-react 6, Playwright 1.63, @fontsource-variable/inter + @fontsource-variable/jetbrains-mono 5.3 (font files only).

**Spec:** `docs/superpowers/specs/2026-09-30-horizon-ui-design.md` — read it before any task. **Visual reference:** `sketch/v5.html` (open in a browser; compare every screenshot against it). **Decisions:** `docs/decisions.md`.

## Global Constraints

- Node 26 (`node -v` → v26.x). Package manager: npm. Commit `package-lock.json`.
- Exact dependency versions: `react@19.3.0`, `react-dom@19.3.0`, `radix-ui@1.6.7`, `lucide-react@1.49.0`, `clsx@2.1.1`, `tailwind-merge@3.7.0` (dependencies); `tailwindcss@4.3.3`, `@tailwindcss/cli@4.3.3`, `esbuild@0.28.2`, `typescript@5.9.3`, `vitest@5.0.3`, `@testing-library/react@16.3.3`, `@testing-library/user-event@latest-14`, `jsdom@30.1.1`, `vite@8.3.1`, `@vitejs/plugin-react@6.1.1`, `playwright@1.63.0`, `tsx@latest-4`, `@types/react@19`, `@types/react-dom@19`, `@fontsource-variable/inter@5.3.0`, `@fontsource-variable/jetbrains-mono@5.3.0` (devDependencies).
- React and ReactDOM are external/peer in the library build; Radix and the used Lucide icons are bundled.
- No other runtime dependencies. Icons come only from `lucide-react` (via HorizonUI's `Icons` namespace). No animation libraries, no chart libraries.
- Every token utility uses the `hz` namespace (`bg-hz-surface`, `text-hz-fg-muted`, `rounded-hz-card`, `shadow-hz-2`, `h-hz-control-md`, `font-hz-mono`, `text-hz-sm`).
- Never build class names at runtime (`` `bg-hz-${tone}` `` is forbidden). Variant styling uses literal `Record<Variant, string>` maps.
- Every component renders meaningfully with zero props (demo defaults for all data props). Every data prop is an override.
- Every component accepts `className` (merged with `cn()`) and forwards its ref when it renders a single root DOM element (`React.forwardRef` is not needed in React 19: accept `ref` as a prop).
- Stateful components support controlled + uncontrolled (`value`/`defaultValue`/`onValueChange`, `open`/`defaultOpen`/`onOpenChange`) via `useControllable`.
- Interactive controls accept `state?: ControlState` (`"hover" | "pressed" | "focused"`) and `disabled?: boolean` to show states statically.
- The horizon AI gradient (`bg-hz-ai`, `text-hz-ai`, `border-hz-ai`, `shadow-hz-ai-glow`, `hz-ai-shimmer`) is used only on AI-related UI.
- All animation is CSS (keyframes/transitions); every animation is disabled under `prefers-reduced-motion: reduce` by the global rule in `motion.css` and by `HorizonProvider reducedMotion`.
- Copy in demo defaults is realistic tooling/AI content (file names, commands, model names), never lorem ipsum or `foo`.
- No AI attribution trailers in commit messages.
- **Proprietary and original.** HorizonUI is Horizon Loop proprietary (`"license": "UNLICENSED"`). Build only from the spec, this plan and the HorizonUI sketches. Never open, read or copy other design systems' source, CSS, token values, SVG path data, demo copy or distinctive component names. No trademarks or logos (language, product or company marks) anywhere. The originality guard test (Task 1) must stay green.
- **Demo content names the agent "Apollo"**; model tiers are "Apollo Fast" (`apollo-fast`), "Apollo Balanced" (`apollo-balanced`), "Apollo Deep" (`apollo-deep`). Never use real vendor or model names in defaults.
- **Tactile layer** (spec "Direction"): keycaps (`bg-hz-key shadow-hz-key`, pressed `bg-hz-key-down shadow-hz-key-down`), trays (`bg-hz-tray shadow-hz-tray rounded-hz-tray`), wells (`bg-hz-well shadow-hz-well`), grooves (`bg-hz-groove` / `bg-hz-groove-h`), mono caps (`hz-caps`). Apply it to toolbars, keys, secondary buttons, keycap chips, form wells, segmented/switch/checkbox, menus, the command palette, action bars, status pills, the composer and the permission prompt. Tree rows, code, gutter and status bar stay flat (their hover glide is a sunken well).

## Component task contract

Component tasks (Task 7 onward) specify, for each component: the file, the exact public TypeScript API, the visual/motion contract, and the tests. Task 7 contains a complete worked reference (Button) showing the file pattern every component follows: imports, variant `Record<>` maps, `cn()` merge, `state` handling, ref as prop, demo defaults, JSDoc on the export. Implement each component's body to satisfy its API, its visual contract, and its tests, following that pattern.

---

## File structure

```
horizon-ui/
  package.json, tsconfig.json, tsconfig.lib.json, vitest.config.ts, .gitignore
  LICENSE, THIRD_PARTY_NOTICES.md, README.md
  scripts/
    build-tokens.ts        tokens.ts -> src/styles/tokens.css + src/tokens/tokens.json
    build-fonts.mjs        fontsource woff2 -> src/styles/fonts.css (data URIs)
    build-js.mjs           esbuild -> dist/index.js
    check-classes.tsx      render every export, assert each class exists in dist/horizon-ui.css
    screenshot.mjs         playwright over playground build -> screenshots/<section>-<theme>.png
  src/
    tokens/tokens.ts       token source of truth
    tokens/tokens.json     generated
    styles/
      index.css            entry: tailwind import, sources, tokens, base, motion, utilities, safelist, fonts
      tokens.css           generated @theme + dark block
      base.css             .hz-root base layer, scrollbars, selection
      motion.css           keyframes, animation utilities, reduced-motion rule
      utilities.css        custom @utility: shadows, AI gradient, focus ring, hairline
      tactile.css          keycaps, trays, wells, grooves, mono caps, live dot
      safelist.css         @source inline(...) force-shipped utility families
      fonts.css            generated
    lib/
      cn.ts                cn()
      types.ts             ControlState, ControlSize, Tone, Density, Theme
      useControllable.ts
      useStream.ts
      useReducedMotion.ts
      useGlide.ts          shared gliding (sunken) hover highlight
      fuzzy.ts, highlight.ts
    icons/
      Icon.tsx             wrapIcon (Lucide → HorizonUI defaults) + IconProps
      index.ts             Icons namespace (HorizonUI names → Lucide)
      fileTypes.tsx        FileKind, FileIcon (monogram badges), fileKindFromName
    components/
      foundations/  actions/  inputs/  data/  feedback/  overlays/  shell/  ai/
    index.ts               barrel
  tests/
    setup.ts               jsdom polyfills + jest-dom-style helpers
    smoke.test.tsx         renders every export
    originality.test.ts    guard: no other-DS / vendor names, licence files present
    expected-exports.ts    names each wave adds
    <group>/<Name>.test.tsx
  playground/
    index.html, vite.config.ts
    src/main.tsx, src/App.tsx, src/sections/<group>.tsx, src/sections/registry.ts
  screenshots/             generated, gitignored
```

---

## Wave 1 — Foundations

### Task 1: Scaffold, tooling, lib utilities

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.lib.json`, `vitest.config.ts`, `tests/setup.ts`
- Create: `src/lib/cn.ts`, `src/lib/types.ts`, `src/lib/useControllable.ts`, `src/lib/useReducedMotion.ts`, `src/lib/useStream.ts`
- Create: `LICENSE`, `THIRD_PARTY_NOTICES.md`, `tests/originality.test.ts`
- Test: `tests/lib/cn.test.ts`, `tests/lib/useControllable.test.tsx`, `tests/lib/useStream.test.tsx`
- Modify: `.gitignore` (add `/screenshots/`)

**Interfaces:**
- Produces:
  - `cn(...inputs: ClassValue[]): string`
  - `type ControlState = "hover" | "pressed" | "focused"`
  - `type ControlSize = "sm" | "md" | "lg"`
  - `type Tone = "neutral" | "accent" | "success" | "warning" | "danger" | "info" | "ai"`
  - `type Density = "compact" | "comfortable"`
  - `type Theme = "light" | "dark"`
  - `useControllable<T>(opts: { value?: T; defaultValue: T; onChange?: (v: T) => void }): [T, (v: T) => void]`
  - `useReducedMotion(): boolean`
  - `useStream(opts: { text: string; enabled?: boolean; charsPerTick?: number; tickMs?: number; onDone?: () => void }): { shown: string; done: boolean; restart: () => void }`

- [ ] **Step 1: Write package.json**

```json
{
  "name": "horizon-ui",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "description": "HorizonUI — a design system for desktop tooling and ADE / AI apps.",
  "main": "./dist/index.js",
  "module": "./dist/index.js",
  "types": "./dist/types/index.d.ts",
  "exports": {
    ".": { "types": "./dist/types/index.d.ts", "import": "./dist/index.js" },
    "./styles.css": "./dist/horizon-ui.css"
  },
  "sideEffects": ["*.css"],
  "scripts": {
    "tokens": "tsx scripts/build-tokens.ts",
    "fonts": "node scripts/build-fonts.mjs",
    "css": "tailwindcss -i src/styles/index.css -o dist/horizon-ui.css",
    "js": "node scripts/build-js.mjs",
    "types": "tsc -p tsconfig.lib.json",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "check": "tsx scripts/check-classes.tsx",
    "build": "npm run tokens && npm run fonts && npm run css && npm run js && npm run types && npm run check",
    "dev": "vite --config playground/vite.config.ts",
    "playground:build": "vite build --config playground/vite.config.ts",
    "screenshots": "node scripts/screenshot.mjs"
  },
  "license": "UNLICENSED",
  "author": "Horizon Loop",
  "peerDependencies": { "react": "^19.0.0", "react-dom": "^19.0.0" }
}
```

- [ ] **Step 2: Install dependencies**

```bash
npm i react@19.3.0 react-dom@19.3.0 radix-ui@1.6.7 lucide-react@1.49.0 clsx@2.1.1 tailwind-merge@3.7.0
npm i -D tailwindcss@4.3.3 @tailwindcss/cli@4.3.3 esbuild@0.28.2 typescript@5.9.3 vitest@5.0.3 \
  @testing-library/react@16.3.3 @testing-library/user-event@14 jsdom@30.1.1 vite@8.3.1 \
  @vitejs/plugin-react@6.1.1 playwright@1.63.0 tsx@4 @types/react@19 @types/react-dom@19 \
  @types/node @fontsource-variable/inter@5.3.0 @fontsource-variable/jetbrains-mono@5.3.0
```

Expected: exits 0; `package.json` gains `dependencies` and `devDependencies`.

- [ ] **Step 3: Write tsconfig.json, tsconfig.lib.json, vitest.config.ts, tests/setup.ts**

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "types": ["node", "vitest/globals"]
  },
  "include": ["src", "tests", "scripts", "playground/src"]
}
```

`tsconfig.lib.json`:
```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "noEmit": false,
    "declaration": true,
    "emitDeclarationOnly": true,
    "outDir": "dist/types",
    "rootDir": "src",
    "types": []
  },
  "include": ["src"]
}
```

`vitest.config.ts`:
```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});
```

`tests/setup.ts`:
```ts
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => cleanup());

// jsdom lacks these; Radix and our resize/scroll logic touch them.
class RO { observe() {} unobserve() {} disconnect() {} }
(globalThis as any).ResizeObserver ??= RO;
(globalThis as any).DOMRect ??= class { x = 0; y = 0; width = 0; height = 0; top = 0; left = 0; right = 0; bottom = 0; toJSON() { return this; } };
Element.prototype.scrollIntoView ??= function () {};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
window.matchMedia ??= ((q: string) => ({
  matches: false, media: q, onchange: null,
  addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
})) as any;
```

- [ ] **Step 4: Write failing tests for lib**

`tests/lib/cn.test.ts`:
```ts
import { cn } from "../../src/lib/cn";

test("merges and dedupes conflicting tailwind classes, last wins", () => {
  expect(cn("px-2 text-hz-sm", false && "hidden", "px-4")).toBe("text-hz-sm px-4");
});

test("keeps distinct hz token utilities", () => {
  expect(cn("bg-hz-surface", "text-hz-fg")).toBe("bg-hz-surface text-hz-fg");
});
```

`tests/lib/useControllable.test.tsx`:
```tsx
import { renderHook, act } from "@testing-library/react";
import { useControllable } from "../../src/lib/useControllable";

test("uncontrolled: holds its own state and calls onChange", () => {
  const onChange = vi.fn();
  const { result } = renderHook(() => useControllable({ defaultValue: 1, onChange }));
  act(() => result.current[1](2));
  expect(result.current[0]).toBe(2);
  expect(onChange).toHaveBeenCalledWith(2);
});

test("controlled: value prop wins, setter only calls onChange", () => {
  const onChange = vi.fn();
  const { result } = renderHook(() => useControllable({ value: 5, defaultValue: 1, onChange }));
  act(() => result.current[1](9));
  expect(result.current[0]).toBe(5);
  expect(onChange).toHaveBeenCalledWith(9);
});
```

`tests/lib/useStream.test.tsx`:
```tsx
import { renderHook, act } from "@testing-library/react";
import { useStream } from "../../src/lib/useStream";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test("reveals text over ticks and reports done", () => {
  const onDone = vi.fn();
  const { result } = renderHook(() => useStream({ text: "abcdef", charsPerTick: 2, tickMs: 10, onDone }));
  expect(result.current.shown).toBe("");
  act(() => vi.advanceTimersByTime(10));
  expect(result.current.shown).toBe("ab");
  act(() => vi.advanceTimersByTime(20));
  expect(result.current.shown).toBe("abcdef");
  expect(result.current.done).toBe(true);
  expect(onDone).toHaveBeenCalledTimes(1);
});

test("enabled=false shows full text immediately", () => {
  const { result } = renderHook(() => useStream({ text: "hello", enabled: false }));
  expect(result.current.shown).toBe("hello");
  expect(result.current.done).toBe(true);
});
```

- [ ] **Step 5: Run tests to verify they fail**

Run: `npx vitest run tests/lib`
Expected: FAIL — cannot resolve `../../src/lib/cn` (and the two hooks).

- [ ] **Step 6: Implement lib**

`src/lib/cn.ts`:
```ts
import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/* Teach tailwind-merge the hz scales so `text-hz-sm` (size) and `text-hz-fg` (colour)
 * don't collide, and `shadow-hz-*` / `rounded-hz-*` / `h-hz-*` merge as their groups. */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["hz-xs", "hz-sm", "hz-base", "hz-md", "hz-lg", "hz-xl", "hz-2xl"],
      radius: ["hz-chip", "hz-control", "hz-field", "hz-key", "hz-card", "hz-tray", "hz-window"],
      shadow: ["hz-1", "hz-2", "hz-3", "hz-4", "hz-btn", "hz-inset", "hz-hi", "hz-key", "hz-key-down", "hz-tray", "hz-well", "hz-ai-glow"],
      spacing: ["hz-control-sm", "hz-control-md", "hz-control-lg", "hz-field", "hz-key-sm", "hz-key", "hz-row", "hz-list-row", "hz-palette-row"],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
export type { ClassValue };
```

`src/lib/types.ts`:
```ts
export type ControlState = "hover" | "pressed" | "focused";
export type ControlSize = "sm" | "md" | "lg";
export type Tone = "neutral" | "accent" | "success" | "warning" | "danger" | "info" | "ai";
export type Density = "compact" | "comfortable";
export type Theme = "light" | "dark";
```

`src/lib/useControllable.ts`:
```ts
import { useCallback, useRef, useState } from "react";

export function useControllable<T>(opts: {
  value?: T;
  defaultValue: T;
  onChange?: (v: T) => void;
}): [T, (v: T) => void] {
  const { value, defaultValue, onChange } = opts;
  const [inner, setInner] = useState<T>(defaultValue);
  const controlled = value !== undefined;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const set = useCallback(
    (v: T) => {
      if (!controlled) setInner(v);
      onChangeRef.current?.(v);
    },
    [controlled],
  );
  return [controlled ? (value as T) : inner, set];
}
```

`src/lib/useReducedMotion.ts`:
```ts
import { useEffect, useState } from "react";

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}
```

`src/lib/useStream.ts`:
```ts
import { useCallback, useEffect, useRef, useState } from "react";

export function useStream(opts: {
  text: string;
  enabled?: boolean;
  charsPerTick?: number;
  tickMs?: number;
  onDone?: () => void;
}): { shown: string; done: boolean; restart: () => void } {
  const { text, enabled = true, charsPerTick = 2, tickMs = 16, onDone } = opts;
  const [count, setCount] = useState(enabled ? 0 : text.length);
  const [run, setRun] = useState(0);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!enabled) { setCount(text.length); return; }
    setCount(0);
    let n = 0;
    const id = setInterval(() => {
      n = Math.min(text.length, n + charsPerTick);
      setCount(n);
      if (n >= text.length) { clearInterval(id); onDoneRef.current?.(); }
    }, tickMs);
    return () => clearInterval(id);
  }, [text, enabled, charsPerTick, tickMs, run]);

  const restart = useCallback(() => setRun((r) => r + 1), []);
  return { shown: text.slice(0, count), done: count >= text.length, restart };
}
```

- [ ] **Step 7: Run tests to verify they pass**

Run: `npx vitest run tests/lib`
Expected: PASS (6 tests).

- [ ] **Step 8: Licence files and originality guard**

`LICENSE`:
```
Copyright (c) 2026 Horizon Loop. All rights reserved.

This software and its documentation are proprietary and confidential. No part may be
copied, modified, distributed or used without prior written permission from Horizon Loop.
```

`THIRD_PARTY_NOTICES.md` (one section per dependency: name, version, licence, copyright line, licence URL):
- React / React DOM — MIT — https://github.com/facebook/react/blob/main/LICENSE
- Radix UI (`radix-ui`) — MIT — https://github.com/radix-ui/primitives/blob/main/LICENSE
- Lucide (`lucide-react`) — ISC — https://github.com/lucide-icons/lucide/blob/main/LICENSE
- clsx — MIT — https://github.com/lukeed/clsx/blob/master/license
- tailwind-merge — MIT — https://github.com/dcastil/tailwind-merge/blob/main/LICENSE.md
- Tailwind CSS (build-time) — MIT — https://github.com/tailwindlabs/tailwindcss/blob/main/LICENSE
- Inter (font) — SIL OFL 1.1 — https://github.com/rsms/inter/blob/master/LICENSE.txt
- JetBrains Mono (font) — SIL OFL 1.1 — https://github.com/JetBrains/JetBrainsMono/blob/master/OFL.txt

Verify each licence with `npm view <pkg> license` before writing it; record the installed version.

`tests/originality.test.ts`: walks `src`, `playground/src`, `.design-sync` and the README, and fails on any match from a `BANNED` list of regexes (the reference design systems' names, vendor product names, real model IDs, IDE-specific copy). The JetBrains Mono font name is the one allowed exception. A second test checks that `LICENSE` and `THIRD_PARTY_NOTICES.md` exist and that the notices list every dependency and font. See the file itself for the current list.

Run: `npx vitest run tests/originality.test.ts` — Expected: PASS.

- [ ] **Step 9: Commit**

```bash
printf '/screenshots/\n' >> .gitignore
git add -A && git commit -m "chore: scaffold HorizonUI package, tooling, lib utilities, licence, originality guard"
```

---

### Task 2: Token source and generator

**Files:**
- Create: `src/tokens/tokens.ts`, `scripts/build-tokens.ts`
- Generated (commit): `src/styles/tokens.css`, `src/tokens/tokens.json`
- Test: `tests/tokens/tokens.test.ts`

**Interfaces:**
- Produces:
  - `tokens.color.light` / `tokens.color.dark`: `Record<string, string>` keyed by token name without prefix (e.g. `"surface"`), emitted as `--color-hz-<name>`
  - `tokens.shadow.light` / `.dark`: `Record<string, string>` emitted as plain vars `--hz-shadow-<name>` (consumed by Task 3 `@utility shadow-hz-<name>`)
  - `tokens.gradient.light` / `.dark`: `Record<string, string>` emitted as `--hz-gradient-<name>` (consumed by Task 3 `bg-hz-key`, `bg-hz-tray`, `bg-hz-groove`, `bg-hz-groove-h`)
  - `tokens.radius`, `tokens.text`, `tokens.font`, `tokens.spacing`, `tokens.spacingCompact`, `tokens.duration`, `tokens.easing`
  - `renderTokensCss(t: typeof tokens): string` and `renderTokensJson(t): object` exported from `scripts/build-tokens.ts`

Values come from the approved sketch (`sketch/v2.html` base + `sketch/v4.css` tactile layer); syntax palettes are HorizonUI's own and defined only here.

- [ ] **Step 1: Write the failing test**

`tests/tokens/tokens.test.ts`:
```ts
import { tokens } from "../../src/tokens/tokens";
import { renderTokensCss } from "../../scripts/build-tokens";

test("dark defines exactly the keys light defines", () => {
  expect(Object.keys(tokens.color.dark).sort()).toEqual(Object.keys(tokens.color.light).sort());
  expect(Object.keys(tokens.shadow.dark).sort()).toEqual(Object.keys(tokens.shadow.light).sort());
  expect(Object.keys(tokens.gradient.dark).sort()).toEqual(Object.keys(tokens.gradient.light).sort());
});

test("every colour is an oklch() or color-mix() value", () => {
  for (const v of [...Object.values(tokens.color.light), ...Object.values(tokens.color.dark)]) {
    expect(v).toMatch(/^(oklch\(|color-mix\()/);
  }
});

test("required semantic and tactile tokens exist", () => {
  const required = [
    "canvas", "panel", "surface", "raised", "overlay", "inset", "field",
    "fg", "fg-muted", "fg-subtle", "fg-disabled", "fg-on-accent", "ink", "on-ink",
    "line", "line-strong", "line-soft", "hover", "hover-2", "pressed", "selected", "selected-inactive", "focus-ring",
    "key-top", "key-bot", "key-ring", "key-down", "tray-top", "tray-bot", "well", "live",
    "accent", "accent-hover", "accent-tint", "accent-fg",
    "success", "success-tint", "success-fg", "warning", "warning-tint", "warning-fg",
    "danger", "danger-tint", "danger-fg", "info", "info-tint", "info-fg",
    "cat-1", "cat-2", "cat-3", "cat-4", "cat-5", "cat-6", "cat-7", "cat-8",
    "syn-keyword", "syn-string", "syn-number", "syn-comment", "syn-doc", "syn-function",
    "syn-type", "syn-constant", "syn-field", "syn-annotation", "syn-operator", "syn-tag",
    "ai-1", "ai-2", "ai-3", "vcs-added", "vcs-modified", "vcs-deleted", "vcs-conflict",
    "tooltip", "tooltip-fg", "caret-row", "selection-text", "scrim",
  ];
  for (const k of required) expect(tokens.color.light).toHaveProperty(k);
  for (const k of ["1", "2", "3", "4", "btn", "inset", "hi", "key", "key-down", "tray", "well", "ai-glow"]) expect(tokens.shadow.light).toHaveProperty(k);
  for (const k of ["key", "tray", "groove", "groove-h"]) expect(tokens.gradient.light).toHaveProperty(k);
});

test("dark syntax keyword is not an orange hue (HorizonUI palette, not a borrowed scheme)", () => {
  const hue = Number(tokens.color.dark["syn-keyword"].match(/oklch\([\d.]+% [\d.]+ ([\d.]+)/)![1]);
  expect(hue < 30 || hue > 90).toBe(true);
});

test("css has @theme with light values and a dark override block after it", () => {
  const css = renderTokensCss(tokens);
  const themeAt = css.indexOf("@theme {");
  const darkAt = css.indexOf('[data-hz-theme="dark"]');
  expect(themeAt).toBeGreaterThanOrEqual(0);
  expect(darkAt).toBeGreaterThan(themeAt);
  expect(css).toContain(`--color-hz-surface: ${tokens.color.light.surface};`);
  expect(css.slice(darkAt)).toContain(`--color-hz-surface: ${tokens.color.dark.surface};`);
  expect(css).toContain("--hz-shadow-key:");
  expect(css).toContain("--hz-gradient-tray:");
  expect(css).toContain('[data-hz-density="compact"]');
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run tests/tokens`
Expected: FAIL — cannot resolve `src/tokens/tokens`.

- [ ] **Step 3: Write the token source**

`src/tokens/tokens.ts`:
```ts
/* HorizonUI token source of truth. Colours are OKLCH. Emitted as --color-hz-<name>;
 * shadows as --hz-shadow-<name>; gradients as --hz-gradient-<name> (scripts/build-tokens.ts).
 * Visual reference: sketch/v5.html. */

const ink = (a: number) => `oklch(23% 0.01 264 / ${a})`;

export const tokens = {
  color: {
    light: {
      canvas: "oklch(96.4% 0.002 264)",
      panel: "oklch(98.4% 0.0015 264)",
      surface: "oklch(100% 0 0)",
      raised: "oklch(100% 0 0)",
      overlay: "oklch(100% 0 0)",
      inset: "oklch(96.6% 0.002 264)",
      field: "oklch(96.3% 0.002 264)",
      fg: "oklch(23% 0.006 264)",
      "fg-muted": "oklch(47% 0.008 264)",
      "fg-subtle": "oklch(62% 0.007 264)",
      "fg-disabled": "oklch(74% 0.005 264)",
      "fg-on-accent": "oklch(99% 0 0)",
      ink: "oklch(22% 0.006 264)",
      "on-ink": "oklch(98.5% 0 0)",
      line: "oklch(93.2% 0.003 264)",
      "line-strong": "oklch(89% 0.004 264)",
      "line-soft": "oklch(95.4% 0.002 264)",
      hover: ink(0.045),
      "hover-2": ink(0.075),
      pressed: ink(0.1),
      selected: ink(0.07),
      "selected-inactive": ink(0.05),
      "focus-ring": "oklch(62% 0.18 256)",
      "key-top": "oklch(100% 0 0)",
      "key-bot": "oklch(97.2% 0.002 264)",
      "key-ring": ink(0.09),
      "key-down": "oklch(93.4% 0.003 264)",
      "tray-top": "oklch(99.2% 0.001 264)",
      "tray-bot": "oklch(96.6% 0.002 264)",
      well: "oklch(94% 0.003 264)",
      live: "oklch(75% 0.17 150)",
      accent: "oklch(62% 0.19 254)",
      "accent-hover": "oklch(57% 0.19 254)",
      "accent-tint": "oklch(95.6% 0.025 254)",
      "accent-fg": "oklch(48% 0.17 254)",
      success: "oklch(62% 0.15 152)",
      "success-tint": "oklch(95.8% 0.03 152)",
      "success-fg": "oklch(45% 0.12 152)",
      warning: "oklch(75% 0.16 70)",
      "warning-tint": "oklch(96.4% 0.04 80)",
      "warning-fg": "oklch(51% 0.13 60)",
      danger: "oklch(61% 0.2 25)",
      "danger-tint": "oklch(95.8% 0.025 25)",
      "danger-fg": "oklch(49% 0.18 25)",
      info: "oklch(64% 0.12 230)",
      "info-tint": "oklch(95.8% 0.022 230)",
      "info-fg": "oklch(46% 0.1 230)",
      "cat-1": "oklch(62% 0.16 256)",
      "cat-2": "oklch(60% 0.18 295)",
      "cat-3": "oklch(66% 0.19 350)",
      "cat-4": "oklch(70% 0.16 50)",
      "cat-5": "oklch(78% 0.14 85)",
      "cat-6": "oklch(64% 0.14 150)",
      "cat-7": "oklch(66% 0.1 195)",
      "cat-8": "oklch(62% 0.02 264)",
      "syn-keyword": "oklch(48% 0.19 285)",
      "syn-string": "oklch(50% 0.12 170)",
      "syn-number": "oklch(55% 0.15 70)",
      "syn-comment": "oklch(60% 0.008 264)",
      "syn-doc": "oklch(52% 0.06 170)",
      "syn-function": "oklch(47% 0.15 240)",
      "syn-type": "oklch(52% 0.17 350)",
      "syn-constant": "oklch(55% 0.15 45)",
      "syn-field": "oklch(45% 0.05 264)",
      "syn-annotation": "oklch(52% 0.12 120)",
      "syn-operator": "oklch(38% 0.01 264)",
      "syn-tag": "oklch(50% 0.16 20)",
      "ai-1": "oklch(60% 0.2 275)",
      "ai-2": "oklch(63% 0.22 305)",
      "ai-3": "oklch(77% 0.15 60)",
      "vcs-added": "oklch(64% 0.15 150)",
      "vcs-modified": "oklch(64% 0.14 250)",
      "vcs-deleted": "oklch(60% 0.02 264)",
      "vcs-conflict": "oklch(61% 0.2 25)",
      tooltip: "oklch(22% 0.006 264)",
      "tooltip-fg": "oklch(97% 0 0)",
      "caret-row": ink(0.035),
      "selection-text": "oklch(62% 0.16 256 / 0.22)",
      scrim: "oklch(15% 0.01 264 / 0.36)",
    },
    dark: {
      canvas: "oklch(16.8% 0.003 264)",
      panel: "oklch(19.6% 0.0035 264)",
      surface: "oklch(21.6% 0.004 264)",
      raised: "oklch(24.5% 0.0045 264)",
      overlay: "oklch(26% 0.005 264)",
      inset: "oklch(18.6% 0.0035 264)",
      field: "oklch(25% 0.004 264)",
      fg: "oklch(95% 0.002 264)",
      "fg-muted": "oklch(76% 0.005 264)",
      "fg-subtle": "oklch(60% 0.006 264)",
      "fg-disabled": "oklch(46% 0.005 264)",
      "fg-on-accent": "oklch(99% 0 0)",
      ink: "oklch(95% 0.002 264)",
      "on-ink": "oklch(18% 0.004 264)",
      line: "oklch(28% 0.005 264)",
      "line-strong": "oklch(33% 0.006 264)",
      "line-soft": "oklch(25% 0.004 264)",
      hover: "oklch(100% 0 0 / 0.05)",
      "hover-2": "oklch(100% 0 0 / 0.08)",
      pressed: "oklch(100% 0 0 / 0.11)",
      selected: "oklch(100% 0 0 / 0.08)",
      "selected-inactive": "oklch(100% 0 0 / 0.06)",
      "focus-ring": "oklch(70% 0.15 254)",
      "key-top": "oklch(29% 0.004 264)",
      "key-bot": "oklch(24.5% 0.004 264)",
      "key-ring": "oklch(0% 0 0 / 0.55)",
      "key-down": "oklch(16.5% 0.003 264)",
      "tray-top": "oklch(21% 0.004 264)",
      "tray-bot": "oklch(16.5% 0.003 264)",
      well: "oklch(14.5% 0.003 264)",
      live: "oklch(75% 0.17 150)",
      accent: "oklch(66% 0.17 254)",
      "accent-hover": "oklch(71% 0.16 254)",
      "accent-tint": "oklch(66% 0.17 254 / 0.16)",
      "accent-fg": "oklch(80% 0.11 254)",
      success: "oklch(71% 0.15 152)",
      "success-tint": "oklch(71% 0.15 152 / 0.14)",
      "success-fg": "oklch(82% 0.12 152)",
      warning: "oklch(80% 0.14 80)",
      "warning-tint": "oklch(80% 0.14 80 / 0.14)",
      "warning-fg": "oklch(86% 0.11 85)",
      danger: "oklch(68% 0.18 25)",
      "danger-tint": "oklch(68% 0.18 25 / 0.15)",
      "danger-fg": "oklch(82% 0.11 25)",
      info: "oklch(72% 0.11 230)",
      "info-tint": "oklch(72% 0.11 230 / 0.14)",
      "info-fg": "oklch(84% 0.08 230)",
      "cat-1": "oklch(70% 0.14 256)",
      "cat-2": "oklch(70% 0.16 295)",
      "cat-3": "oklch(74% 0.16 350)",
      "cat-4": "oklch(76% 0.14 50)",
      "cat-5": "oklch(83% 0.12 85)",
      "cat-6": "oklch(73% 0.13 150)",
      "cat-7": "oklch(75% 0.09 195)",
      "cat-8": "oklch(68% 0.02 264)",
      "syn-keyword": "oklch(76% 0.12 285)",
      "syn-string": "oklch(78% 0.1 170)",
      "syn-number": "oklch(80% 0.12 80)",
      "syn-comment": "oklch(58% 0.008 264)",
      "syn-doc": "oklch(66% 0.06 170)",
      "syn-function": "oklch(80% 0.1 230)",
      "syn-type": "oklch(78% 0.11 350)",
      "syn-constant": "oklch(78% 0.12 50)",
      "syn-field": "oklch(80% 0.05 264)",
      "syn-annotation": "oklch(78% 0.1 115)",
      "syn-operator": "oklch(82% 0.01 264)",
      "syn-tag": "oklch(78% 0.11 20)",
      "ai-1": "oklch(69% 0.17 275)",
      "ai-2": "oklch(71% 0.19 305)",
      "ai-3": "oklch(82% 0.13 65)",
      "vcs-added": "oklch(72% 0.14 150)",
      "vcs-modified": "oklch(70% 0.13 250)",
      "vcs-deleted": "oklch(55% 0.02 264)",
      "vcs-conflict": "oklch(70% 0.18 25)",
      tooltip: "oklch(30% 0.005 264)",
      "tooltip-fg": "oklch(97% 0 0)",
      "caret-row": "oklch(100% 0 0 / 0.035)",
      "selection-text": "oklch(66% 0.16 256 / 0.3)",
      scrim: "oklch(5% 0 0 / 0.55)",
    },
  },
  shadow: {
    light: {
      "1": `0 0 0 1px ${ink(0.055)}, 0 1px 2px ${ink(0.04)}, 0 2px 6px ${ink(0.03)}`,
      "2": `0 0 0 1px ${ink(0.055)}, 0 2px 4px ${ink(0.04)}, 0 8px 20px ${ink(0.06)}`,
      "3": `0 0 0 1px ${ink(0.06)}, 0 6px 12px ${ink(0.05)}, 0 18px 40px ${ink(0.1)}`,
      "4": `0 0 0 1px ${ink(0.06)}, 0 10px 20px ${ink(0.06)}, 0 32px 80px ${ink(0.16)}`,
      btn: `0 0 0 1px ${ink(0.08)}, 0 1px 2px ${ink(0.05)}`,
      inset: `inset 0 1px 2px ${ink(0.06)}`,
      hi: "inset 0 1px 0 oklch(100% 0 0 / 0.16)",
      key: `0 0 0 1px var(--color-hz-key-ring), 0 1px 1px ${ink(0.06)}, 0 2px 5px ${ink(0.07)}, inset 0 1px 0 oklch(100% 0 0), inset 0 -1px 0 ${ink(0.05)}`,
      "key-down": `inset 0 1px 3px ${ink(0.16)}, inset 0 0 0 1px ${ink(0.08)}`,
      tray: `0 0 0 1px ${ink(0.06)}, 0 10px 30px ${ink(0.08)}, inset 0 1px 0 oklch(100% 0 0)`,
      well: `inset 0 1px 3px ${ink(0.12)}, inset 0 0 0 1px ${ink(0.05)}`,
      "ai-glow": "0 0 0 1px color-mix(in oklch, var(--color-hz-ai-2) 35%, transparent), 0 0 22px color-mix(in oklch, var(--color-hz-ai-2) 20%, transparent)",
    },
    dark: {
      "1": "0 0 0 1px oklch(100% 0 0 / 0.06), 0 1px 2px oklch(0% 0 0 / 0.3)",
      "2": "0 0 0 1px oklch(100% 0 0 / 0.07), inset 0 1px 0 oklch(100% 0 0 / 0.03), 0 8px 24px oklch(0% 0 0 / 0.35)",
      "3": "0 0 0 1px oklch(100% 0 0 / 0.08), inset 0 1px 0 oklch(100% 0 0 / 0.04), 0 18px 44px oklch(0% 0 0 / 0.45)",
      "4": "0 0 0 1px oklch(100% 0 0 / 0.08), inset 0 1px 0 oklch(100% 0 0 / 0.05), 0 32px 90px oklch(0% 0 0 / 0.6)",
      btn: "0 0 0 1px oklch(100% 0 0 / 0.08), inset 0 1px 0 oklch(100% 0 0 / 0.04)",
      inset: "inset 0 1px 2px oklch(0% 0 0 / 0.3)",
      hi: "inset 0 1px 0 oklch(100% 0 0 / 0.25)",
      key: "0 0 0 1px var(--color-hz-key-ring), 0 1px 1px oklch(0% 0 0 / 0.35), 0 3px 6px oklch(0% 0 0 / 0.35), inset 0 1px 0 oklch(100% 0 0 / 0.09), inset 0 -1px 0 oklch(0% 0 0 / 0.25)",
      "key-down": "inset 0 1px 4px oklch(0% 0 0 / 0.6), inset 0 0 0 1px oklch(0% 0 0 / 0.5)",
      tray: "0 0 0 1px oklch(0% 0 0 / 0.7), 0 16px 40px oklch(0% 0 0 / 0.45), inset 0 1px 0 oklch(100% 0 0 / 0.07)",
      well: "inset 0 1px 4px oklch(0% 0 0 / 0.6), inset 0 0 0 1px oklch(0% 0 0 / 0.45), 0 1px 0 oklch(100% 0 0 / 0.05)",
      "ai-glow": "0 0 0 1px color-mix(in oklch, var(--color-hz-ai-2) 45%, transparent), 0 0 26px color-mix(in oklch, var(--color-hz-ai-2) 26%, transparent)",
    },
  },
  gradient: {
    light: {
      key: "linear-gradient(180deg, var(--color-hz-key-top), var(--color-hz-key-bot))",
      tray: "linear-gradient(180deg, var(--color-hz-tray-top), var(--color-hz-tray-bot))",
      groove: `linear-gradient(90deg, ${ink(0.1)} 50%, oklch(100% 0 0 / 0.9) 50%)`,
      "groove-h": `linear-gradient(180deg, ${ink(0.09)} 50%, oklch(100% 0 0 / 0.9) 50%)`,
    },
    dark: {
      key: "linear-gradient(180deg, var(--color-hz-key-top), var(--color-hz-key-bot))",
      tray: "linear-gradient(180deg, var(--color-hz-tray-top), var(--color-hz-tray-bot))",
      groove: "linear-gradient(90deg, oklch(0% 0 0 / 0.6) 50%, oklch(100% 0 0 / 0.07) 50%)",
      "groove-h": "linear-gradient(180deg, oklch(0% 0 0 / 0.6) 50%, oklch(100% 0 0 / 0.06) 50%)",
    },
  },
  radius: { chip: "6px", control: "9px", field: "10px", key: "12px", card: "14px", tray: "20px", window: "20px" },
  text: {
    xs: ["11px", "14px"], sm: ["12px", "16px"], base: ["13px", "18px"], md: ["14px", "20px"],
    lg: ["16px", "22px"], xl: ["20px", "26px"], "2xl": ["26px", "32px"],
  },
  font: {
    sans: '"Inter Variable", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    mono: '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
  },
  spacing: {
    "control-sm": "26px", "control-md": "30px", "control-lg": "36px", field: "34px",
    "key-sm": "30px", key: "40px", row: "26px", "list-row": "36px", "palette-row": "40px",
  },
  spacingCompact: {
    "control-sm": "24px", "control-md": "26px", "control-lg": "32px", field: "30px",
    "key-sm": "26px", key: "34px", row: "22px", "list-row": "30px", "palette-row": "34px",
  },
  duration: { press: "90ms", "1": "120ms", "2": "180ms", "3": "260ms" },
  easing: {
    out: "cubic-bezier(0.23, 1, 0.32, 1)",
    "in-out": "cubic-bezier(0.77, 0, 0.175, 1)",
    spring: "cubic-bezier(0.34, 1.56, 0.64, 1)",
  },
} as const;

export type Tokens = typeof tokens;
```

- [ ] **Step 4: Write the generator**

`scripts/build-tokens.ts`:
```ts
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tokens, type Tokens } from "../src/tokens/tokens";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function renderTokensCss(t: Tokens): string {
  const L: string[] = ["/* GENERATED by scripts/build-tokens.ts — edit src/tokens/tokens.ts */", "@theme {"];
  L.push("  --color-*: initial;");
  for (const [k, v] of Object.entries(t.color.light)) L.push(`  --color-hz-${k}: ${v};`);
  for (const [k, v] of Object.entries(t.radius)) L.push(`  --radius-hz-${k}: ${v};`);
  for (const [k, [size, lh]] of Object.entries(t.text)) {
    L.push(`  --text-hz-${k}: ${size};`);
    L.push(`  --text-hz-${k}--line-height: ${lh};`);
  }
  L.push(`  --font-hz-sans: ${t.font.sans};`);
  L.push(`  --font-hz-mono: ${t.font.mono};`);
  for (const [k, v] of Object.entries(t.spacing)) L.push(`  --spacing-hz-${k}: ${v};`);
  L.push("}", "", ":root {");
  for (const [k, v] of Object.entries(t.shadow.light)) L.push(`  --hz-shadow-${k}: ${v};`);
  for (const [k, v] of Object.entries(t.gradient.light)) L.push(`  --hz-gradient-${k}: ${v};`);
  for (const [k, v] of Object.entries(t.duration)) L.push(`  --hz-dur-${k}: ${v};`);
  for (const [k, v] of Object.entries(t.easing)) L.push(`  --hz-ease-${k}: ${v};`);
  L.push("}", "", '[data-hz-theme="dark"] {', "  color-scheme: dark;");
  for (const [k, v] of Object.entries(t.color.dark)) L.push(`  --color-hz-${k}: ${v};`);
  for (const [k, v] of Object.entries(t.shadow.dark)) L.push(`  --hz-shadow-${k}: ${v};`);
  for (const [k, v] of Object.entries(t.gradient.dark)) L.push(`  --hz-gradient-${k}: ${v};`);
  L.push("}", "", '[data-hz-theme="light"] { color-scheme: light; }', "", '[data-hz-density="compact"] {');
  for (const [k, v] of Object.entries(t.spacingCompact)) L.push(`  --spacing-hz-${k}: ${v};`);
  L.push("}", "");
  return L.join("\n");
}

export function renderTokensJson(t: Tokens) {
  return {
    colors: Object.keys(t.color.light).map((name) => ({
      name,
      cssVar: `--color-hz-${name}`,
      light: (t.color.light as Record<string, string>)[name],
      dark: (t.color.dark as Record<string, string>)[name],
    })),
    shadows: Object.keys(t.shadow.light).map((name) => ({ name, utility: `shadow-hz-${name}` })),
    gradients: Object.keys(t.gradient.light).map((name) => ({ name, utility: `bg-hz-${name}` })),
    radius: t.radius, text: t.text, font: t.font, spacing: t.spacing, duration: t.duration, easing: t.easing,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const cssPath = resolve(root, "src/styles/tokens.css");
  const jsonPath = resolve(root, "src/tokens/tokens.json");
  mkdirSync(dirname(cssPath), { recursive: true });
  writeFileSync(cssPath, renderTokensCss(tokens));
  writeFileSync(jsonPath, JSON.stringify(renderTokensJson(tokens), null, 2) + "\n");
  console.log(`tokens: ${Object.keys(tokens.color.light).length} colours → ${cssPath}`);
}
```

Note: `--color-*: initial;` removes Tailwind's default palette so only `hz` colours exist (plus the `transparent`, `current`, `inherit`, `white`, `black` keywords).

- [ ] **Step 5: Run tests and generate**

Run: `npx vitest run tests/tokens && npm run tokens`
Expected: 5 tests PASS; prints `tokens: 82 colours → …/src/styles/tokens.css`.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat(tokens): OKLCH token source (v5 direction, tactile layer, HorizonUI syntax palettes)"
```

---

### Task 3: Stylesheets, fonts, CSS build, class check

**Files:**
- Create: `src/styles/index.css`, `src/styles/base.css`, `src/styles/motion.css`, `src/styles/utilities.css`, `src/styles/tactile.css`, `src/styles/safelist.css`, `scripts/build-fonts.mjs`
- Generated (commit): `src/styles/fonts.css`
- Create: `scripts/check-classes.tsx` (used from Task 6 onward once exports exist; written here)
- Test: `tests/styles/css.test.ts`

**Interfaces:**
- Consumes: `src/styles/tokens.css` (Task 2) — vars `--hz-shadow-*`, `--hz-dur-*`, `--hz-ease-*`, `--color-hz-*`
- Produces (utility and class names later tasks use):
  - Shadows: `shadow-hz-1`, `shadow-hz-2`, `shadow-hz-3`, `shadow-hz-4`, `shadow-hz-btn`, `shadow-hz-inset`, `shadow-hz-ai-glow`, `shadow-none`
  - AI: `bg-hz-ai` (gradient fill), `text-hz-ai` (gradient text), `border-hz-ai` (1px gradient ring, needs a background colour class for the inner fill via `--hz-ai-fill`), `hz-ai-shimmer` (animated gradient text sweep)
  - Focus: `hz-focus-ring` (2px ring in `--color-hz-focus-ring` with 1px offset, applied on `:focus-visible` and when `data-state-focus` attribute present)
  - Hairlines: `hz-hairline-b`, `hz-hairline-t`, `hz-hairline-r`, `hz-hairline-l` (inset 1px line via box-shadow, no layout shift)
  - Motion utilities: `hz-animate-fade-in`, `hz-animate-fade-out`, `hz-animate-pop-in`, `hz-animate-pop-out`, `hz-animate-slide-up`, `hz-animate-slide-down`, `hz-animate-collapse`, `hz-animate-expand`, `hz-animate-shimmer`, `hz-animate-pulse-dot`, `hz-animate-caret`, `hz-animate-skeleton`, `hz-animate-spin`, `hz-animate-indeterminate`, `hz-stream-tail`, `hz-transition` (colors/bg/border/shadow/opacity/transform at `--hz-dur-1` `--hz-ease-out`)
  - Overlay helper: `hz-overlay-motion` (pop-in on `[data-state=open]`, pop-out on `[data-state=closed]`, origin from `--radix-*-transform-origin`)
  - Root: `.hz-root` (font, 13px/18px base, `text-hz-fg`, antialiasing, `bg-hz-canvas`)
  - Scrollbars: `.hz-scrollbar` thin overlay scrollbar styling
  - Tactile: `bg-hz-key`, `bg-hz-tray`, `bg-hz-groove` (vertical separator), `bg-hz-groove-h` (horizontal), `shadow-hz-key`, `shadow-hz-key-down`, `shadow-hz-tray`, `shadow-hz-well`, `shadow-hz-hi`, `hz-key` (full keycap recipe incl. hover lift and press sink), `hz-tray`, `hz-well`, `hz-caps` (mono, uppercase, 0.12em tracking), `hz-live-dot` (pulsing live indicator)
  - Built file: `dist/horizon-ui.css`

- [ ] **Step 1: Write the failing test**

`tests/styles/css.test.ts`:
```ts
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

let css = "";
beforeAll(() => {
  execSync("npm run tokens && npm run fonts && npm run css", { stdio: "pipe" });
  css = readFileSync("dist/horizon-ui.css", "utf8");
}, 120_000);

const has = (sel: string) => new RegExp(`\\.${sel.replace(/[[\]:/.]/g, (m) => "\\\\" + m)}\\s*[{,:]`).test(css);

test("token colour utilities ship even when unused", () => {
  for (const c of ["bg-hz-surface", "text-hz-fg-muted", "border-hz-line", "bg-hz-accent-tint", "text-hz-syn-keyword", "bg-hz-cat-3"]) {
    expect(has(c), c).toBe(true);
  }
});

test("layout families ship", () => {
  for (const c of ["flex", "grid", "items-center", "justify-between", "gap-2", "p-4", "px-3", "w-full", "min-w-0", "truncate", "overflow-hidden", "relative", "absolute", "inset-0"]) {
    expect(has(c), c).toBe(true);
  }
});

test("hz custom utilities ship", () => {
  for (const c of ["shadow-hz-1", "shadow-hz-4", "shadow-hz-ai-glow", "bg-hz-ai", "text-hz-ai", "border-hz-ai", "hz-ai-shimmer", "hz-focus-ring", "hz-animate-pop-in", "hz-stream-tail", "rounded-hz-card", "text-hz-sm", "h-hz-control-md", "font-hz-mono",
    "bg-hz-key", "bg-hz-tray", "bg-hz-groove", "shadow-hz-key", "shadow-hz-key-down", "shadow-hz-tray", "shadow-hz-well", "hz-key", "hz-tray", "hz-well", "hz-caps", "hz-live-dot", "bg-hz-well", "bg-hz-ink", "text-hz-on-ink", "rounded-hz-tray", "h-hz-key"]) {
    expect(has(c), c).toBe(true);
  }
});

test("no default Tailwind palette colours", () => {
  expect(has("bg-red-500")).toBe(false);
  expect(has("text-blue-600")).toBe(false);
});

test("reduced motion rule and fonts are present", () => {
  expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
  expect(css).toContain('font-family: "Inter Variable"');
  expect(css).toContain('font-family: "JetBrains Mono Variable"');
});

test("dark block comes after the light theme values", () => {
  expect(css.indexOf('[data-hz-theme="dark"]')).toBeGreaterThan(css.indexOf("--color-hz-surface"));
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run tests/styles`
Expected: FAIL — `npm run fonts` script missing file / `src/styles/index.css` not found.

- [ ] **Step 3: Write the font builder**

`scripts/build-fonts.mjs`:
```js
import { readFileSync, writeFileSync } from "node:fs";

/* Latin variable subsets, embedded as data URIs so the stylesheet is self-contained
 * (the Claude Design bundle receives only styles.css's import closure). OFL 1.1. */
const faces = [
  { family: "Inter Variable", file: "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2", weight: "100 900" },
  { family: "JetBrains Mono Variable", file: "node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2", weight: "100 800" },
];

let out = "/* GENERATED by scripts/build-fonts.mjs — Inter and JetBrains Mono, SIL OFL 1.1 */\n";
for (const f of faces) {
  const b64 = readFileSync(f.file).toString("base64");
  out += `@font-face {\n  font-family: "${f.family}";\n  font-style: normal;\n  font-weight: ${f.weight};\n  font-display: swap;\n  src: url(data:font/woff2;base64,${b64}) format("woff2");\n}\n`;
}
writeFileSync("src/styles/fonts.css", out);
console.log(`fonts: ${faces.length} faces → src/styles/fonts.css`);
```

- [ ] **Step 4: Write the stylesheets**

`src/styles/index.css`:
```css
/* HorizonUI library stylesheet. source(none) disables automatic scanning so only
 * library sources and the explicit safelist produce utilities. */
@import "tailwindcss" source(none);
@import "./fonts.css";
@import "./tokens.css";
@import "./base.css";
@import "./motion.css";
@import "./utilities.css";
@import "./tactile.css";
@import "./safelist.css";

@source "../components";
@source "../icons";
@source "../lib";

@custom-variant dark (&:where([data-hz-theme="dark"], [data-hz-theme="dark"] *));
```

`src/styles/base.css`:
```css
@layer base {
  .hz-root {
    font-family: var(--font-hz-sans);
    font-size: var(--text-hz-base);
    line-height: var(--text-hz-base--line-height);
    color: var(--color-hz-fg);
    background-color: var(--color-hz-canvas);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    text-rendering: optimizeLegibility;
    font-feature-settings: "cv11" 1, "ss01" 1;
  }
  .hz-root *, .hz-root *::before, .hz-root *::after { box-sizing: border-box; border-color: var(--color-hz-line); }
  .hz-root ::selection { background-color: var(--color-hz-selection-text); }
  .hz-root code, .hz-root kbd, .hz-root pre, .hz-root samp { font-family: var(--font-hz-mono); }

  .hz-scrollbar { scrollbar-width: thin; scrollbar-color: color-mix(in oklch, var(--color-hz-fg) 22%, transparent) transparent; }
  .hz-scrollbar::-webkit-scrollbar { width: 10px; height: 10px; }
  .hz-scrollbar::-webkit-scrollbar-thumb {
    background-color: color-mix(in oklch, var(--color-hz-fg) 20%, transparent);
    border: 3px solid transparent; background-clip: content-box; border-radius: 999px;
  }
  .hz-scrollbar::-webkit-scrollbar-thumb:hover { background-color: color-mix(in oklch, var(--color-hz-fg) 34%, transparent); }
  .hz-scrollbar::-webkit-scrollbar-corner { background: transparent; }
}
```

`src/styles/motion.css`:
```css
@keyframes hz-fade-in { from { opacity: 0 } to { opacity: 1 } }
@keyframes hz-fade-out { from { opacity: 1 } to { opacity: 0 } }
@keyframes hz-pop-in { from { opacity: 0; transform: scale(0.96) translateY(-2px) } to { opacity: 1; transform: none } }
@keyframes hz-pop-out { from { opacity: 1; transform: none } to { opacity: 0; transform: scale(0.97) } }
@keyframes hz-slide-up { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: none } }
@keyframes hz-slide-down { from { opacity: 0; transform: translateY(-6px) } to { opacity: 1; transform: none } }
@keyframes hz-expand {
  from { height: 0; opacity: 0 }
  to { height: var(--radix-collapsible-content-height, var(--radix-accordion-content-height, auto)); opacity: 1 }
}
@keyframes hz-collapse {
  from { height: var(--radix-collapsible-content-height, var(--radix-accordion-content-height, auto)); opacity: 1 }
  to { height: 0; opacity: 0 }
}
@keyframes hz-shimmer { from { background-position: 150% 0 } to { background-position: -50% 0 } }
@keyframes hz-ai-shimmer { from { background-position: 200% 0 } to { background-position: -200% 0 } }
@keyframes hz-pulse-dot { 0%, 100% { opacity: 1; transform: scale(1) } 50% { opacity: 0.45; transform: scale(0.8) } }
@keyframes hz-caret { 0%, 45% { opacity: 1 } 50%, 95% { opacity: 0 } 100% { opacity: 1 } }
@keyframes hz-skeleton { from { background-position: 200% 0 } to { background-position: -200% 0 } }
@keyframes hz-spin { to { transform: rotate(360deg) } }
@keyframes hz-indeterminate { from { transform: translateX(-100%) } to { transform: translateX(250%) } }
@keyframes hz-ring-pulse { 0% { box-shadow: 0 0 0 0 color-mix(in oklch, currentColor 45%, transparent) } 100% { box-shadow: 0 0 0 6px transparent } }

@utility hz-transition {
  transition-property: color, background-color, border-color, box-shadow, opacity, transform, outline-color;
  transition-duration: var(--hz-dur-1);
  transition-timing-function: var(--hz-ease-out);
}
@utility hz-animate-fade-in { animation: hz-fade-in var(--hz-dur-2) var(--hz-ease-out) both; }
@utility hz-animate-fade-out { animation: hz-fade-out var(--hz-dur-1) var(--hz-ease-out) both; }
@utility hz-animate-pop-in { animation: hz-pop-in var(--hz-dur-2) var(--hz-ease-out) both; }
@utility hz-animate-pop-out { animation: hz-pop-out var(--hz-dur-1) var(--hz-ease-out) both; }
@utility hz-animate-slide-up { animation: hz-slide-up var(--hz-dur-3) var(--hz-ease-out) both; }
@utility hz-animate-slide-down { animation: hz-slide-down var(--hz-dur-3) var(--hz-ease-out) both; }
@utility hz-animate-expand { animation: hz-expand var(--hz-dur-3) var(--hz-ease-out) both; overflow: hidden; }
@utility hz-animate-collapse { animation: hz-collapse var(--hz-dur-2) var(--hz-ease-out) both; overflow: hidden; }
@utility hz-animate-pulse-dot { animation: hz-pulse-dot 1.4s ease-in-out infinite; }
@utility hz-animate-caret { animation: hz-caret 1.05s steps(1) infinite; }
@utility hz-animate-spin { animation: hz-spin 0.8s linear infinite; }
@utility hz-animate-indeterminate { animation: hz-indeterminate 1.3s var(--hz-ease-in-out) infinite; }
@utility hz-animate-ring-pulse { animation: hz-ring-pulse 1.6s var(--hz-ease-out) infinite; }
@utility hz-animate-shimmer {
  background-image: linear-gradient(90deg, transparent 0%, color-mix(in oklch, var(--color-hz-fg) 10%, transparent) 50%, transparent 100%);
  background-size: 200% 100%;
  animation: hz-shimmer 1.6s linear infinite;
}
@utility hz-animate-skeleton {
  background-image: linear-gradient(90deg, var(--color-hz-inset) 0%, color-mix(in oklch, var(--color-hz-fg) 7%, var(--color-hz-inset)) 50%, var(--color-hz-inset) 100%);
  background-size: 200% 100%;
  animation: hz-skeleton 1.8s ease-in-out infinite;
}
/* Busy text: a sweep of lighter ink across muted text. */
@utility hz-shimmer-text {
  color: transparent;
  background-image: linear-gradient(90deg, var(--color-hz-fg-subtle) 0%, var(--color-hz-fg-subtle) 40%, var(--color-hz-fg) 50%, var(--color-hz-fg-subtle) 60%, var(--color-hz-fg-subtle) 100%);
  background-size: 250% 100%;
  -webkit-background-clip: text; background-clip: text;
  animation: hz-ai-shimmer 2.2s linear infinite;
}
/* Streaming reveal: the newest characters fade in at the tail of the text. */
@utility hz-stream-tail {
  -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 3.5em), transparent);
  mask-image: linear-gradient(90deg, #000 calc(100% - 3.5em), transparent);
}
@utility hz-overlay-motion {
  transform-origin: var(--radix-popover-content-transform-origin, var(--radix-dropdown-menu-content-transform-origin, var(--radix-context-menu-content-transform-origin, var(--radix-tooltip-content-transform-origin, var(--radix-select-content-transform-origin, var(--radix-hover-card-content-transform-origin, center))))));
  &[data-state="open"], &[data-state="delayed-open"], &[data-state="instant-open"] { animation: hz-pop-in var(--hz-dur-2) var(--hz-ease-out) both; }
  &[data-state="closed"] { animation: hz-pop-out var(--hz-dur-1) var(--hz-ease-out) both; }
}
@utility hz-collapsible-motion {
  overflow: hidden;
  &[data-state="open"] { animation: hz-expand var(--hz-dur-3) var(--hz-ease-out) both; }
  &[data-state="closed"] { animation: hz-collapse var(--hz-dur-2) var(--hz-ease-out) both; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 1ms !important; animation-iteration-count: 1 !important;
    transition-duration: 1ms !important; scroll-behavior: auto !important;
  }
}
[data-hz-reduced-motion="true"], [data-hz-reduced-motion="true"] * {
  animation-duration: 1ms !important; animation-iteration-count: 1 !important; transition-duration: 1ms !important;
}
```

`src/styles/utilities.css`:
```css
@utility shadow-hz-1 { box-shadow: var(--hz-shadow-1); }
@utility shadow-hz-2 { box-shadow: var(--hz-shadow-2); }
@utility shadow-hz-3 { box-shadow: var(--hz-shadow-3); }
@utility shadow-hz-4 { box-shadow: var(--hz-shadow-4); }
@utility shadow-hz-btn { box-shadow: var(--hz-shadow-btn); }
@utility shadow-hz-inset { box-shadow: var(--hz-shadow-inset); }
@utility shadow-hz-ai-glow { box-shadow: var(--hz-shadow-ai-glow); }
@utility shadow-hz-hi { box-shadow: var(--hz-shadow-hi); }
@utility shadow-hz-key { box-shadow: var(--hz-shadow-key); }
@utility shadow-hz-key-down { box-shadow: var(--hz-shadow-key-down); }
@utility shadow-hz-tray { box-shadow: var(--hz-shadow-tray); }
@utility shadow-hz-well { box-shadow: var(--hz-shadow-well); }

@utility bg-hz-ai {
  background-image: linear-gradient(110deg, var(--color-hz-ai-1), var(--color-hz-ai-2) 55%, var(--color-hz-ai-3));
}
@utility text-hz-ai {
  color: transparent;
  background-image: linear-gradient(110deg, var(--color-hz-ai-1), var(--color-hz-ai-2) 55%, var(--color-hz-ai-3));
  -webkit-background-clip: text; background-clip: text;
}
/* 1px gradient ring; inner fill from --hz-ai-fill (defaults to surface). */
@utility border-hz-ai {
  border: 1px solid transparent;
  background:
    linear-gradient(var(--hz-ai-fill, var(--color-hz-surface)), var(--hz-ai-fill, var(--color-hz-surface))) padding-box,
    linear-gradient(110deg, var(--color-hz-ai-1), var(--color-hz-ai-2) 55%, var(--color-hz-ai-3)) border-box;
}
@utility hz-ai-shimmer {
  color: transparent;
  background-image: linear-gradient(90deg, var(--color-hz-fg-subtle) 0%, var(--color-hz-ai-1) 35%, var(--color-hz-ai-2) 50%, var(--color-hz-ai-3) 65%, var(--color-hz-fg-subtle) 100%);
  background-size: 300% 100%;
  -webkit-background-clip: text; background-clip: text;
  animation: hz-ai-shimmer 2.4s linear infinite;
}
@utility hz-focus-ring {
  outline: 2px solid transparent;
  outline-offset: 1px;
  &:focus-visible, &[data-hz-focused] { outline-color: var(--color-hz-focus-ring); }
}
@utility hz-hairline-b { box-shadow: inset 0 -1px 0 var(--color-hz-line); }
@utility hz-hairline-t { box-shadow: inset 0 1px 0 var(--color-hz-line); }
@utility hz-hairline-r { box-shadow: inset -1px 0 0 var(--color-hz-line); }
@utility hz-hairline-l { box-shadow: inset 1px 0 0 var(--color-hz-line); }
@utility hz-tabular { font-variant-numeric: tabular-nums; }
@utility hz-grid-bg {
  background-image: radial-gradient(color-mix(in oklch, var(--color-hz-line-strong) 80%, transparent) 1px, transparent 1px);
  background-size: 16px 16px;
}
```

`src/styles/tactile.css`:
```css
/* Tactile layer: keycaps, trays, wells, grooves, mono caps (visual reference: sketch/v5.html). */
@utility bg-hz-key { background-image: var(--hz-gradient-key); }
@utility bg-hz-tray { background-image: var(--hz-gradient-tray); }
@utility bg-hz-groove { background-image: var(--hz-gradient-groove); }
@utility bg-hz-groove-h { background-image: var(--hz-gradient-groove-h); }
@utility bg-hz-key-down { background-color: var(--color-hz-key-down); background-image: none; }
@utility hz-key {
  background-image: var(--hz-gradient-key);
  box-shadow: var(--hz-shadow-key);
  transition: transform var(--hz-dur-press) var(--hz-ease-out), box-shadow var(--hz-dur-1) var(--hz-ease-out), background var(--hz-dur-1);
  &:hover:not(:disabled):not([data-pressed]) { transform: translateY(-1px); }
  &:active:not(:disabled), &[data-pressed] { transform: translateY(1px); background-image: none; background-color: var(--color-hz-key-down); box-shadow: var(--hz-shadow-key-down); }
}
@utility hz-tray { background-image: var(--hz-gradient-tray); box-shadow: var(--hz-shadow-tray); }
@utility hz-well { background-color: var(--color-hz-well); box-shadow: var(--hz-shadow-well); }
@utility hz-caps { font-family: var(--font-hz-mono); text-transform: uppercase; letter-spacing: 0.12em; font-weight: 500; }
@keyframes hz-live { 0%, 100% { opacity: 1; transform: scale(1) } 50% { opacity: .5; transform: scale(.8) } }
@utility hz-live-dot {
  width: 7px; height: 7px; border-radius: 999px; background-color: var(--color-hz-live);
  box-shadow: 0 0 0 2px color-mix(in oklch, var(--color-hz-live) 25%, transparent), 0 0 8px color-mix(in oklch, var(--color-hz-live) 60%, transparent);
  animation: hz-live 2s ease-in-out infinite;
}
```

`src/styles/safelist.css`:
```css
/* Force-ship the full token surface and the common layout families so consumers
 * and the Claude Design agent never write a class that compiles to nothing. */
@source inline("{bg,text,border,border-t,border-b,border-l,border-r,ring,outline,fill,stroke,decoration,divide,placeholder,caret,accent}-hz-{canvas,panel,surface,raised,overlay,inset,field,fg,fg-muted,fg-subtle,fg-disabled,fg-on-accent,ink,on-ink,line,line-strong,line-soft,hover,hover-2,pressed,selected,selected-inactive,focus-ring,key-top,key-bot,key-ring,key-down,tray-top,tray-bot,well,live,accent,accent-hover,accent-tint,accent-fg,success,success-tint,success-fg,warning,warning-tint,warning-fg,danger,danger-tint,danger-fg,info,info-tint,info-fg,cat-1,cat-2,cat-3,cat-4,cat-5,cat-6,cat-7,cat-8,syn-keyword,syn-string,syn-number,syn-comment,syn-doc,syn-function,syn-type,syn-constant,syn-field,syn-annotation,syn-operator,syn-tag,ai-1,ai-2,ai-3,vcs-added,vcs-modified,vcs-deleted,vcs-conflict,tooltip,tooltip-fg,caret-row,selection-text,scrim}");
@source inline("{,hover:,focus-visible:,dark:}bg-hz-{hover,pressed,selected,accent,accent-hover,surface,raised}");
@source inline("{bg,text,border}-{transparent,current,inherit,white,black}");
@source inline("rounded{,-hz-chip,-hz-control,-hz-field,-hz-key,-hz-card,-hz-tray,-hz-window,-full,-none,-t-hz-card,-b-hz-card,-t-hz-window,-b-hz-window}");
@source inline("text-hz-{xs,sm,base,md,lg,xl,2xl}");
@source inline("font-hz-{sans,mono}");
@source inline("font-{normal,medium,semibold,bold}");
@source inline("{h,min-h,w,min-w,size}-hz-{control-sm,control-md,control-lg,field,key-sm,key,row,list-row,palette-row}");
@source inline("{flex,inline-flex,grid,inline-grid,block,inline-block,inline,hidden,contents}");
@source inline("flex-{row,col,row-reverse,col-reverse,wrap,nowrap,1,auto,none,initial}");
@source inline("{grow,grow-0,shrink,shrink-0}");
@source inline("grid-cols-{1,2,3,4,5,6,8,12}");
@source inline("{col,row}-span-{1,2,3,4,full}");
@source inline("{items,self}-{start,end,center,baseline,stretch}");
@source inline("{justify,content}-{start,end,center,between,around,evenly}");
@source inline("{place-items,place-content}-{start,end,center,stretch}");
@source inline("{gap,gap-x,gap-y,space-x,space-y,p,px,py,pt,pr,pb,pl,m,mx,my,mt,mr,mb,ml}-{0,px,0.5,1,1.5,2,2.5,3,3.5,4,5,6,7,8,10,12,14,16,20,24}");
@source inline("{m,mx,my,mt,mr,mb,ml}-auto");
@source inline("{w,h,size}-{0,px,0.5,1,1.5,2,2.5,3,3.5,4,5,6,7,8,9,10,11,12,14,16,20,24,28,32,40,48,56,64,72,80,96}");
@source inline("{w,h}-{full,screen,fit,min,max,auto}");
@source inline("{min-w,min-h,max-w,max-h}-{0,full,screen,fit,min,max,none}");
@source inline("max-w-{xs,sm,md,lg,xl,2xl,3xl,4xl,5xl,6xl,7xl,prose}");
@source inline("{static,relative,absolute,fixed,sticky}");
@source inline("{inset,inset-x,inset-y,top,right,bottom,left}-{0,1,2,3,4,auto,full}");
@source inline("z-{0,10,20,30,40,50}");
@source inline("{overflow,overflow-x,overflow-y}-{auto,hidden,visible,scroll,clip}");
@source inline("{truncate,text-ellipsis,text-clip,whitespace-nowrap,whitespace-pre,whitespace-pre-wrap,break-words,break-all}");
@source inline("text-{left,center,right}");
@source inline("{uppercase,lowercase,capitalize,normal-case,italic,not-italic,underline,no-underline,line-through}");
@source inline("tracking-{tight,normal,wide}");
@source inline("leading-{none,tight,snug,normal}");
@source inline("opacity-{0,40,50,60,70,80,100}");
@source inline("{border,border-t,border-b,border-l,border-r,border-x,border-y}{,-0,-2}");
@source inline("border-{solid,dashed,none}");
@source inline("{cursor-pointer,cursor-default,cursor-text,cursor-not-allowed,select-none,select-text,pointer-events-none,pointer-events-auto}");
@source inline("{shadow-none,outline-none,sr-only,not-sr-only,isolate,aspect-square,aspect-video,object-cover,object-contain}");
@source inline("{hz-transition,hz-focus-ring,hz-hairline-b,hz-hairline-t,hz-hairline-r,hz-hairline-l,hz-tabular,hz-grid-bg,hz-scrollbar,hz-shimmer-text,hz-ai-shimmer,hz-stream-tail,hz-overlay-motion,hz-collapsible-motion}");
@source inline("hz-animate-{fade-in,fade-out,pop-in,pop-out,slide-up,slide-down,expand,collapse,shimmer,pulse-dot,caret,skeleton,spin,indeterminate,ring-pulse}");
@source inline("shadow-hz-{1,2,3,4,btn,inset,hi,key,key-down,tray,well,ai-glow}");
@source inline("{bg-hz-key,bg-hz-tray,bg-hz-groove,bg-hz-groove-h,bg-hz-key-down,hz-key,hz-tray,hz-well,hz-caps,hz-live-dot}");
@source inline("{bg,text,border}-hz-ai");
```

- [ ] **Step 5: Run tests**

Run: `npx vitest run tests/styles`
Expected: 6 tests PASS. If `has(...)` fails for a layout class, the matching `@source inline` line has a typo — fix it there.

- [ ] **Step 6: Write the class-check script (used from Task 6)**

`scripts/check-classes.tsx`:
```tsx
/* Renders every component export (and every playground section when --playground)
 * to static HTML and asserts each class token has a rule in dist/horizon-ui.css.
 * A class that compiles to nothing looks exactly like one that works. */
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import * as HZ from "../src/index";

const css = readFileSync("dist/horizon-ui.css", "utf8");
const escape = (c: string) => c.replace(/[^a-zA-Z0-9_-]/g, (m) => "\\" + m);
const known = new Set<string>();
const exists = (c: string) => {
  if (known.has(c)) return true;
  const ok = css.includes("." + escape(c));
  if (ok) known.add(c);
  return ok;
};

// Classes that are markers for JS/tests, not styling. Keep this list tiny.
const MARKERS = new Set(["hz-root"]);
const isComponent = (k: string, v: unknown) =>
  /^[A-Z]/.test(k) && (typeof v === "function" || (typeof v === "object" && v !== null && "$$typeof" in (v as object)));

const missing = new Map<string, Set<string>>();
const Provider = (HZ as any).HorizonProvider;
for (const [name, C] of Object.entries(HZ)) {
  if (!isComponent(name, C) || name === "HorizonProvider") continue;
  const Comp = C as React.ComponentType<any>;
  let html = "";
  try {
    html = renderToStaticMarkup(<Provider><Comp /></Provider>);
  } catch (e) {
    console.error(`✗ ${name} threw during render: ${(e as Error).message}`);
    process.exitCode = 1;
    continue;
  }
  for (const m of html.matchAll(/class="([^"]*)"/g)) {
    for (const c of m[1].split(/\s+/).filter(Boolean)) {
      if (MARKERS.has(c) || exists(c)) continue;
      if (!missing.has(c)) missing.set(c, new Set());
      missing.get(c)!.add(name);
    }
  }
}

if (missing.size) {
  console.error(`✗ ${missing.size} class(es) have no CSS rule:`);
  for (const [c, where] of missing) console.error(`  ${c}  ← ${[...where].join(", ")}`);
  process.exit(1);
}
console.log(`✓ every rendered class resolves (${known.size} distinct)`);
```

It cannot run until `src/index.ts` exists (Task 4). Do not run it yet.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat(styles): tailwind v4 stylesheet, motion, AI and elevation utilities, safelist, fonts"
```

---

### Task 4: HorizonProvider, foundations components, barrel, smoke test

**Files:**
- Create: `src/components/foundations/HorizonProvider.tsx`, `Stack.tsx`, `Inline.tsx`, `Divider.tsx`, `Groove.tsx`, `Tray.tsx`, `ScrollArea.tsx`, `SplitPane.tsx`, `Kbd.tsx`, `VisuallyHidden.tsx`, `Portal.tsx`
- Create: `src/index.ts`, `tests/expected-exports.ts`, `tests/smoke.test.tsx`
- Test: `tests/foundations/HorizonProvider.test.tsx`, `tests/foundations/SplitPane.test.tsx`

**Interfaces:**
- Consumes: `cn`, `Theme`, `Density`, `useControllable` (Task 1); `.hz-root`, `hz-scrollbar`, token utilities (Task 3)
- Produces:

```ts
export interface HorizonProviderProps {
  theme?: Theme;                 // default "light"
  density?: Density;             // default "comfortable"
  reducedMotion?: boolean;       // forces data-hz-reduced-motion="true"
  asChild?: false;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}
// Renders <div class="hz-root ..." data-hz-theme data-hz-density [data-hz-reduced-motion]>; nestable.
// Also renders a Radix Tooltip.Provider (delayDuration 400) around children.
export function HorizonProvider(p: HorizonProviderProps): JSX.Element;
export function useHorizon(): { theme: Theme; density: Density; reducedMotion: boolean };

export interface StackProps extends React.HTMLAttributes<HTMLDivElement> {
  gap?: 0 | 1 | 2 | 3 | 4 | 6 | 8;  // maps to gap-0..gap-8 via literal Record; default 2
  align?: "start" | "center" | "end" | "stretch"; // default "stretch"
  ref?: React.Ref<HTMLDivElement>;
}
export function Stack(p: StackProps): JSX.Element;   // flex-col
export interface InlineProps extends StackProps {
  justify?: "start" | "center" | "end" | "between"; // default "start"
  wrap?: boolean;
}
export function Inline(p: InlineProps): JSX.Element; // flex-row, align default "center"

export interface DividerProps { orientation?: "horizontal" | "vertical"; label?: React.ReactNode; className?: string }
export function Divider(p: DividerProps): JSX.Element;

export interface ScrollAreaProps { className?: string; viewportClassName?: string; children?: React.ReactNode; maxHeight?: number | string }
export function ScrollArea(p: ScrollAreaProps): JSX.Element;  // Radix ScrollArea, thin overlay thumb, fades in on hover

export interface SplitPaneProps {
  orientation?: "horizontal" | "vertical";   // default "horizontal" (side by side)
  defaultSize?: number;                      // first pane size in px; default 280
  size?: number; onSizeChange?: (px: number) => void;
  min?: number; max?: number;                // default 160 / 640
  first?: React.ReactNode; second?: React.ReactNode;
  className?: string;
}
export function SplitPane(p: SplitPaneProps): JSX.Element;   // 1px divider, 6px hit area, accent line while dragging, arrow keys ±16px on the handle (role="separator", aria-valuenow)

export interface KbdProps { keys?: string[]; size?: "sm" | "md"; className?: string } // default ["⌘","K"], "sm"
export function Kbd(p: KbdProps): JSX.Element; // each key a keycap: bg-hz-key shadow-hz-key, font-hz-mono, sm 18px / md 26px tall, rounded 5px / 7px

export interface GrooveProps { orientation?: "vertical" | "horizontal"; className?: string } // default "vertical"
export function Groove(p: GrooveProps): JSX.Element; // engraved separator: vertical 2×24px bg-hz-groove rounded, horizontal full-width 2px bg-hz-groove-h; role="separator"

export interface TrayProps extends React.HTMLAttributes<HTMLDivElement> { padding?: "sm" | "md"; radius?: "key" | "tray"; ref?: React.Ref<HTMLDivElement> }
export function Tray(p: TrayProps): JSX.Element; // hz-tray; radius "tray" → rounded-hz-tray (default), "key" → rounded-hz-card; padding sm p-1.5 / md p-2; inline-flex items-center gap-2; default children: three 40px placeholder spans styled `hz-key rounded-hz-key size-hz-key` (Task 8's `Key` replaces them in the playground)

export function VisuallyHidden(p: { children?: React.ReactNode }): JSX.Element; // sr-only span
export function Portal(p: { children?: React.ReactNode; container?: HTMLElement | null }): JSX.Element; // Radix Portal; re-wraps children in the nearest theme so portalled overlays keep theme
```

Visual contract:
- `HorizonProvider`: `hz-root`; `data-hz-theme` sets tokens; background `bg-hz-canvas` only when `className` doesn't override (tests check class `hz-root` + data attributes).
- `Divider`: `bg-hz-line`, 1px; with `label`, the line splits around `text-hz-xs text-hz-fg-subtle uppercase tracking-wide` text.
- `Kbd`: keycaps (`bg-hz-key shadow-hz-key text-hz-xs font-hz-mono text-hz-fg-muted`), keys separated by 2px.
- `Tray` is the container for toolbars, action bars and palettes; `Groove` separates groups inside it (see `sketch/v5.html` "Tactile toolbar").
- `Portal`: must preserve theme: read `useHorizon()` and wrap portalled children in `<div data-hz-theme={theme} data-hz-density={density} className="hz-root contents">`. (The `contents` display keeps layout unaffected.)

- [ ] **Step 1: Write failing tests**

`tests/expected-exports.ts`:
```ts
/* Each wave appends its component names. The smoke test asserts every name is exported. */
export const expected: string[] = [
  "HorizonProvider", "Stack", "Inline", "Divider", "Groove", "Tray", "ScrollArea", "SplitPane", "Kbd", "VisuallyHidden", "Portal",
];
```

`tests/smoke.test.tsx`:
```tsx
import { renderToString } from "react-dom/server";
import * as HZ from "../src/index";
import { expected } from "./expected-exports";

const isComponent = (k: string, v: unknown) =>
  /^[A-Z]/.test(k) && (typeof v === "function" || (typeof v === "object" && v !== null && "$$typeof" in (v as object)));
const components = Object.entries(HZ).filter(([k, v]) => isComponent(k, v)) as [string, React.ComponentType<any>][];

test.each(expected)("%s is exported", (name) => {
  expect(HZ).toHaveProperty(name);
});

test.each(components)("%s renders with zero props, light and dark", (_name, C) => {
  for (const theme of ["light", "dark"] as const) {
    const html = renderToString(<HZ.HorizonProvider theme={theme}><C /></HZ.HorizonProvider>);
    expect(html.length).toBeGreaterThan(40);
    expect(html).not.toMatch(/undefined|NaN|\[object Object\]/);
  }
});
```

`tests/foundations/HorizonProvider.test.tsx`:
```tsx
import { render, screen } from "@testing-library/react";
import { HorizonProvider, useHorizon } from "../../src";

function Probe() { const h = useHorizon(); return <span>{h.theme}/{h.density}/{String(h.reducedMotion)}</span>; }

test("sets theme and density attributes and exposes them via useHorizon", () => {
  const { container } = render(<HorizonProvider theme="dark" density="compact" reducedMotion><Probe /></HorizonProvider>);
  const root = container.firstElementChild as HTMLElement;
  expect(root.className).toContain("hz-root");
  expect(root.dataset.hzTheme).toBe("dark");
  expect(root.dataset.hzDensity).toBe("compact");
  expect(root.dataset.hzReducedMotion).toBe("true");
  expect(screen.getByText("dark/compact/true")).toBeTruthy();
});

test("nested providers override per subtree", () => {
  render(<HorizonProvider theme="light"><HorizonProvider theme="dark"><Probe /></HorizonProvider></HorizonProvider>);
  expect(screen.getByText(/^dark\//)).toBeTruthy();
});
```

`tests/foundations/SplitPane.test.tsx`:
```tsx
import { render, screen, fireEvent } from "@testing-library/react";
import { SplitPane } from "../../src";

test("keyboard resizes within min/max and reports size", () => {
  const onSizeChange = vi.fn();
  render(<SplitPane defaultSize={200} min={160} max={240} onSizeChange={onSizeChange} first="A" second="B" />);
  const handle = screen.getByRole("separator");
  expect(handle.getAttribute("aria-valuenow")).toBe("200");
  fireEvent.keyDown(handle, { key: "ArrowRight" });
  expect(onSizeChange).toHaveBeenLastCalledWith(216);
  fireEvent.keyDown(handle, { key: "ArrowRight" });
  fireEvent.keyDown(handle, { key: "ArrowRight" });
  expect(onSizeChange).toHaveBeenLastCalledWith(240);
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run tests/smoke.test.tsx tests/foundations`
Expected: FAIL — `src/index` missing.

- [ ] **Step 3: Implement the foundations components per the Interfaces and Visual contract above**

`HorizonProvider` must use a React context (`HorizonContext`) holding `{ theme, density, reducedMotion }`; `useHorizon()` reads it with defaults `{ theme: "light", density: "comfortable", reducedMotion: false }`. Tooltip provider: `import { Tooltip } from "radix-ui"; <Tooltip.Provider delayDuration={400} skipDelayDuration={200}>`.

`SplitPane`: state via `useControllable({ value: size, defaultValue: defaultSize ?? 280, onChange: onSizeChange })`; clamp to `[min, max]`; pointer drag uses `onPointerDown` + `setPointerCapture` on the handle and `onPointerMove` computing delta from the start position; keyboard: ArrowRight/ArrowDown +16, ArrowLeft/ArrowUp −16, Home → min, End → max.

`src/index.ts` (append-only; each later task adds its own export block under a group comment):
```ts
export { cn } from "./lib/cn";
export type { ControlState, ControlSize, Tone, Density, Theme } from "./lib/types";
export { useControllable } from "./lib/useControllable";
export { useStream } from "./lib/useStream";
export { useReducedMotion } from "./lib/useReducedMotion";

// foundations
export { HorizonProvider, useHorizon } from "./components/foundations/HorizonProvider";
export type { HorizonProviderProps } from "./components/foundations/HorizonProvider";
export { Stack, Inline } from "./components/foundations/Stack";
export type { StackProps, InlineProps } from "./components/foundations/Stack";
export { Divider } from "./components/foundations/Divider";
export { Groove } from "./components/foundations/Groove";
export type { GrooveProps } from "./components/foundations/Groove";
export { Tray } from "./components/foundations/Tray";
export type { TrayProps } from "./components/foundations/Tray";
export { ScrollArea } from "./components/foundations/ScrollArea";
export { SplitPane } from "./components/foundations/SplitPane";
export type { SplitPaneProps } from "./components/foundations/SplitPane";
export { Kbd } from "./components/foundations/Kbd";
export { VisuallyHidden } from "./components/foundations/VisuallyHidden";
export { Portal } from "./components/foundations/Portal";
```

(`Inline` lives in `Stack.tsx` next to `Stack`; delete the separate `Inline.tsx` from the file list if created.)

- [ ] **Step 4: Run tests, CSS build and class check**

Run: `npx vitest run && npm run css && npm run check`
Expected: all tests PASS; `✓ every rendered class resolves (N distinct)`.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(foundations): HorizonProvider, layout helpers, SplitPane, smoke test"
```

---

### Task 5: Icons (Lucide re-exports) and monogram file badges

**Files:**
- Create: `src/icons/Icon.tsx`, `src/icons/index.ts`, `src/icons/fileTypes.tsx`
- Modify: `src/index.ts` (add icons block), `THIRD_PARTY_NOTICES.md` (Lucide entry already present from Task 1 — verify)
- Test: `tests/icons/icons.test.tsx`

**Interfaces:**
- Consumes: `lucide-react` (installed in Task 1)
- Produces:

```ts
export interface IconProps extends Omit<React.SVGProps<SVGSVGElement>, "children" | "ref"> { size?: number; strokeWidth?: number } // defaults 16, 1.6
export function wrapIcon(name: string, Lucide: import("lucide-react").LucideIcon): React.FC<IconProps>;
// Icons namespace (src/icons/index.ts, re-exported as `export * as Icons`). HorizonUI names → Lucide components:
// Navigation/structure: ChevronRight, ChevronDown, ChevronUp, ChevronLeft, ChevronsUpDown, ArrowRight, ArrowLeft, ArrowUp, ArrowDown, ArrowUpRight, Menu, PanelLeft, PanelRight, PanelBottom, Layout(layout-dashboard), Grid(layout-grid), List, Tree(list-tree), FolderTree
// Actions: Plus, Minus, Close(x), Check, Search, Filter(list-filter), SortAsc(arrow-up-narrow-wide), SortDesc(arrow-down-wide-narrow), Refresh(rotate-cw), Undo(undo-2), Redo(redo-2), Copy, CopyPlus, Clipboard, Cut(scissors), Trash(trash-2), Edit(pencil), PenLine, Save, Download, Upload, Share, Link, ExternalLink, MoreHorizontal(ellipsis), MoreVertical(ellipsis-vertical), Settings, Sliders(sliders-horizontal), Pin, PinOff, Eye, EyeOff, Lock, Unlock(lock-open), Maximize(maximize-2), Minimize(minimize-2), Expand(chevrons-up-down), Collapse(chevrons-down-up), Locate(locate-fixed), Drag(grip-vertical), Scan, ZoomIn, ZoomOut, Pointer(mouse-pointer-2), Type, StickyNote, Image
// Run/debug: Play, Pause, Stop(square), Debug(bug), Rerun(rotate-ccw), StepOver(redo-dot), StepInto(arrow-down-to-dot), StepOut(arrow-up-from-dot), Breakpoint(circle-dot), Terminal(square-terminal), Build(hammer), Rocket, Test(flask-conical), Coverage(shield-check), Profiler(activity)
// Files/VCS: File, FileText, FileCode(file-code-2), Folder, FolderOpen, Package, GitBranch, GitCommit(git-commit-horizontal), GitMerge, GitPullRequest, Diff(diff), History, Database, Table(table-2), Server, Cloud, Globe, Api(webhook), Key(key-round)
// Status: Info, Warning(triangle-alert), Error(circle-alert), Success(circle-check), Help(circle-help), Bell, BellOff, Circle, Clock, Loader(loader-circle), Ban, Shield, ShieldCheck, Flag, Star, Bookmark, Tag, Inbox, Synced(refresh-cw), Offline(cloud-off)
// People/comm: User, Users, Bot, Chat(message-square), Send, Mic, Paperclip, At(at-sign), Hash, Slash(slash-square), Command, Keyboard, Mail
// AI: Sparkle, Sparkles, Wand(wand-sparkles), Brain, Lightbulb, Zap, Agent(bot-message-square), Tool(wrench), Plug, Cpu, Token(coins), Context(layers), Thinking(brain-circuit)
// Misc: Sun, Moon, Monitor, Palette, Chart(chart-line), BarChart(chart-column), PieChart(chart-pie), Layers, Box, Puzzle, Target, Compass, Calendar, Home(house), LogOut, WindowMinimize(minus), WindowMaximize(square), WindowClose(x), Group, Ungroup, TextCursor(text-cursor-input)

export type FileKind = "folder" | "folder-open" | "module" | "source-folder" | "test-folder" | "resources"
  | "ts" | "tsx" | "js" | "jsx" | "json" | "css" | "html" | "md" | "kotlin" | "java" | "go" | "rust" | "python"
  | "swift" | "yaml" | "toml" | "xml" | "sql" | "shell" | "docker" | "git" | "lock" | "image" | "env" | "gradle" | "file";
export interface FileIconProps { kind?: FileKind; size?: number; className?: string } // default "file", 16
export function FileIcon(p: FileIconProps): JSX.Element;
export function fileKindFromName(filename: string): FileKind;
```

Visual contract:
- Every `Icons.*` renders the Lucide glyph at `size` 16, `strokeWidth` 1.6, `currentColor`, `aria-hidden` unless `aria-label` is passed (then `role="img"`).
- `FileIcon`: folders and structural kinds use Lucide folder glyphs tinted (`text-hz-fg-subtle`; source-folder `text-hz-cat-1`, test-folder `text-hz-cat-6`, resources `text-hz-cat-5`, module Lucide `box` in `text-hz-cat-1`). Language/file kinds render a **monogram badge**: a 15×15 rounded (4px) square filled with the kind's categorical colour, white 7px bold letters, inset top highlight (`shadow-hz-hi`). Monograms: ts "TS", tsx "TX", js "JS", jsx "JX", json "{}", css "CS", html "<>", md "MD", kotlin "KT", java "JV", go "GO", rust "RS", python "PY", swift "SW", yaml "YM", toml "TM", xml "XM", sql "SQ", shell "SH", docker "DK", git "GT", lock "LK", image Lucide `image` glyph, env "EV", gradle "GR", file Lucide `file` glyph. Colours (literal map): ts/tsx/js/jsx cat-1; kotlin/swift cat-2; html/css cat-3; java/rust cat-4; json/yaml/toml/env cat-5; go/python/gradle/shell cat-6; xml/sql/docker cat-7; md/lock/git cat-8.
- No logo shapes of any language, product or company.

- [ ] **Step 1: Write failing test**

`tests/icons/icons.test.tsx`:
```tsx
import { render } from "@testing-library/react";
import { Icons, FileIcon, fileKindFromName } from "../../src";

test("icons render 16px currentColor svgs with stroke 1.6", () => {
  const names = Object.keys(Icons);
  expect(names.length).toBeGreaterThanOrEqual(150);
  for (const n of names) {
    const I = (Icons as Record<string, React.FC<any>>)[n];
    const { container, unmount } = render(<I />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("width"), n).toBe("16");
    expect(svg.getAttribute("stroke"), n).toBe("currentColor");
    expect(svg.getAttribute("stroke-width"), n).toBe("1.6");
    unmount();
  }
});

test("size prop and aria-label", () => {
  const { container } = render(<Icons.Search size={20} aria-label="Search" />);
  const svg = container.querySelector("svg")!;
  expect(svg.getAttribute("width")).toBe("20");
  expect(svg.getAttribute("role")).toBe("img");
});

test("fileKindFromName maps extensions and special names", () => {
  expect(fileKindFromName("InvoiceService.kt")).toBe("kotlin");
  expect(fileKindFromName("App.tsx")).toBe("tsx");
  expect(fileKindFromName("Dockerfile")).toBe("docker");
  expect(fileKindFromName("package-lock.json")).toBe("lock");
  expect(fileKindFromName(".gitignore")).toBe("git");
  expect(fileKindFromName("notes")).toBe("file");
});

test("FileIcon renders a monogram badge with its colour", () => {
  const { container } = render(<FileIcon kind="kotlin" />);
  expect(container.textContent).toBe("KT");
  expect(container.innerHTML).toContain("bg-hz-cat-2");
});
```

- [ ] **Step 2: Run to verify failure** — `npx vitest run tests/icons` → FAIL (`Icons` not exported).

- [ ] **Step 3: Implement**

`src/icons/Icon.tsx`:
```tsx
import type { SVGProps } from "react";
import type { LucideIcon } from "lucide-react";

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "children" | "ref"> { size?: number; strokeWidth?: number }

/** Wraps a Lucide icon with HorizonUI defaults so apps depend on HorizonUI names. */
export function wrapIcon(name: string, Lucide: LucideIcon) {
  function Icon({ size = 16, strokeWidth = 1.6, ...rest }: IconProps) {
    const labelled = rest["aria-label"] !== undefined;
    return (
      <Lucide
        size={size}
        strokeWidth={strokeWidth}
        absoluteStrokeWidth={false}
        aria-hidden={labelled ? undefined : true}
        role={labelled ? "img" : undefined}
        focusable="false"
        {...(rest as object)}
      />
    );
  }
  Icon.displayName = `Icons.${name}`;
  return Icon;
}
```

`src/icons/index.ts`: one line per name, e.g.
```ts
import * as L from "lucide-react";
import { wrapIcon } from "./Icon";

export const ChevronRight = wrapIcon("ChevronRight", L.ChevronRight);
export const Close = wrapIcon("Close", L.X);
export const Filter = wrapIcon("Filter", L.ListFilter);
// …every name in the Interfaces list, mapped to the Lucide component named in parentheses (PascalCase of the kebab name), or the same name when none is given.
```
Use named imports (`import { ChevronRight, X, … } from "lucide-react"`) rather than `import * as L` so esbuild tree-shakes to only the icons HorizonUI exports.

`src/icons/fileTypes.tsx`: `FileKind`, `fileKindFromName`, literal maps `MONO: Partial<Record<FileKind, string>>`, `COLOR: Record<FileKind, string>` (`bg-hz-cat-N` for badges, `text-hz-…` for glyph kinds), and `FileIcon`.

Add to `src/index.ts`:
```ts
// icons
export * as Icons from "./icons/index";
export { wrapIcon } from "./icons/Icon";
export type { IconProps } from "./icons/Icon";
export { FileIcon, fileKindFromName } from "./icons/fileTypes";
export type { FileKind, FileIconProps } from "./icons/fileTypes";
```

Append `"FileIcon"` to `tests/expected-exports.ts`.

- [ ] **Step 4: Run tests and class check**

Run: `npx vitest run && npm run css && npm run check`
Expected: PASS; class check clean.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(icons): Lucide re-exports under HorizonUI names, monogram file badges"
```

---

### Task 6: Playground, JS/type build, screenshot pipeline

**Files:**
- Create: `playground/index.html`, `playground/vite.config.ts`, `playground/src/main.tsx`, `playground/src/App.tsx`, `playground/src/sections/registry.ts`, `playground/src/sections/foundations.tsx`, `playground/src/Section.tsx`
- Create: `scripts/build-js.mjs`, `scripts/screenshot.mjs`
- Test: `tests/build/build.test.ts`

**Interfaces:**
- Consumes: all exports so far; `dist/horizon-ui.css`
- Produces:
  - `playground/src/sections/registry.ts`: `export interface SectionDef { id: string; group: string; title: string; render: () => React.ReactNode }` and `export const sections: SectionDef[]` — every later task appends its sections by importing its group file.
  - `playground/src/Section.tsx`: `Specimen({ label, children, wide? })` grid cell helper and `SectionPage({ def })`.
  - URL contract: `/?section=<id>&theme=light|dark` renders exactly one section full-page (for screenshots); `/` renders the gallery with sidebar nav + theme toggle.
  - `npm run screenshots` → `screenshots/<section-id>-<theme>.png` for every section.

Visual contract (playground chrome): app shell built from HorizonUI itself as components become available; in Wave 1 use a simple two-column layout: left `bg-hz-panel hz-hairline-r w-56` nav with group headings, right content `bg-hz-canvas p-8`. Each section page shows its title (`text-hz-xl font-semibold`), then specimens in a responsive grid of `Card`-like cells (`bg-hz-surface shadow-hz-1 rounded-hz-card p-5`) with a `text-hz-xs text-hz-fg-subtle uppercase tracking-wide` label. The playground only uses classes that exist in `dist/horizon-ui.css` (it imports that file, not the source CSS).

- [ ] **Step 1: Write failing test**

`tests/build/build.test.ts`:
```ts
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

beforeAll(() => { execSync("npm run build", { stdio: "pipe" }); }, 240_000);

test("library artifacts exist", () => {
  expect(existsSync("dist/index.js")).toBe(true);
  expect(existsSync("dist/horizon-ui.css")).toBe(true);
  expect(existsSync("dist/types/index.d.ts")).toBe(true);
});

test("react is external and radix is bundled", () => {
  const js = readFileSync("dist/index.js", "utf8");
  expect(js).toMatch(/from\s*["']react["']/);
  expect(js).not.toMatch(/from\s*["']radix-ui["']/);
  expect(js).not.toMatch(/from\s*["']@radix-ui\//);
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run tests/build`
Expected: FAIL — `scripts/build-js.mjs` missing.

- [ ] **Step 3: Write build-js**

`scripts/build-js.mjs`:
```js
import { build } from "esbuild";

await build({
  entryPoints: ["src/index.ts"],
  outfile: "dist/index.js",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  jsx: "automatic",
  external: ["react", "react-dom", "react/jsx-runtime", "react-dom/client"],
  legalComments: "none",
  logLevel: "info",
});
```

- [ ] **Step 4: Write the playground**

`playground/vite.config.ts`:
```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  root: resolve(__dirname),
  plugins: [react()],
  resolve: { alias: { "horizon-ui": resolve(__dirname, "../src/index.ts") } },
  build: { outDir: resolve(__dirname, "dist"), emptyOutDir: true },
  server: { port: 5188 },
  preview: { port: 4188 },
});
```

`playground/index.html`:
```html
<!doctype html>
<html lang="en">
  <head><meta charset="UTF-8" /><title>HorizonUI</title></head>
  <body style="margin:0"><div id="root"></div><script type="module" src="/src/main.tsx"></script></body>
</html>
```

`playground/src/main.tsx`:
```tsx
import { createRoot } from "react-dom/client";
import "../../dist/horizon-ui.css";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(<App />);
```

`playground/src/App.tsx`: reads `section` and `theme` from `location.search`; single-section mode renders `<HorizonProvider theme={theme} className="min-h-screen"><SectionPage def={...} /></HorizonProvider>` with a `data-ready="true"` attribute on the page root after first paint (`useEffect`); gallery mode renders nav + a theme toggle (use `SegmentedControl` once it exists; in Wave 1 two plain buttons styled with hz utilities).

`playground/src/sections/foundations.tsx`: sections `foundations-colors` (swatches of every colour token from `src/tokens/tokens.json`, grouped surfaces/text/lines/status/categorical/syntax/AI), `foundations-type` (scale), `foundations-elevation` (five cards at levels 0–4 on `bg-hz-canvas`), `foundations-motion` (buttons that replay each animation utility), `foundations-layout` (Stack/Inline/Divider/Kbd/ScrollArea/SplitPane), `foundations-icons` (all icons in a grid with names, plus every FileIcon kind).

- [ ] **Step 5: Write the screenshot script**

`scripts/screenshot.mjs`:
```js
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";

const only = process.argv.slice(2); // optional section ids
const preview = spawn("npx", ["vite", "preview", "--config", "playground/vite.config.ts", "--strictPort"], { stdio: "pipe" });
await new Promise((res) => preview.stdout.on("data", (d) => String(d).includes("4188") && res()));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
await page.goto("http://localhost:4188/?list=1");
const ids = only.length ? only : JSON.parse(await page.locator("#section-ids").textContent());
mkdirSync("screenshots", { recursive: true });
for (const id of ids) {
  for (const theme of ["light", "dark"]) {
    await page.goto(`http://localhost:4188/?section=${id}&theme=${theme}`);
    await page.waitForSelector('[data-ready="true"]');
    await page.waitForTimeout(350); // let entry animations settle
    await page.screenshot({ path: `screenshots/${id}-${theme}.png`, fullPage: true });
  }
}
await browser.close();
preview.kill();
console.log(`screenshots: ${ids.length * 2} → screenshots/`);
```

`App.tsx` must render `<pre id="section-ids">{JSON.stringify(sections.map(s => s.id))}</pre>` when `?list=1`.

Install the browser once: `npx playwright install chromium`.

- [ ] **Step 6: Run build test, build the playground, take screenshots**

Run: `npx vitest run tests/build && npm run playground:build && npm run screenshots`
Expected: tests PASS; `screenshots: 12 → screenshots/`.

- [ ] **Step 7: Review screenshots**

Open every `screenshots/foundations-*.png` (light and dark). Check: fonts are Inter/JetBrains Mono (not Times/Arial), dark screenshots are dark throughout, elevation levels are visibly distinct in both themes, icons are crisp and consistent in weight. Fix and re-run until they pass.

- [ ] **Step 8: Commit**

```bash
git add -A && git commit -m "feat(playground): gallery, JS/type build, screenshot pipeline"
```

- [ ] **Step 9: Wave 1 review gate**

Dispatch an Opus reviewer agent with: the spec, `docs/decisions.md`, this plan's Wave 1 tasks, `git diff <wave-start>..HEAD`, the `screenshots/foundations-*` images and `sketch/v5.html`. It reports correctness bugs, token/utility gaps, and visual defects. Fix every confirmed finding; re-run `npx vitest run && npm run build && npm run screenshots`; commit `fix: wave 1 review findings`.

---

## Standard component-task steps

Every task from Task 7 onward runs these steps in order (the task lists its own test code, exports and playground sections):

1. Write the task's failing tests (given in the task).
2. Run `npx vitest run tests/<group>` — expect FAIL (exports missing).
3. Implement each component in its own file, following the Task 7 reference pattern, the task's API and visual contract.
4. Add the task's export block to `src/index.ts`, append the task's names to `tests/expected-exports.ts`, add the task's playground sections to `playground/src/sections/<group>.tsx` and register them in `registry.ts`.
5. Run `npx vitest run && npm run css && npm run check` — expect all PASS and `✓ every rendered class resolves`.
6. Run `npm run playground:build && npm run screenshots <the task's section ids>` and open each PNG (light and dark). Verify against the visual contract and, where the component appears there, against `sketch/v5.html` (open it in a browser side by side); fix and re-run until correct.
7. Commit with the message given in the task.

---

## Wave 2 — Actions and inputs

### Task 7: Button (reference implementation) and IconButton

**Files:**
- Create: `src/components/actions/Button.tsx`, `src/components/actions/IconButton.tsx`, `src/components/actions/Spinner.tsx`
- Test: `tests/actions/Button.test.tsx`
- Playground: `playground/src/sections/actions.tsx` (section `actions-button`)

**Interfaces:**
- Consumes: `cn`, `ControlState`, `ControlSize` (Task 1); `Icons` (Task 5)
- Produces:

```ts
export type ButtonVariant = "primary" | "accent" | "secondary" | "soft" | "ghost" | "danger" | "ai";
export interface ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "prefix"> {
  variant?: ButtonVariant;      // default "secondary" (keycap)
  size?: ControlSize;           // default "md"
  state?: ControlState;
  loading?: boolean;            // shimmer + spinner, aria-busy, disabled interaction
  leading?: React.ReactNode;    // icon before label
  trailing?: React.ReactNode;   // icon/kbd after label
  fullWidth?: boolean;
  ref?: React.Ref<HTMLButtonElement>;
}
export function Button(p: ButtonProps): JSX.Element;   // children default "Button"

export interface IconButtonProps extends Omit<ButtonProps, "leading" | "trailing" | "fullWidth" | "children"> {
  icon?: React.ReactNode;       // default <Icons.Settings />
  label?: string;               // aria-label + tooltip text; default "Settings"
  selected?: boolean;           // persistent toggled-on fill
  variant?: "ghost" | "secondary" | "ai"; // default "ghost"; `selected` renders sunken (bg-hz-key-down shadow-hz-key-down)
}
export function IconButton(p: IconButtonProps): JSX.Element;

export interface SpinnerProps { size?: number; className?: string; tone?: "current" | "accent" | "ai" } // default 14, "current"
export function Spinner(p: SpinnerProps): JSX.Element;
```

- [ ] **Step 1: Write the failing test**

`tests/actions/Button.test.tsx`:
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button, IconButton, Spinner } from "../../src";

test("defaults: secondary keycap md pill with label", () => {
  render(<Button />);
  const b = screen.getByRole("button", { name: "Button" });
  expect(b.className).toContain("h-hz-control-md");
  expect(b.className).toContain("hz-key");
  expect(b.className).toContain("rounded-full");
});

test("variants map to distinct classes", () => {
  const { rerender } = render(<Button variant="primary">Run</Button>);
  expect(screen.getByRole("button").className).toContain("bg-hz-ink");
  rerender(<Button variant="accent">Accept</Button>);
  expect(screen.getByRole("button").className).toContain("bg-hz-accent");
  rerender(<Button variant="soft">Skip</Button>);
  expect(screen.getByRole("button").className).toContain("bg-hz-hover-2");
  rerender(<Button variant="danger">Delete</Button>);
  expect(screen.getByRole("button").className).toContain("bg-hz-danger");
  rerender(<Button variant="ai">Ask AI</Button>);
  expect(screen.getByRole("button").className).toContain("bg-hz-ai");
});

test("state prop renders the static state", () => {
  render(<Button state="focused">Save</Button>);
  expect(screen.getByRole("button").hasAttribute("data-hz-focused")).toBe(true);
});

test("loading disables clicks and sets aria-busy", async () => {
  const onClick = vi.fn();
  render(<Button loading onClick={onClick}>Deploy</Button>);
  const b = screen.getByRole("button");
  expect(b.getAttribute("aria-busy")).toBe("true");
  await userEvent.click(b);
  expect(onClick).not.toHaveBeenCalled();
});

test("IconButton has an accessible name and selected state", () => {
  render(<IconButton label="Filter" selected />);
  const b = screen.getByRole("button", { name: "Filter" });
  expect(b.getAttribute("aria-pressed")).toBe("true");
});

test("Spinner renders an svg with the spin animation", () => {
  const { container } = render(<Spinner />);
  expect(container.querySelector("svg")!.getAttribute("class")).toContain("hz-animate-spin");
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run tests/actions`
Expected: FAIL — `Button` not exported.

- [ ] **Step 3: Implement (this is the reference pattern for every component)**

`src/components/actions/Spinner.tsx`:
```tsx
import { cn } from "../../lib/cn";

export interface SpinnerProps { size?: number; className?: string; tone?: "current" | "accent" | "ai" }

const TONE: Record<NonNullable<SpinnerProps["tone"]>, string> = {
  current: "text-current",
  accent: "text-hz-accent",
  ai: "text-hz-ai-2",
};

/** Indeterminate 270° arc. Inherits colour by default. */
export function Spinner({ size = 14, className, tone = "current" }: SpinnerProps) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true"
      className={cn("hz-animate-spin shrink-0", TONE[tone], className)}
    >
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" />
      <path d="M8 2a6 6 0 0 1 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
```

`src/components/actions/Button.tsx`:
```tsx
import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import type { ControlSize, ControlState } from "../../lib/types";
import { Spinner } from "./Spinner";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "ai";

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "prefix"> {
  variant?: ButtonVariant;
  size?: ControlSize;
  state?: ControlState;
  loading?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  fullWidth?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/* Literal maps only — Tailwind must see every class spelled out. */
const BASE =
  "relative inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium hz-transition hz-focus-ring active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:shrink-0";

const SIZE: Record<ControlSize, string> = {
  sm: "h-hz-control-sm px-3 text-hz-sm [&_svg]:size-3.5",
  md: "h-hz-control-md px-3.5 text-hz-base [&_svg]:size-4",
  lg: "h-hz-control-lg px-4.5 text-hz-md [&_svg]:size-4",
};

/* Ink / accent / danger fills carry a lit top edge (shadow-hz-hi) over a vertical sheen. */
const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-hz-ink text-hz-on-ink shadow-hz-hi bg-[linear-gradient(180deg,color-mix(in_oklch,var(--color-hz-ink),white_14%),var(--color-hz-ink))] hover:opacity-90",
  accent: "bg-hz-accent text-hz-fg-on-accent shadow-hz-hi bg-[linear-gradient(180deg,color-mix(in_oklch,var(--color-hz-accent),white_12%),var(--color-hz-accent))] hover:bg-hz-accent-hover",
  secondary: "hz-key text-hz-fg",
  soft: "bg-hz-hover-2 text-hz-fg hover:bg-hz-pressed",
  ghost: "bg-transparent text-hz-fg-muted hover:bg-hz-hover hover:text-hz-fg active:bg-hz-pressed",
  danger: "bg-hz-danger text-hz-fg-on-accent shadow-hz-hi hover:brightness-105 active:brightness-95",
  ai: "bg-hz-ai text-hz-fg-on-accent shadow-hz-ai-glow hover:brightness-110 active:brightness-95",
};

/* Static states for mocks: the same look the pseudo-class would produce. */
const STATE: Record<ButtonVariant, Record<"hover" | "pressed", string>> = {
  primary: { hover: "opacity-90", pressed: "opacity-90 scale-[0.97]" },
  accent: { hover: "bg-hz-accent-hover", pressed: "bg-hz-accent-hover scale-[0.97]" },
  secondary: { hover: "-translate-y-px", pressed: "translate-y-px bg-hz-key-down shadow-hz-key-down" },
  soft: { hover: "bg-hz-pressed", pressed: "bg-hz-pressed scale-[0.97]" },
  ghost: { hover: "bg-hz-hover text-hz-fg", pressed: "bg-hz-pressed text-hz-fg" },
  danger: { hover: "brightness-105", pressed: "brightness-95" },
  ai: { hover: "brightness-110", pressed: "brightness-95" },
};

/** The primary action control. `ai` is reserved for actions that invoke an AI. */
export function Button({
  variant = "secondary", size = "md", state, loading = false, leading, trailing, fullWidth,
  className, children = "Button", disabled, onClick, ref, type = "button", ...rest
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-busy={loading || undefined}
      data-hz-focused={state === "focused" ? "" : undefined}
      onClick={loading ? undefined : onClick}
      className={cn(
        BASE, SIZE[size], VARIANT[variant],
        state === "hover" && STATE[variant].hover,
        state === "pressed" && STATE[variant].pressed,
        loading && "cursor-progress",
        fullWidth && "w-full",
        className,
      )}
      {...rest}
    >
      {loading && <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-hz-control hz-animate-shimmer" />}
      {loading ? <Spinner size={size === "sm" ? 12 : 14} /> : leading}
      <span className="truncate">{children}</span>
      {trailing}
    </button>
  );
}
```

`src/components/actions/IconButton.tsx`: square (`w-hz-control-*` = height), `rounded-hz-control`, ghost by default, `aria-label={label}`, `aria-pressed={selected}` when `selected` is defined, selected = sunken (`bg-hz-key-down shadow-hz-key-down text-hz-fg`), wrapped in a Radix `Tooltip` showing `label` (tooltip content: `bg-hz-tooltip text-hz-tooltip-fg text-hz-xs px-2 py-1 rounded-hz-chip shadow-hz-3 hz-overlay-motion`).

Exports:
```ts
// actions
export { Button } from "./components/actions/Button";
export type { ButtonProps, ButtonVariant } from "./components/actions/Button";
export { IconButton } from "./components/actions/IconButton";
export type { IconButtonProps } from "./components/actions/IconButton";
export { Spinner } from "./components/actions/Spinner";
export type { SpinnerProps } from "./components/actions/Spinner";
```
Expected-exports: `"Button", "IconButton", "Spinner"`.
Playground section `actions-button` (match `sketch/v5.html` Controls → Buttons): variants × sizes grid; states row (default/hover/pressed/focused/disabled/loading) per variant; with leading icon + trailing Kbd; IconButton row (ghost, secondary, selected, ai); a dark `HorizonProvider` nested block repeating variants.

- [ ] **Step 4–7:** Standard steps 4–7. Commit: `feat(actions): Button, IconButton, Spinner`.

---

### Task 8: Remaining actions

**Files:** `src/components/actions/Key.tsx`, `SplitButton.tsx`, `ButtonGroup.tsx`, `ToggleButton.tsx`, `SegmentedControl.tsx`, `Toolbar.tsx`, `Link.tsx`
**Test:** `tests/actions/actions.test.tsx` · **Playground:** `actions-split`, `actions-segmented`, `actions-toolbar`

**Interfaces:**
```ts
export interface KeyProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  icon?: React.ReactNode;              // default <Icons.Pointer />
  label?: string;                      // aria-label + tooltip; default "Select"
  pressed?: boolean; defaultPressed?: boolean; onPressedChange?: (v: boolean) => void; // toggle key when any of these is set
  live?: boolean | "ai";               // pulsing live dot top-right (hz-live-dot; "ai" uses bg-hz-ai)
  size?: "sm" | "md";                  // sm 30px (h-hz-key-sm), md 40px (h-hz-key); default "md"
  shape?: "square" | "round";          // rounded-hz-key vs rounded-full; default "square"
  tone?: "default" | "ai" | "danger";  // icon colour
  state?: ControlState;
  ref?: React.Ref<HTMLButtonElement>;
}
export function Key(p: KeyProps): JSX.Element; // the tactile toolbar key: hz-key; pressed sets data-pressed (sunken); Tooltip on hover; icon 18px (md) / 15px (sm)

export interface SplitButtonProps {
  children?: React.ReactNode;                 // default "Run"
  variant?: "primary" | "secondary";          // default "primary"
  size?: ControlSize; state?: ControlState; disabled?: boolean;
  onClick?: () => void;
  menu?: { label: string; shortcut?: string; onSelect?: () => void }[]; // default: Run, Debug, Run with Coverage, Profile
  className?: string;
}
export function SplitButton(p: SplitButtonProps): JSX.Element;  // main button + 1px separator + chevron trigger opening a DropdownMenu-styled Radix menu

export interface ButtonGroupProps { children?: React.ReactNode; attached?: boolean; className?: string } // attached: shared hairline, inner radii 0
export function ButtonGroup(p: ButtonGroupProps): JSX.Element;

export interface ToggleButtonProps extends Omit<ButtonProps, "variant"> { pressed?: boolean; defaultPressed?: boolean; onPressedChange?: (v: boolean) => void }
export function ToggleButton(p: ToggleButtonProps): JSX.Element;  // Radix Toggle; pressed → bg-hz-selected text-hz-accent-fg

export interface SegmentedOption { value: string; label: React.ReactNode; icon?: React.ReactNode; disabled?: boolean }
export interface SegmentedControlProps {
  options?: SegmentedOption[];               // default Code / Split / Preview
  value?: string; defaultValue?: string; onValueChange?: (v: string) => void;
  size?: ControlSize; disabled?: boolean; className?: string; "aria-label"?: string;
}
export function SegmentedControl(p: SegmentedControlProps): JSX.Element; // Radix ToggleGroup type=single; sliding indicator (absolute bg-hz-surface shadow-hz-btn rounded-[6px]) animates left/width via CSS transition over --hz-dur-2 --hz-ease-out; track bg-hz-inset rounded-hz-control p-0.5

export interface ToolbarProps { children?: React.ReactNode; size?: "sm" | "md"; className?: string; "aria-label"?: string } // default demo (sketch/v5 hero): pointer/type/note(pressed, live)/image/link/pen | grid/align | search well with ⌘K | zoom-out/fit/zoom-in
export function Toolbar(p: ToolbarProps): JSX.Element;               // Radix Toolbar inside a Tray (hz-tray rounded-hz-tray p-2 gap-2), roving focus between Keys
export function ToolbarSeparator(p: { className?: string }): JSX.Element; // renders <Groove orientation="vertical" />
export function ToolbarSearch(p: { placeholder?: string; shortcut?: string[]; width?: number; onOpen?: () => void }): JSX.Element; // well (hz-well rounded-hz-key h-hz-key) with search icon, muted placeholder and a Kbd keycap; clicking calls onOpen

export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> { external?: boolean; muted?: boolean } // default children "Open documentation"
export function Link(p: LinkProps): JSX.Element; // text-hz-accent-fg, underline on hover with 2px offset, external adds ExternalLink icon + rel/target
```

Visual contract: SplitButton separator uses `bg-[color-mix(in_oklch,currentColor_30%,transparent)]`; chevron section 24px wide. SegmentedControl: pill track is a well (`hz-well rounded-full p-[3px]`), the indicator is a raised keycap (`bg-hz-key shadow-hz-key rounded-full`) that slides over `--hz-dur-3`; selected label `text-hz-fg`, others `text-hz-fg-subtle`; the indicator never jumps (initial position set without transition on mount). Key/Toolbar/ToolbarSearch match `sketch/v5.html` "Tactile toolbar" in both themes.

**Tests** (`tests/actions/actions.test.tsx`):
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Key, SplitButton, SegmentedControl, ToggleButton, Toolbar, ToolbarSeparator, ToolbarSearch, Link, ButtonGroup } from "../../src";

test("Key toggles pressed and shows a live dot", async () => {
  const onPressedChange = vi.fn();
  const { container } = render(<Key label="Note" live defaultPressed={false} onPressedChange={onPressedChange} />);
  const k = screen.getByRole("button", { name: "Note" });
  await userEvent.click(k);
  expect(onPressedChange).toHaveBeenCalledWith(true);
  expect(k.hasAttribute("data-pressed")).toBe(true);
  expect(container.querySelector(".hz-live-dot")).not.toBeNull();
});

test("ToolbarSearch opens on click", async () => {
  const onOpen = vi.fn();
  render(<ToolbarSearch onOpen={onOpen} />);
  await userEvent.click(screen.getByRole("button", { name: /search/i }));
  expect(onOpen).toHaveBeenCalled();
});

test("SplitButton main click and menu open", async () => {
  const onClick = vi.fn();
  render(<SplitButton onClick={onClick} />);
  await userEvent.click(screen.getByRole("button", { name: "Run" }));
  expect(onClick).toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: /more options/i }));
  expect(await screen.findByRole("menuitem", { name: /Debug/ })).toBeTruthy();
});

test("SegmentedControl uncontrolled selection", async () => {
  const onValueChange = vi.fn();
  render(<SegmentedControl defaultValue="split" onValueChange={onValueChange} aria-label="View" />);
  expect(screen.getByRole("radio", { name: "Split" }).getAttribute("data-state")).toBe("on");
  await userEvent.click(screen.getByRole("radio", { name: "Preview" }));
  expect(onValueChange).toHaveBeenCalledWith("preview");
  expect(screen.getByRole("radio", { name: "Preview" }).getAttribute("data-state")).toBe("on");
});

test("ToggleButton toggles aria-pressed", async () => {
  render(<ToggleButton>Wrap</ToggleButton>);
  const b = screen.getByRole("button", { name: "Wrap" });
  await userEvent.click(b);
  expect(b.getAttribute("aria-pressed")).toBe("true");
});

test("Toolbar renders a toolbar with separators", () => {
  render(<Toolbar aria-label="Run"><ToolbarSeparator /></Toolbar>);
  expect(screen.getByRole("toolbar", { name: "Run" })).toBeTruthy();
});

test("external Link opens in new tab safely", () => {
  render(<Link href="https://example.com" external>Docs</Link>);
  const a = screen.getByRole("link", { name: /Docs/ });
  expect(a.getAttribute("target")).toBe("_blank");
  expect(a.getAttribute("rel")).toContain("noopener");
});

test("ButtonGroup attached renders a group", () => {
  render(<ButtonGroup attached />);
  expect(screen.getByRole("group")).toBeTruthy();
});
```

Exports: `Key, SplitButton, ButtonGroup, ToggleButton, SegmentedControl, Toolbar, ToolbarSeparator, ToolbarSearch, Link` (+ their `*Props` types, `SegmentedOption`). Expected-exports: those 9 names. Commit: `feat(actions): Key, SplitButton, ButtonGroup, ToggleButton, SegmentedControl, Toolbar, Link`.

---

### Task 9: Text inputs

**Files:** `src/components/inputs/FormField.tsx`, `TextField.tsx`, `TextArea.tsx`, `SearchField.tsx`, `NumberField.tsx`, `InlineEdit.tsx`, `ShortcutInput.tsx`
**Test:** `tests/inputs/text.test.tsx` · **Playground:** `inputs-text`

**Interfaces:**
```ts
export type Validation = "none" | "error" | "warning" | "success";
export interface FormFieldProps {
  label?: React.ReactNode; hint?: React.ReactNode; message?: React.ReactNode; validation?: Validation;
  required?: boolean; id?: string; children?: React.ReactNode; className?: string; orientation?: "vertical" | "horizontal";
}
export function FormField(p: FormFieldProps): JSX.Element; // provides id + aria-describedby to its child input via context (useFormField())
export function useFormField(): { id?: string; describedBy?: string; validation: Validation; required: boolean };

export interface TextFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size" | "prefix"> {
  size?: ControlSize; state?: ControlState; validation?: Validation;
  leading?: React.ReactNode; trailing?: React.ReactNode; clearable?: boolean; onClear?: () => void;
  mono?: boolean; ref?: React.Ref<HTMLInputElement>;
}
export function TextField(p: TextFieldProps): JSX.Element; // default placeholder "Project name", no default value

export interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  autoGrow?: boolean; minRows?: number; maxRows?: number; validation?: Validation; mono?: boolean; state?: ControlState;
  ref?: React.Ref<HTMLTextAreaElement>;
} // defaults autoGrow true, minRows 3, maxRows 12, placeholder "Describe the change…"
export function TextArea(p: TextAreaProps): JSX.Element;

export interface SearchFieldProps extends Omit<TextFieldProps, "leading"> { shortcut?: string[]; loading?: boolean } // default placeholder "Search", shortcut undefined
export function SearchField(p: SearchFieldProps): JSX.Element; // renders <input type="search"> (role searchbox); Search icon leading, clear button when non-empty, Kbd hint trailing when empty, Spinner when loading

export interface NumberFieldProps extends Omit<TextFieldProps, "value" | "defaultValue" | "onChange" | "type"> {
  value?: number; defaultValue?: number; onValueChange?: (v: number) => void;
  min?: number; max?: number; step?: number; unit?: string;  // defaults: defaultValue 4, min 0, max 100, step 1, unit undefined
}
export function NumberField(p: NumberFieldProps): JSX.Element; // stepper chevrons stacked on the right; ArrowUp/Down step; clamps; hz-tabular

export interface InlineEditProps { value?: string; defaultValue?: string; onValueChange?: (v: string) => void; placeholder?: string; className?: string } // default "feature/rate-table"
export function InlineEdit(p: InlineEditProps): JSX.Element; // reads as text; click/Enter → input; Enter commits, Escape cancels; hover shows a subtle bg-hz-hover pill

export interface ShortcutInputProps { value?: string[]; defaultValue?: string[]; onValueChange?: (keys: string[]) => void; placeholder?: string; className?: string } // default ["⌘","⇧","P"]
export function ShortcutInput(p: ShortcutInputProps): JSX.Element; // focus → "Press keys…" recording state with pulsing accent ring; keydown records modifiers (⌘⌥⌃⇧) + key; Backspace clears
```

Visual contract (shared by TextField/TextArea/SearchField/NumberField):
- Container is a sunken well: `hz-well rounded-hz-field h-hz-field px-3`, text `text-hz-md text-hz-fg` (14px content), placeholder `placeholder:text-hz-fg-subtle`, no outline at rest.
- Focus-within: the well lifts to `bg-hz-surface` and shows a soft focus ring (`0 0 0 1px` focus-ring at 60% + `0 0 0 4px` focus-ring at 16%) with `--hz-dur-1` transition.
- Validation: error ring `ring-hz-danger`, warning `ring-hz-warning`, success `ring-hz-success` (2px, always visible); FormField message colour matches (`text-hz-danger-fg` etc.) with a 12px status icon.
- Disabled: well at 50% opacity, `text-hz-fg-disabled`.
- `state="focused"` renders the focus ring statically; `state="hover"` the hover ring.
- FormField label `text-hz-sm font-medium text-hz-fg`, hint `text-hz-xs text-hz-fg-subtle`, required asterisk `text-hz-danger`.

**Tests** (`tests/inputs/text.test.tsx`):
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FormField, TextField, TextArea, SearchField, NumberField, InlineEdit, ShortcutInput } from "../../src";

test("FormField wires label, message and aria-describedby", () => {
  render(<FormField label="Name" message="Required" validation="error"><TextField /></FormField>);
  const input = screen.getByLabelText("Name");
  const describedBy = input.getAttribute("aria-describedby")!;
  expect(document.getElementById(describedBy.split(" ")[0])!.textContent).toContain("Required");
  expect(input.getAttribute("aria-invalid")).toBe("true");
});

test("TextField clearable clears", async () => {
  const onClear = vi.fn();
  render(<TextField defaultValue="abc" clearable onClear={onClear} aria-label="q" />);
  await userEvent.click(screen.getByRole("button", { name: /clear/i }));
  expect((screen.getByLabelText("q") as HTMLInputElement).value).toBe("");
  expect(onClear).toHaveBeenCalled();
});

test("SearchField shows shortcut when empty", () => {
  render(<SearchField shortcut={["⌘", "F"]} aria-label="s" />);
  expect(screen.getByText("F")).toBeTruthy();
});

test("NumberField steps with arrows and clamps", async () => {
  const onValueChange = vi.fn();
  render(<NumberField defaultValue={9} max={10} onValueChange={onValueChange} aria-label="n" />);
  const input = screen.getByLabelText("n");
  await userEvent.type(input, "{ArrowUp}{ArrowUp}");
  expect(onValueChange).toHaveBeenLastCalledWith(10);
});

test("InlineEdit commits on Enter and cancels on Escape", async () => {
  const onValueChange = vi.fn();
  render(<InlineEdit defaultValue="main" onValueChange={onValueChange} />);
  await userEvent.click(screen.getByText("main"));
  const input = screen.getByRole("textbox");
  await userEvent.clear(input);
  await userEvent.type(input, "dev{Enter}");
  expect(onValueChange).toHaveBeenCalledWith("dev");
});

test("ShortcutInput records a combo", async () => {
  const onValueChange = vi.fn();
  render(<ShortcutInput defaultValue={[]} onValueChange={onValueChange} />);
  await userEvent.click(screen.getByRole("textbox"));
  await userEvent.keyboard("{Meta>}{Shift>}k{/Shift}{/Meta}");
  expect(onValueChange).toHaveBeenLastCalledWith(["⌘", "⇧", "K"]);
});

test("TextArea renders with placeholder default", () => {
  render(<TextArea />);
  expect(screen.getByPlaceholderText("Describe the change…")).toBeTruthy();
});
```

Exports: `FormField, useFormField, TextField, TextArea, SearchField, NumberField, InlineEdit, ShortcutInput` + prop types + `Validation`. Expected-exports: the 7 components. Commit: `feat(inputs): text inputs with FormField, validation and static states`.

---

### Task 10: Choice inputs

**Files:** `src/components/inputs/Checkbox.tsx`, `Radio.tsx`, `Switch.tsx`, `Select.tsx`, `Combobox.tsx`, `TagInput.tsx`
**Test:** `tests/inputs/choice.test.tsx` · **Playground:** `inputs-choice`, `inputs-select`

**Interfaces:**
```ts
export type CheckedState = boolean | "indeterminate";
export interface CheckboxProps {
  checked?: CheckedState; defaultChecked?: CheckedState; onCheckedChange?: (v: CheckedState) => void;
  disabled?: boolean; state?: ControlState; children?: React.ReactNode; description?: React.ReactNode; className?: string; id?: string;
} // default children "Optimize imports on the fly"
export function Checkbox(p: CheckboxProps): JSX.Element; // Radix Checkbox; 16px box rounded-[5px]; check path draws in (stroke-dashoffset transition 180ms)

export interface RadioOption { value: string; label: React.ReactNode; description?: React.ReactNode; disabled?: boolean }
export interface RadioGroupProps {
  options?: RadioOption[]; value?: string; defaultValue?: string; onValueChange?: (v: string) => void;
  orientation?: "vertical" | "horizontal"; disabled?: boolean; className?: string; "aria-label"?: string;
} // default Merge / Rebase / Squash and merge, defaultValue "merge"
export function RadioGroup(p: RadioGroupProps): JSX.Element;
export function Radio(p: { value: string; children?: React.ReactNode; description?: React.ReactNode; disabled?: boolean; state?: ControlState }): JSX.Element; // for custom layouts inside RadioGroup (children-mode when options omitted and children given)

export interface SwitchProps {
  checked?: boolean; defaultChecked?: boolean; onCheckedChange?: (v: boolean) => void;
  size?: "sm" | "md"; disabled?: boolean; children?: React.ReactNode; className?: string;
} // default children "Auto-save"
export function Switch(p: SwitchProps): JSX.Element; // thumb slides with --hz-ease-spring; checked track bg-hz-accent

export interface SelectOption { value: string; label: React.ReactNode; icon?: React.ReactNode; description?: string; disabled?: boolean; group?: string }
export interface SelectProps {
  options?: SelectOption[]; value?: string; defaultValue?: string; onValueChange?: (v: string) => void;
  placeholder?: string; size?: ControlSize; disabled?: boolean; validation?: Validation; className?: string; "aria-label"?: string;
} // default options: JDK 21 (temurin), JDK 17 (corretto), GraalVM 22; defaultValue first
export function Select(p: SelectProps): JSX.Element; // Radix Select; trigger styled like TextField; content bg-hz-raised shadow-hz-3 rounded-hz-card p-1 hz-overlay-motion; items h-7 rounded-[6px] with check on selected; groups with text-hz-xs uppercase labels

export interface ComboboxProps {
  options?: SelectOption[]; value?: string; defaultValue?: string; onValueChange?: (v: string) => void;
  placeholder?: string; emptyText?: string; size?: ControlSize; disabled?: boolean; className?: string; "aria-label"?: string;
} // default options: 8 git branches; placeholder "Checkout branch…"; emptyText "No matches"
export function Combobox(p: ComboboxProps): JSX.Element; // input + Radix Popover listbox; filters by case-insensitive substring; matched substring bold; ArrowUp/Down/Enter/Escape; role="combobox", aria-expanded, aria-activedescendant

export interface TagInputProps {
  value?: string[]; defaultValue?: string[]; onValueChange?: (v: string[]) => void;
  suggestions?: string[]; placeholder?: string; max?: number; className?: string; "aria-label"?: string;
} // default ["frontend","urgent"], suggestions ["backend","infra","docs","bug","feature"]
export function TagInput(p: TagInputProps): JSX.Element; // chips (Tag, removable) + inline input; Enter/comma adds; Backspace on empty removes last; chips pop in
```

Visual contract: unchecked Checkbox/Radio are wells (`hz-well`); checked are ink (`bg-hz-ink text-hz-on-ink shadow-hz-hi`, subtle ink sheen); focus ring 2px; disabled 45% opacity. Radio dot scales from 0 to 1 (180ms spring). Switch: well track, `bg-hz-accent` track when on, keycap thumb (white→off-white gradient, soft drop shadow) sliding with `--hz-ease-spring`. Select trigger styled like a TextField well; Select/Combobox content are trays (`hz-tray rounded-hz-card p-1.5`) with sunken highlighted items. Select/Combobox popovers match trigger width (`min-w-[var(--radix-select-trigger-width)]` / `--radix-popover-trigger-width`).

**Tests** (`tests/inputs/choice.test.tsx`):
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Checkbox, RadioGroup, Switch, Select, Combobox, TagInput } from "../../src";

test("Checkbox toggles and supports indeterminate", async () => {
  const onCheckedChange = vi.fn();
  const { rerender } = render(<Checkbox onCheckedChange={onCheckedChange}>Lint</Checkbox>);
  await userEvent.click(screen.getByRole("checkbox", { name: "Lint" }));
  expect(onCheckedChange).toHaveBeenCalledWith(true);
  rerender(<Checkbox checked="indeterminate">Lint</Checkbox>);
  expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe("mixed");
});

test("RadioGroup selects", async () => {
  const onValueChange = vi.fn();
  render(<RadioGroup onValueChange={onValueChange} aria-label="Strategy" />);
  await userEvent.click(screen.getByRole("radio", { name: "Rebase" }));
  expect(onValueChange).toHaveBeenCalledWith("rebase");
});

test("Switch toggles", async () => {
  render(<Switch>Auto-save</Switch>);
  const s = screen.getByRole("switch", { name: "Auto-save" });
  await userEvent.click(s);
  expect(s.getAttribute("aria-checked")).toBe("true");
});

test("Select shows the default value", () => {
  render(<Select aria-label="SDK" />);
  expect(screen.getByRole("combobox", { name: "SDK" }).textContent).toContain("JDK 21");
});

test("Combobox filters and selects with keyboard", async () => {
  const onValueChange = vi.fn();
  render(<Combobox options={[{ value: "main", label: "main" }, { value: "dev", label: "dev" }, { value: "feature/x", label: "feature/x" }]} onValueChange={onValueChange} aria-label="Branch" />);
  const input = screen.getByRole("combobox", { name: "Branch" });
  await userEvent.type(input, "fea");
  expect(screen.getAllByRole("option")).toHaveLength(1);
  await userEvent.keyboard("{ArrowDown}{Enter}");
  expect(onValueChange).toHaveBeenCalledWith("feature/x");
});

test("TagInput adds and removes", async () => {
  const onValueChange = vi.fn();
  render(<TagInput defaultValue={["a"]} onValueChange={onValueChange} aria-label="tags" />);
  const input = screen.getByLabelText("tags");
  await userEvent.type(input, "b{Enter}");
  expect(onValueChange).toHaveBeenLastCalledWith(["a", "b"]);
  await userEvent.type(input, "{Backspace}");
  expect(onValueChange).toHaveBeenLastCalledWith(["a"]);
});
```

Exports: `Checkbox, RadioGroup, Radio, Switch, Select, Combobox, TagInput` + types (`CheckedState`, `RadioOption`, `SelectOption`, props). Expected-exports: those 7. Commit: `feat(inputs): Checkbox, RadioGroup, Switch, Select, Combobox, TagInput`.

---

### Task 11: Advanced inputs

**Files:** `src/components/inputs/Slider.tsx`, `ColorSwatchPicker.tsx`, `FileDrop.tsx`
**Test:** `tests/inputs/advanced.test.tsx` · **Playground:** `inputs-advanced`

**Interfaces:**
```ts
export interface SliderProps {
  value?: number[]; defaultValue?: number[]; onValueChange?: (v: number[]) => void;  // one value = single, two = range
  min?: number; max?: number; step?: number; showValue?: boolean; format?: (v: number) => string;
  marks?: number[]; disabled?: boolean; tone?: "accent" | "ai"; className?: string; "aria-label"?: string;
} // default defaultValue [0.7], min 0, max 2, step 0.1, showValue true, format v=>v.toFixed(1) (temperature)
export function Slider(p: SliderProps): JSX.Element; // Radix Slider; 4px track bg-hz-inset, range bg-hz-accent (or bg-hz-ai), 14px thumb bg-hz-surface shadow-hz-2, thumb scales 1.1 on hover/active; value bubble above thumb while dragging (fade)

export interface ColorSwatchPickerProps { colors?: string[]; value?: string; defaultValue?: string; onValueChange?: (c: string) => void; className?: string; "aria-label"?: string }
// default colors: the 8 categorical token names ("cat-1".."cat-8"); value is the token name
export function ColorSwatchPicker(p: ColorSwatchPickerProps): JSX.Element; // radiogroup of 20px circles using literal bg-hz-cat-N classes; selected shows a 2px ring offset 2px

export interface FileDropProps {
  accept?: string; multiple?: boolean; onFiles?: (files: File[]) => void;
  title?: string; hint?: string; state?: "idle" | "dragging" | "uploading" | "done" | "error"; progress?: number; className?: string;
} // default title "Drop files to add context", hint "or click to browse · up to 20 MB"
export function FileDrop(p: FileDropProps): JSX.Element; // dashed border-hz-line-strong rounded-hz-card; dragging → border-hz-accent bg-hz-accent-tint with pop; uploading → ProgressBar-like line; keyboard: Enter/Space opens file dialog
```

**Tests** (`tests/inputs/advanced.test.tsx`):
```tsx
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Slider, ColorSwatchPicker, FileDrop } from "../../src";

test("Slider shows formatted value and responds to keyboard", () => {
  const onValueChange = vi.fn();
  render(<Slider onValueChange={onValueChange} aria-label="Temperature" />);
  const thumb = screen.getByRole("slider");
  expect(screen.getByText("0.7")).toBeTruthy();
  fireEvent.keyDown(thumb, { key: "ArrowRight" });
  expect(onValueChange).toHaveBeenLastCalledWith([0.8]);
});

test("range slider renders two thumbs", () => {
  render(<Slider defaultValue={[20, 80]} min={0} max={100} step={1} aria-label="Range" />);
  expect(screen.getAllByRole("slider")).toHaveLength(2);
});

test("ColorSwatchPicker selects a token", async () => {
  const onValueChange = vi.fn();
  render(<ColorSwatchPicker onValueChange={onValueChange} aria-label="Colour" />);
  await userEvent.click(screen.getAllByRole("radio")[2]);
  expect(onValueChange).toHaveBeenCalledWith("cat-3");
});

test("FileDrop forwards dropped files", () => {
  const onFiles = vi.fn();
  render(<FileDrop onFiles={onFiles} />);
  const zone = screen.getByRole("button", { name: /Drop files/ });
  const file = new File(["x"], "notes.md", { type: "text/markdown" });
  fireEvent.drop(zone, { dataTransfer: { files: [file], types: ["Files"] } });
  expect(onFiles).toHaveBeenCalledWith([file]);
});
```

Exports: `Slider, ColorSwatchPicker, FileDrop` + props. Expected-exports: those 3. Commit: `feat(inputs): Slider, ColorSwatchPicker, FileDrop`.

- [ ] **Wave 2 review gate:** Dispatch the Opus reviewer with the spec, `docs/decisions.md`, `sketch/v5.html`, Tasks 7–11, `git diff <wave-2-start>..HEAD`, and `screenshots/actions-*` + `screenshots/inputs-*`. Fix confirmed findings; `npx vitest run && npm run build && npm run screenshots`; commit `fix: wave 2 review findings`.

---

## Wave 3 — Data display and feedback

### Task 12: Small data primitives

**Files:** `src/components/data/Badge.tsx`, `Tag.tsx`, `ResourceChip.tsx`, `Counter.tsx`, `DeltaPill.tsx`, `Avatar.tsx`, `StatusDot.tsx`, `StatusPill.tsx`, `Tooltip.tsx`
**Test:** `tests/data/primitives.test.tsx` · **Playground:** `data-badges`, `data-avatars`, `data-tooltip`

**Interfaces:**
```ts
export interface BadgeProps { tone?: Tone; variant?: "solid" | "soft" | "outline"; size?: "sm" | "md"; icon?: React.ReactNode; children?: React.ReactNode; className?: string }
// default tone "accent", variant "soft", children "New"
export function Badge(p: BadgeProps): JSX.Element; // h-5 (md) / h-4 (sm) px-1.5 rounded-hz-chip text-hz-xs font-medium; tone×variant literal map (7×3); ai solid = bg-hz-ai, ai soft = text-hz-ai on bg-hz-accent-tint, ai outline = border-hz-ai

export interface TagProps { children?: React.ReactNode; color?: "cat-1"|"cat-2"|"cat-3"|"cat-4"|"cat-5"|"cat-6"|"cat-7"|"cat-8"; onRemove?: () => void; icon?: React.ReactNode; className?: string }
// default children "frontend"
export function Tag(p: TagProps): JSX.Element; // h-5 px-1.5 rounded-hz-chip bg-hz-inset text-hz-fg-muted; color adds a 6px leading dot bg-hz-cat-N; removable shows a Close IconButton (12px) with aria-label "Remove <text>"

export interface ResourceChipProps { name?: string; monogram?: string; color?: TagProps["color"]; avatarUrl?: string; onClick?: () => void; className?: string }
// default name "payments-service", color "cat-2"; monogram derived from name initials
export function ResourceChip(p: ResourceChipProps): JSX.Element; // inline-flex h-6 pl-0.5 pr-2 rounded-full bg-hz-surface shadow-hz-btn; 20px monogram square rounded-[5px] tinted with the colour

export interface CounterProps { count?: number; max?: number; tone?: "neutral" | "accent" | "danger"; className?: string } // default 3, max 99 → "99+"
export function Counter(p: CounterProps): JSX.Element; // min-w-4 h-4 px-1 rounded-full text-[10px] font-semibold hz-tabular

export interface DeltaPillProps { value?: React.ReactNode; delta?: number; tone?: Tone; className?: string } // default value "1.2k", delta 12.4
export function DeltaPill(p: DeltaPillProps): JSX.Element; // mono tabular value + arrow up/down delta coloured success/danger by sign

export interface AvatarProps { name?: string; src?: string; size?: 16 | 20 | 24 | 32 | 40; status?: "online" | "busy" | "away" | "offline"; bot?: boolean; className?: string }
// default name "Ada Lovelace", size 24
export function Avatar(p: AvatarProps): JSX.Element; // initials on a colour picked deterministically from name hash → literal cat map; bot → Bot icon on bg-hz-ai; status dot bottom-right with ring-2 ring-hz-surface
export function AvatarStack(p: { people?: { name: string; src?: string }[]; max?: number; size?: AvatarProps["size"]; className?: string }): JSX.Element; // overlap -6px, "+N" overflow chip; default 5 people, max 3

export interface StatusDotProps { status?: "idle" | "running" | "success" | "warning" | "error" | "ai"; pulse?: boolean; label?: string; className?: string } // default "running", pulse true
export function StatusDot(p: StatusDotProps): JSX.Element; // 8px dot; running=accent with hz-animate-ring-pulse; ai=bg-hz-ai; label renders text-hz-sm after it

export interface StatusPillProps { status?: "ok" | "syncing" | "warning" | "error" | "ai" | "idle"; label?: React.ReactNode; detail?: React.ReactNode; className?: string }
// default status "ok", label "Synced"; renders "LABEL · DETAIL" in hz-caps
export function StatusPill(p: StatusPillProps): JSX.Element; // keycap pill (hz-key rounded-full h-[34px] pl-3 pr-4 gap-2.5), status icon 16px (ok Success in text-hz-success, syncing Synced spinning slowly in text-hz-warning, warning Warning, error Error in text-hz-danger, ai Sparkles in text-hz-ai-2 with label hz-ai-shimmer, idle Circle), label `hz-caps text-[12.5px] tracking-[0.14em] text-hz-fg-muted`

export interface TooltipProps { content?: React.ReactNode; shortcut?: string[]; side?: "top" | "right" | "bottom" | "left"; children?: React.ReactElement; open?: boolean; defaultOpen?: boolean; delay?: number }
// default content "Run 'InvoiceServiceTest'", shortcut ["⌃","R"], children a ghost IconButton with Play icon
export function Tooltip(p: TooltipProps): JSX.Element; // Radix Tooltip; bg-hz-tooltip text-hz-tooltip-fg text-hz-xs px-2 py-1 rounded-hz-chip shadow-hz-3 hz-overlay-motion; shortcut as muted Kbd-like text on the right
```

**Tests** (`tests/data/primitives.test.tsx`):
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Badge, Tag, ResourceChip, Counter, DeltaPill, Avatar, AvatarStack, StatusDot, StatusPill, Tooltip } from "../../src";

test("StatusPill renders caps label with detail", () => {
  const { container } = render(<StatusPill status="syncing" label="Offline" detail="4 queued" />);
  expect(container.textContent).toContain("Offline · 4 queued");
  expect(container.innerHTML).toContain("hz-caps");
});

test("Badge tone/variant classes", () => {
  const { container, rerender } = render(<Badge tone="success" variant="solid">Passing</Badge>);
  expect(container.innerHTML).toContain("bg-hz-success");
  rerender(<Badge tone="ai" variant="solid">AI</Badge>);
  expect(container.innerHTML).toContain("bg-hz-ai");
});

test("Tag remove button", async () => {
  const onRemove = vi.fn();
  render(<Tag onRemove={onRemove}>infra</Tag>);
  await userEvent.click(screen.getByRole("button", { name: "Remove infra" }));
  expect(onRemove).toHaveBeenCalled();
});

test("ResourceChip derives monogram", () => {
  render(<ResourceChip name="payments service" />);
  expect(screen.getByText("PS")).toBeTruthy();
});

test("Counter caps at max", () => {
  render(<Counter count={250} max={99} />);
  expect(screen.getByText("99+")).toBeTruthy();
});

test("DeltaPill colours delta by sign", () => {
  const { container } = render(<DeltaPill value="12" delta={-3.2} />);
  expect(container.innerHTML).toContain("text-hz-danger-fg");
});

test("Avatar initials are deterministic and AvatarStack overflows", () => {
  const a = render(<Avatar name="Grace Hopper" />).container.innerHTML;
  const b = render(<Avatar name="Grace Hopper" />).container.innerHTML;
  expect(a).toBe(b);
  render(<AvatarStack people={[{ name: "A B" }, { name: "C D" }, { name: "E F" }, { name: "G H" }, { name: "I J" }]} max={3} />);
  expect(screen.getByText("+2")).toBeTruthy();
});

test("StatusDot label", () => {
  render(<StatusDot status="success" label="Deployed" />);
  expect(screen.getByText("Deployed")).toBeTruthy();
});

test("Tooltip shows on open", () => {
  render(<Tooltip open content="Rerun" />);
  expect(screen.getAllByText("Rerun").length).toBeGreaterThan(0);
});
```

Exports: `Badge, Tag, ResourceChip, Counter, DeltaPill, Avatar, AvatarStack, StatusDot, StatusPill, Tooltip` + props. Expected-exports: those 10. Commit: `feat(data): Badge, Tag, ResourceChip, Counter, DeltaPill, Avatar, StatusDot, StatusPill, Tooltip`.

---

### Task 13: Cards and metrics

**Files:** `src/components/data/Card.tsx`, `Stat.tsx`, `Sparkline.tsx`, `PropertyGrid.tsx`, `Timeline.tsx`
**Test:** `tests/data/cards.test.tsx` · **Playground:** `data-cards`, `data-property-grid`, `data-timeline`

**Interfaces:**
```ts
export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevation?: 0 | 1 | 2 | 3 | 4;           // default 1
  interactive?: boolean;                   // hover lifts one elevation level + translateY(-1px)
  padding?: "none" | "sm" | "md" | "lg";   // default "md" (p-4)
  header?: React.ReactNode; title?: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; footer?: React.ReactNode;
  ref?: React.Ref<HTMLDivElement>;
} // default title "Build #1284", description "main · 2m 14s", children a short status paragraph
export function Card(p: CardProps): JSX.Element; // bg-hz-surface rounded-hz-card; elevation → shadow-hz-N (0 = hairline only via ring-1 ring-hz-line)

export interface StatProps { label?: string; value?: React.ReactNode; delta?: number; unit?: string; spark?: number[]; tone?: Tone; icon?: React.ReactNode; className?: string }
// default label "Tokens today", value "184,203", delta 8.1, spark 16-point series
export function Stat(p: StatProps): JSX.Element; // label text-hz-xs uppercase tracking-wide text-hz-fg-subtle; value text-hz-2xl font-semibold hz-tabular; DeltaPill delta; Sparkline under

export interface SparklineProps { data?: number[]; width?: number; height?: number; tone?: "accent" | "success" | "danger" | "ai" | "neutral"; area?: boolean; animate?: boolean; className?: string }
// default 20-point series, 120×32, tone "accent", area true, animate true
export function Sparkline(p: SparklineProps): JSX.Element; // pure SVG path; line stroke 1.5; area gradient to transparent; animate = stroke-dashoffset draw-in over 600ms; last point dot; ai tone uses a linearGradient of ai-1..ai-3 (via CSS vars in stop-color)

export interface PropertyRow { key: string; value: React.ReactNode; mono?: boolean; editable?: boolean; group?: string }
export interface PropertyGridProps { rows?: PropertyRow[]; onValueChange?: (key: string, v: string) => void; className?: string; collapsibleGroups?: boolean }
// default: groups "General" (Name, Type, Visibility) and "Runtime" (Heap, Threads, GC) with realistic values
export function PropertyGrid(p: PropertyGridProps): JSX.Element; // 2-col grid, key text-hz-fg-muted w-2/5, row h-hz-row, hz-hairline-b rows, group headers collapsible with chevron rotate 90° + hz-collapsible-motion; editable values use InlineEdit

export interface TimelineItem { id: string; title: React.ReactNode; time?: string; description?: React.ReactNode; status?: "done" | "active" | "pending" | "error"; icon?: React.ReactNode }
export interface TimelineProps { items?: TimelineItem[]; className?: string }
// default 5 deploy-pipeline events (Checkout, Build, Test, Deploy (active), Smoke test)
export function Timeline(p: TimelineProps): JSX.Element; // vertical rail 1px bg-hz-line, 16px nodes; active node pulses; items slide-up staggered 40ms via style animationDelay
```

**Tests** (`tests/data/cards.test.tsx`):
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Card, Stat, Sparkline, PropertyGrid, Timeline } from "../../src";

test("Card elevation maps to shadow level", () => {
  const { container } = render(<Card elevation={3} title="Deploy" />);
  expect(container.innerHTML).toContain("shadow-hz-3");
  expect(screen.getByText("Deploy")).toBeTruthy();
});

test("Stat renders label, value and delta", () => {
  render(<Stat label="Latency" value="182 ms" delta={-4} />);
  expect(screen.getByText("Latency")).toBeTruthy();
  expect(screen.getByText("182 ms")).toBeTruthy();
});

test("Sparkline draws a path for the data", () => {
  const { container } = render(<Sparkline data={[1, 3, 2, 5]} />);
  const d = container.querySelector("path")!.getAttribute("d")!;
  expect(d.startsWith("M")).toBe(true);
  expect(d.split(/[ML]/).filter(Boolean)).toHaveLength(4);
});

test("PropertyGrid groups collapse", async () => {
  render(<PropertyGrid rows={[{ key: "Heap", value: "2 GB", group: "Runtime" }]} collapsibleGroups />);
  expect(screen.getByText("Heap")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: /Runtime/ }));
  expect(screen.getByRole("button", { name: /Runtime/ }).getAttribute("aria-expanded")).toBe("false");
});

test("Timeline marks the active item", () => {
  render(<Timeline items={[{ id: "a", title: "Build", status: "done" }, { id: "b", title: "Deploy", status: "active" }]} />);
  expect(screen.getByText("Deploy").closest("[data-status]")!.getAttribute("data-status")).toBe("active");
});
```

Exports: `Card, Stat, Sparkline, PropertyGrid, Timeline` + types (`PropertyRow`, `TimelineItem`). Expected-exports: those 5. Commit: `feat(data): Card, Stat, Sparkline, PropertyGrid, Timeline`.

---

### Task 14: Tree and TrackList

**Files:** `src/components/data/Tree.tsx`, `TrackList.tsx`
**Test:** `tests/data/tree.test.tsx` · **Playground:** `data-tree`, `data-glide-list`

**Interfaces:**
```ts
export interface TreeNode {
  id: string; label: React.ReactNode; kind?: FileKind; icon?: React.ReactNode;
  children?: TreeNode[]; status?: "none" | "modified" | "added" | "deleted" | "conflict" | "ignored";
  meta?: React.ReactNode; badge?: React.ReactNode; disabled?: boolean;
}
export interface TreeProps {
  nodes?: TreeNode[];                                   // default: kotlin-service project tree (module, src/main/kotlin/…, resources, test, build.gradle.kts, README.md)
  expanded?: string[]; defaultExpanded?: string[]; onExpandedChange?: (ids: string[]) => void;
  selected?: string; defaultSelected?: string; onSelectedChange?: (id: string) => void;
  onActivate?: (node: TreeNode) => void;               // Enter / double-click
  focused?: boolean;                                    // false → inactive selection colour; default true
  indentGuides?: boolean;                               // default true
  className?: string; "aria-label"?: string;
}
export function Tree(p: TreeProps): JSX.Element;
```
Behaviour: `role="tree"`, items `role="treeitem"` with `aria-level`, `aria-expanded`, `aria-selected`; roving tabindex; keys ArrowDown/Up move, ArrowRight expands/enters child, ArrowLeft collapses/goes to parent, Home/End, Enter activates, typeahead on first letter. Children container uses Radix Collapsible `hz-collapsible-motion`; chevron rotates 90° with `hz-transition`.

Visual contract: rows `h-hz-row rounded-[8px]` inset 6px from the panel edges, hover via the shared sunken glide, pl computed by depth (12px base + 16px per level, via inline `style={{ paddingLeft }}` — numeric style, not a class), label `text-hz-base`, icon from `FileIcon kind` unless `icon`. Selected focused `bg-hz-selected`, unfocused `bg-hz-selected-inactive`; hover `bg-hz-hover`. VCS colours: modified `text-hz-vcs-modified`, added `text-hz-vcs-added`, deleted `text-hz-vcs-deleted line-through`, conflict `text-hz-vcs-conflict`, ignored `text-hz-fg-subtle`. Indent guides: 1px `bg-hz-line-soft` vertical lines per level.

```ts
export interface TrackItem { id: string; label: React.ReactNode; icon?: React.ReactNode; description?: React.ReactNode; trailing?: React.ReactNode; disabled?: boolean }
export interface TrackListProps {
  items?: TrackItem[];                                 // default: 6 recent projects with paths
  value?: string; defaultValue?: string; onValueChange?: (id: string) => void;
  onActivate?: (id: string) => void; className?: string; "aria-label"?: string; dense?: boolean;
}
export function TrackList(p: TrackListProps): JSX.Element;
```
Behaviour: `role="listbox"`; a single absolutely-positioned highlight (a sunken well: `bg-hz-key-down shadow-hz-key-down rounded-hz-control`) glides to the hovered/focused row (implemented as `src/lib/useGlide.ts`, reused by menus, Tree and Sidebar) (transform translateY + height transition `--hz-dur-2 --hz-ease-out`), fading out when the pointer leaves; the selected row has `bg-hz-selected` beneath; ArrowUp/Down/Enter.

**Tests** (`tests/data/tree.test.tsx`):
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Tree, TrackList } from "../../src";

const nodes = [
  { id: "src", label: "src", kind: "folder" as const, children: [
    { id: "a", label: "App.tsx", kind: "tsx" as const },
    { id: "b", label: "main.ts", kind: "ts" as const, status: "modified" as const },
  ]},
  { id: "readme", label: "README.md", kind: "md" as const },
];

test("tree semantics and keyboard expand/collapse", async () => {
  const onExpandedChange = vi.fn();
  render(<Tree nodes={nodes} defaultExpanded={[]} onExpandedChange={onExpandedChange} aria-label="Project" />);
  const src = screen.getByRole("treeitem", { name: /src/ });
  expect(src.getAttribute("aria-expanded")).toBe("false");
  src.focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(onExpandedChange).toHaveBeenLastCalledWith(["src"]);
  expect(screen.getByRole("treeitem", { name: /App.tsx/ })).toBeTruthy();
  await userEvent.keyboard("{ArrowLeft}");
  expect(onExpandedChange).toHaveBeenLastCalledWith([]);
});

test("selection and activation", async () => {
  const onSelectedChange = vi.fn();
  const onActivate = vi.fn();
  render(<Tree nodes={nodes} defaultExpanded={["src"]} onSelectedChange={onSelectedChange} onActivate={onActivate} aria-label="P" />);
  await userEvent.click(screen.getByRole("treeitem", { name: /main.ts/ }));
  expect(onSelectedChange).toHaveBeenCalledWith("b");
  await userEvent.keyboard("{Enter}");
  expect(onActivate).toHaveBeenCalledWith(expect.objectContaining({ id: "b" }));
});

test("modified status colour", () => {
  const { container } = render(<Tree nodes={nodes} defaultExpanded={["src"]} />);
  expect(container.innerHTML).toContain("text-hz-vcs-modified");
});

test("TrackList selects with keyboard", async () => {
  const onValueChange = vi.fn();
  render(<TrackList items={[{ id: "1", label: "One" }, { id: "2", label: "Two" }]} onValueChange={onValueChange} aria-label="L" />);
  screen.getByRole("option", { name: "One" }).focus();
  await userEvent.keyboard("{ArrowDown}{Enter}");
  expect(onValueChange).toHaveBeenLastCalledWith("2");
});
```

Exports: `Tree, TrackList` + types (`TreeNode`, `TrackItem`, props). Expected-exports: those 2. Commit: `feat(data): Tree with keyboard navigation and TrackList`.

---

### Task 15: Tables

**Files:** `src/components/data/DataGrid.tsx`, `ResourceTable.tsx`, `FilteredTable.tsx`, `ChangeTable.tsx`
**Test:** `tests/data/tables.test.tsx` · **Playground:** `data-grid`, `data-records`, `data-filter-table`, `data-diff-table`

**Interfaces:**
```ts
export interface Column<Row> {
  key: string; header: React.ReactNode; width?: number; minWidth?: number; align?: "left" | "right" | "center";
  sortable?: boolean; mono?: boolean; render?: (row: Row) => React.ReactNode; accessor?: (row: Row) => string | number;
}
export type SortState = { key: string; dir: "asc" | "desc" } | null;
export interface DataGridProps<Row extends { id: string }> {
  columns?: Column<Row>[]; rows?: Row[];                        // default: 12 test-run rows (name, status Badge, duration, owner Avatar, updated)
  sort?: SortState; defaultSort?: SortState; onSortChange?: (s: SortState) => void;
  selectable?: boolean; selected?: string[]; defaultSelected?: string[]; onSelectedChange?: (ids: string[]) => void;
  resizableColumns?: boolean; stickyHeader?: boolean; density?: "compact" | "comfortable"; maxHeight?: number | string;
  loading?: boolean; emptyState?: React.ReactNode; onRowActivate?: (row: Row) => void; className?: string;
}
export function DataGrid<Row extends { id: string }>(p: DataGridProps<Row>): JSX.Element;
```
Behaviour: `role="grid"`; header buttons toggle asc → desc → none with a sort arrow that rotates; checkbox column with select-all (indeterminate when partial); column resize handle on header right edge (pointer drag, min 60px); sticky header with `hz-hairline-b bg-hz-panel/…` backdrop; loading shows 6 Skeleton rows; rows `h-hz-list-row`, hover `bg-hz-hover`, selected `bg-hz-selected`; rows fade in on data change.

```ts
export interface ResourceTableProps { rows?: { id: string; name: string; type: string; status: "ok" | "warn" | "error" | "syncing"; updated: string; size?: string }[]; fill?: boolean; className?: string }
export function ResourceTable(p: ResourceTableProps): JSX.Element; // compact resource listing, syncing rows show a pulsing StatusDot and a shimmer over the row once

export interface FilterChip { id: string; field: string; op: string; value: string }
export interface FilteredTableProps<Row extends { id: string }> { columns?: Column<Row>[]; rows?: Row[]; filters?: FilterChip[]; defaultFilters?: FilterChip[]; onFiltersChange?: (f: FilterChip[]) => void; className?: string }
export function FilteredTable<Row extends { id: string }>(p: FilteredTableProps<Row>): JSX.Element; // filter bar (chips "status is failing" with remove, "+ Filter" DropdownMenu of fields) above a DataGrid; filtering by substring on the chip's field

export interface DiffRow { id: string; field: string; before: React.ReactNode; after: React.ReactNode; change: "added" | "removed" | "modified" | "unchanged" }
export interface ChangeTableProps { rows?: DiffRow[]; showUnchanged?: boolean; className?: string } // default 6 config-change rows
export function ChangeTable(p: ChangeTableProps): JSX.Element; // 3 cols field/before/after; removed before cell bg-hz-danger-tint line-through, added after cell bg-hz-success-tint, modified both tinted; change marker bar on the left (2px) in vcs colours
```

**Tests** (`tests/data/tables.test.tsx`):
```tsx
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DataGrid, ResourceTable, FilteredTable, ChangeTable } from "../../src";

type R = { id: string; name: string; ms: number };
const cols = [
  { key: "name", header: "Name", sortable: true, accessor: (r: R) => r.name },
  { key: "ms", header: "Duration", sortable: true, align: "right" as const, accessor: (r: R) => r.ms },
];
const rows: R[] = [{ id: "1", name: "b", ms: 30 }, { id: "2", name: "a", ms: 10 }, { id: "3", name: "c", ms: 20 }];

test("DataGrid sorts asc then desc", async () => {
  render(<DataGrid columns={cols} rows={rows} />);
  await userEvent.click(screen.getByRole("button", { name: /Name/ }));
  let cells = screen.getAllByRole("row").slice(1).map((r) => within(r).getAllByRole("gridcell")[0].textContent);
  expect(cells).toEqual(["a", "b", "c"]);
  await userEvent.click(screen.getByRole("button", { name: /Name/ }));
  cells = screen.getAllByRole("row").slice(1).map((r) => within(r).getAllByRole("gridcell")[0].textContent);
  expect(cells).toEqual(["c", "b", "a"]);
});

test("DataGrid select-all goes indeterminate on partial selection", async () => {
  const onSelectedChange = vi.fn();
  render(<DataGrid columns={cols} rows={rows} selectable onSelectedChange={onSelectedChange} />);
  const boxes = screen.getAllByRole("checkbox");
  await userEvent.click(boxes[1]);
  expect(onSelectedChange).toHaveBeenLastCalledWith([expect.any(String)]);
  expect(boxes[0].getAttribute("aria-checked")).toBe("mixed");
  await userEvent.click(boxes[0]);
  expect(onSelectedChange).toHaveBeenLastCalledWith(["1", "2", "3"]);
});

test("DataGrid empty state", () => {
  render(<DataGrid columns={cols} rows={[]} emptyState="No runs yet" />);
  expect(screen.getByText("No runs yet")).toBeTruthy();
});

test("ResourceTable renders defaults", () => {
  render(<ResourceTable />);
  expect(screen.getAllByRole("row").length).toBeGreaterThan(3);
});

test("FilteredTable removes a filter chip", async () => {
  const onFiltersChange = vi.fn();
  render(<FilteredTable columns={cols} rows={rows} defaultFilters={[{ id: "f", field: "name", op: "contains", value: "a" }]} onFiltersChange={onFiltersChange} />);
  expect(screen.getAllByRole("row")).toHaveLength(2);
  await userEvent.click(screen.getByRole("button", { name: /Remove filter/ }));
  expect(onFiltersChange).toHaveBeenCalledWith([]);
});

test("ChangeTable marks changes", () => {
  const { container } = render(<ChangeTable rows={[{ id: "1", field: "replicas", before: "2", after: "4", change: "modified" }]} />);
  expect(container.innerHTML).toContain("bg-hz-success-tint");
});
```

Exports: `DataGrid, ResourceTable, FilteredTable, ChangeTable` + types (`Column`, `SortState`, `FilterChip`, `DiffRow`, props). Expected-exports: those 4. Commit: `feat(data): DataGrid, ResourceTable, FilteredTable, ChangeTable`.

---

### Task 16: Feedback

**Files:** `src/components/feedback/Toast.tsx`, `Banner.tsx`, `InlineAlert.tsx`, `Progress.tsx`, `Skeleton.tsx`, `EmptyState.tsx`, `Loader.tsx`, `ProgressSteps.tsx`, `ConfirmPopover.tsx`, `ErrorCard.tsx`
**Test:** `tests/feedback/feedback.test.tsx` · **Playground:** `feedback-toasts`, `feedback-alerts`, `feedback-progress`, `feedback-loading`, `feedback-empty`

**Interfaces:**
```ts
export interface ToastOptions { title: React.ReactNode; description?: React.ReactNode; tone?: Tone; action?: { label: string; onClick: () => void }; duration?: number; icon?: React.ReactNode; id?: string }
export const toast: {
  (opts: ToastOptions): string;                   // returns id
  success(title: React.ReactNode, opts?: Omit<ToastOptions, "title" | "tone">): string;
  error(title: React.ReactNode, opts?: Omit<ToastOptions, "title" | "tone">): string;
  ai(title: React.ReactNode, opts?: Omit<ToastOptions, "title" | "tone">): string;
  dismiss(id?: string): void;
  promise<T>(p: Promise<T>, msgs: { loading: React.ReactNode; success: React.ReactNode; error: React.ReactNode }): Promise<T>;
};
export interface ToasterProps { position?: "bottom-right" | "top-right" | "bottom-left" | "top-center"; max?: number; demo?: boolean; className?: string }
// demo defaults to false; demo=true renders 3 static sample toasts (success, ai, error with action) for previews and screenshots.
// Zero-prop render must still exceed the smoke test's 40-char floor: the empty region renders its wrapper div with classes and aria attributes.
export function Toaster(p: ToasterProps): JSX.Element;
```
Toast behaviour: module-level store (subscribe/emit) so `toast()` works anywhere under a mounted `Toaster`; notification-card style: `bg-hz-raised shadow-hz-3 rounded-hz-card w-[360px] p-3`, tone icon left, title `font-medium`, description `text-hz-fg-muted`, action as ghost Button; enter `hz-animate-slide-up`, exit fade; stacked with 8px gap, newest at the bottom; hover pauses auto-dismiss (default 5000ms; `tone: "ai"` toasts get a 2px `bg-hz-ai` left accent bar); `role="status"` region `aria-live="polite"`.

```ts
export interface BannerProps { tone?: Tone; title?: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode; onDismiss?: () => void; className?: string }
// default tone "info", title "Indexing paused", children "Updating project dependencies. Some features are limited."
export function Banner(p: BannerProps): JSX.Element; // full-width strip bg-hz-<tone>-tint text-hz-<tone>-fg, px-4 py-2, dismiss X; collapses out on dismiss

export interface InlineAlertProps { tone?: Tone; title?: React.ReactNode; children?: React.ReactNode; icon?: React.ReactNode; className?: string }
// default tone "warning", title "Unsaved changes", children "3 files have changes that aren't committed."
export function InlineAlert(p: InlineAlertProps): JSX.Element; // rounded-hz-card p-3 bg-hz-<tone>-tint with 1px ring of the tone at 25%; role="alert" for danger, "status" otherwise

export interface ProgressBarProps { value?: number; max?: number; indeterminate?: boolean; tone?: "accent" | "success" | "warning" | "danger" | "ai"; size?: "xs" | "sm" | "md"; label?: React.ReactNode; showValue?: boolean; className?: string }
// default value 62, label "Indexing…", showValue true
export function ProgressBar(p: ProgressBarProps): JSX.Element; // track bg-hz-inset rounded-full (2/4/6px); fill width transition 260ms; indeterminate = 40% segment hz-animate-indeterminate; ai tone bg-hz-ai with shimmer overlay; role="progressbar"
export interface ProgressRingProps { value?: number; size?: number; stroke?: number; tone?: ProgressBarProps["tone"]; indeterminate?: boolean; children?: React.ReactNode; className?: string } // default 72, 32, 3
export function ProgressRing(p: ProgressRingProps): JSX.Element; // svg circle dashoffset transition; center slot (default percentage)

export interface SkeletonProps { width?: number | string; height?: number | string; radius?: "chip" | "control" | "card" | "full"; lines?: number; className?: string } // default lines 3 (paragraph)
export function Skeleton(p: SkeletonProps): JSX.Element; // hz-animate-skeleton; lines → last line 60% width

export interface EmptyStateProps { icon?: React.ReactNode; title?: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; size?: "sm" | "md"; className?: string }
// default icon Inbox, title "No problems found", description "Run inspections to analyze the project.", actions primary "Run inspections"
export function EmptyState(p: EmptyStateProps): JSX.Element; // centered; icon in a 40px rounded-hz-card bg-hz-inset tile; fade-up on mount

export interface LoaderProps { variant?: "wave" | "dots" | "orbit" | "arc"; label?: React.ReactNode; tone?: "accent" | "ai"; className?: string } // default "wave", label "Loading workspace"
export function Loader(p: LoaderProps): JSX.Element; // HorizonUI's own loaders: wave = 4 bars (3×14px) scaling 0.35→1 staggered 120ms (hz-wave keyframe); dots = 3 dots staggered pulse; orbit = 2 dots orbiting a ring; arc = 270° arc sweeping around a faint track; label hz-shimmer-text (or hz-ai-shimmer when tone ai)

export interface ProgressStep { id: string; label: React.ReactNode; description?: React.ReactNode; status: "done" | "active" | "pending" | "error" }
export interface ProgressStepsProps { steps?: ProgressStep[]; orientation?: "horizontal" | "vertical"; className?: string }
// default: Resolve dependencies (done), Compile (done), Run tests (active), Package (pending)
export function ProgressSteps(p: ProgressStepsProps): JSX.Element; // nodes connected by lines that fill (width/height transition) as steps complete; active node spinner

export interface ConfirmPopoverProps { title?: React.ReactNode; description?: React.ReactNode; confirmLabel?: string; cancelLabel?: string; tone?: "danger" | "accent"; onConfirm?: () => void; children?: React.ReactElement; open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void }
// default title "Delete branch feature/rate-table?", description "This can't be undone.", confirmLabel "Delete", tone "danger", children a danger ghost Button "Delete branch"
export function ConfirmPopover(p: ConfirmPopoverProps): JSX.Element; // Radix Popover, compact card with two buttons

export interface ErrorCardProps { title?: React.ReactNode; message?: React.ReactNode; stack?: string; onRetry?: () => void; onReport?: () => void; className?: string }
// default title "Build failed", message "Unresolved reference: RateTable", stack 6-line Kotlin stack
export function ErrorCard(p: ErrorCardProps): JSX.Element; // Card with danger icon, message, collapsible mono stack trace (Collapsible), Retry + Copy buttons
```

**Tests** (`tests/feedback/feedback.test.tsx`):
```tsx
import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Toaster, toast, Banner, InlineAlert, ProgressBar, ProgressRing, Skeleton, EmptyState, Loader, ProgressSteps, ConfirmPopover, ErrorCard } from "../../src";

test("toast() pushes into a mounted Toaster and dismisses", async () => {
  render(<Toaster />);
  let id = "";
  act(() => { id = toast.success("Pushed 3 commits"); });
  expect(await screen.findByText("Pushed 3 commits")).toBeTruthy();
  act(() => toast.dismiss(id));
});

test("toast action fires", async () => {
  const onClick = vi.fn();
  render(<Toaster />);
  act(() => { toast({ title: "Update available", action: { label: "Restart", onClick } }); });
  await userEvent.click(await screen.findByRole("button", { name: "Restart" }));
  expect(onClick).toHaveBeenCalled();
});

test("Banner dismiss", async () => {
  const onDismiss = vi.fn();
  render(<Banner onDismiss={onDismiss} />);
  await userEvent.click(screen.getByRole("button", { name: /dismiss/i }));
  expect(onDismiss).toHaveBeenCalled();
});

test("InlineAlert danger uses role alert", () => {
  render(<InlineAlert tone="danger" title="Failed" />);
  expect(screen.getByRole("alert")).toBeTruthy();
});

test("ProgressBar aria values and indeterminate", () => {
  const { rerender } = render(<ProgressBar value={40} />);
  expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("40");
  rerender(<ProgressBar indeterminate />);
  expect(screen.getByRole("progressbar").hasAttribute("aria-valuenow")).toBe(false);
});

test("ProgressRing shows percentage", () => {
  render(<ProgressRing value={72} />);
  expect(screen.getByText("72%")).toBeTruthy();
});

test("Skeleton lines", () => {
  const { container } = render(<Skeleton lines={4} />);
  expect(container.querySelectorAll(".hz-animate-skeleton")).toHaveLength(4);
});

test("EmptyState, Loader, ProgressSteps, ErrorCard defaults", () => {
  render(<><EmptyState /><Loader /><ProgressSteps /><ErrorCard /></>);
  expect(screen.getByText("No problems found")).toBeTruthy();
  expect(screen.getByText("Loading workspace")).toBeTruthy();
  expect(screen.getByText("Run tests")).toBeTruthy();
  expect(screen.getByText("Build failed")).toBeTruthy();
});

test("ConfirmPopover confirms", async () => {
  const onConfirm = vi.fn();
  render(<ConfirmPopover onConfirm={onConfirm} />);
  await userEvent.click(screen.getByRole("button", { name: "Delete branch" }));
  await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
  expect(onConfirm).toHaveBeenCalled();
});
```

Exports: `Toaster, toast, Banner, InlineAlert, ProgressBar, ProgressRing, Skeleton, EmptyState, Loader, ProgressSteps, ConfirmPopover, ErrorCard` + types. Expected-exports: those minus `toast` (lowercase). Playground `feedback-toasts` renders `<Toaster demo />` plus buttons that call each toast variant. Commit: `feat(feedback): toasts, alerts, progress, skeleton, empty/loading states, confirm, error card`.

- [ ] **Wave 3 review gate:** Opus reviewer with spec, `docs/decisions.md`, `sketch/v5.html`, Tasks 12–16, wave diff, `screenshots/data-*` + `screenshots/feedback-*`. Fix, re-verify, commit `fix: wave 3 review findings`.

---

## Wave 4 — Overlays and navigation

Shared overlay surface (use a local `overlaySurface` literal string in each file, not a runtime-built class): dialogs/popovers `bg-hz-overlay text-hz-fg rounded-hz-card shadow-hz-3 hz-overlay-motion`; **menus and the palette are trays**: `hz-tray rounded-hz-tray p-2 min-w-[240px] hz-overlay-motion`. Menu items `h-hz-list-row px-3 rounded-[11px] text-hz-md gap-3`; highlighted item sinks (`data-[highlighted]:bg-hz-key-down data-[highlighted]:shadow-hz-key-down`), disabled `text-hz-fg-disabled`; shortcut right-aligned `font-hz-mono text-[12px] text-hz-fg-subtle`; separators are horizontal grooves (`h-[2px] bg-hz-groove-h mx-2.5 my-2 rounded-full`); labels `hz-caps text-[11px] text-hz-fg-subtle px-3 pt-3 pb-1.5`. Match `sketch/v5.html` "Tactile surfaces" (context menu) in both themes. All overlay contents render through `Portal` so theme is preserved.

### Task 17: Dialog, Sheet, Popover, HoverCard

**Files:** `src/components/overlays/Dialog.tsx`, `Sheet.tsx`, `Popover.tsx`, `HoverCard.tsx`
**Test:** `tests/overlays/dialogs.test.tsx` · **Playground:** `overlays-dialog`, `overlays-popover`

**Interfaces:**
```ts
export interface DialogProps {
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void;
  trigger?: React.ReactElement;                 // default Button "Open dialog"
  title?: React.ReactNode; description?: React.ReactNode; children?: React.ReactNode; footer?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";              // 400 / 520 / 680 / 880 px; default "md"
  dismissible?: boolean;                        // close button + escape + outside click; default true
  className?: string;
} // default title "Rename file", description "Update references in 4 files.", children a FormField+TextField, footer Cancel + primary Rename
export function Dialog(p: DialogProps): JSX.Element; // Radix Dialog; overlay bg-hz-scrim hz-animate-fade-in (backdrop-blur-[2px]); content bg-hz-overlay rounded-hz-window shadow-hz-4, pop-in from 0.96; header p-5 pb-3, body px-5, footer p-4 hz-hairline-t bg-hz-panel rounded-b-hz-window flex justify-end gap-2

export interface SheetProps extends Omit<DialogProps, "size"> { side?: "right" | "left" | "bottom"; width?: number } // default side right, width 420
export function Sheet(p: SheetProps): JSX.Element; // slides in from the side (translateX 100% → 0, --hz-dur-3 --hz-ease-out); full-height panel bg-hz-overlay shadow-hz-4

export interface PopoverProps {
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void;
  trigger?: React.ReactElement; children?: React.ReactNode; side?: "top" | "right" | "bottom" | "left"; align?: "start" | "center" | "end";
  arrow?: boolean; width?: number; className?: string;
} // default trigger IconButton "Filter", children a small filter form
export function Popover(p: PopoverProps): JSX.Element;

export interface HoverCardProps { trigger?: React.ReactElement; children?: React.ReactNode; openDelay?: number; side?: PopoverProps["side"]; className?: string }
// default trigger ResourceChip, children a profile/service card (name, description, 3 stats)
export function HoverCard(p: HoverCardProps): JSX.Element;
```

**Tests** (`tests/overlays/dialogs.test.tsx`):
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Dialog, Sheet, Popover, HoverCard } from "../../src";

test("Dialog opens from trigger, is labelled, closes on Escape", async () => {
  const onOpenChange = vi.fn();
  render(<Dialog onOpenChange={onOpenChange} />);
  await userEvent.click(screen.getByRole("button", { name: "Open dialog" }));
  const dialog = await screen.findByRole("dialog", { name: "Rename file" });
  expect(dialog).toBeTruthy();
  await userEvent.keyboard("{Escape}");
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
});

test("Sheet renders side panel when open", () => {
  render(<Sheet open title="Settings" />);
  expect(screen.getByRole("dialog", { name: "Settings" }).getAttribute("data-side")).toBe("right");
});

test("Popover opens", async () => {
  render(<Popover trigger={<button>Open</button>}>Filters here</Popover>);
  await userEvent.click(screen.getByRole("button", { name: "Open" }));
  expect(await screen.findByText("Filters here")).toBeTruthy();
});

test("HoverCard renders its trigger", () => {
  render(<HoverCard />);
  expect(screen.getByText("payments-service")).toBeTruthy();
});
```

Exports: `Dialog, Sheet, Popover, HoverCard` + props. Expected-exports: those 4. Playground renders each with `defaultOpen` in single-section mode so screenshots show the open state. Commit: `feat(overlays): Dialog, Sheet, Popover, HoverCard`.

---

### Task 18: Menus

**Files:** `src/components/overlays/Menu.tsx` (shared item renderer), `DropdownMenu.tsx`, `ContextMenu.tsx`
**Test:** `tests/overlays/menus.test.tsx` · **Playground:** `overlays-menus`

**Interfaces:**
```ts
export type MenuItem =
  | { type?: "item"; id: string; label: React.ReactNode; icon?: React.ReactNode; shortcut?: string; disabled?: boolean; danger?: boolean; onSelect?: () => void }
  | { type: "checkbox"; id: string; label: React.ReactNode; checked: boolean; onCheckedChange?: (v: boolean) => void; shortcut?: string }
  | { type: "radio"; id: string; value: string; options: { value: string; label: React.ReactNode }[]; onValueChange?: (v: string) => void }
  | { type: "submenu"; id: string; label: React.ReactNode; icon?: React.ReactNode; items: MenuItem[] }
  | { type: "separator"; id: string }
  | { type: "label"; id: string; label: React.ReactNode };
export interface DropdownMenuProps {
  items?: MenuItem[];                 // default: an editor "More actions" menu (Copy Path ⌥⌘C, Copy Reference, Reveal in Finder, submenu "Refactor" → Rename ⇧F6/Extract Method/Inline, separator, checkbox "Soft-wrap", separator, danger "Delete")
  trigger?: React.ReactElement;       // default IconButton MoreVertical "More actions"
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void;
  align?: "start" | "center" | "end"; side?: "top" | "right" | "bottom" | "left"; className?: string;
}
export function DropdownMenu(p: DropdownMenuProps): JSX.Element;
export interface ContextMenuProps { items?: MenuItem[]; children?: React.ReactNode; className?: string } // default children: a dashed "Right-click here" target area
export function ContextMenu(p: ContextMenuProps): JSX.Element;
```
Behaviour: both render the same `MenuItem[]` via `Menu.tsx` helpers mapping to Radix `DropdownMenu.*` / `ContextMenu.*` (checkbox items show a check indicator, radio items a dot, submenus a ChevronRight and open on hover/ArrowRight).

**Tests** (`tests/overlays/menus.test.tsx`):
```tsx
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DropdownMenu, ContextMenu } from "../../src";

test("DropdownMenu selects an item", async () => {
  const onSelect = vi.fn();
  render(<DropdownMenu items={[{ id: "a", label: "Copy Path", shortcut: "⌥⌘C", onSelect }]} />);
  await userEvent.click(screen.getByRole("button", { name: "More actions" }));
  await userEvent.click(await screen.findByRole("menuitem", { name: /Copy Path/ }));
  expect(onSelect).toHaveBeenCalled();
});

test("checkbox item toggles", async () => {
  const onCheckedChange = vi.fn();
  render(<DropdownMenu defaultOpen items={[{ type: "checkbox", id: "w", label: "Soft-wrap", checked: false, onCheckedChange }]} />);
  await userEvent.click(await screen.findByRole("menuitemcheckbox", { name: "Soft-wrap" }));
  expect(onCheckedChange).toHaveBeenCalledWith(true);
});

test("ContextMenu opens on contextmenu", async () => {
  render(<ContextMenu items={[{ id: "r", label: "Rename" }]}><div>target</div></ContextMenu>);
  fireEvent.contextMenu(screen.getByText("target"));
  expect(await screen.findByRole("menuitem", { name: "Rename" })).toBeTruthy();
});
```

Exports: `DropdownMenu, ContextMenu` + `MenuItem` + props. Expected-exports: those 2. Commit: `feat(overlays): DropdownMenu and ContextMenu with submenus, checkbox and radio items`.

---

### Task 19: CommandPalette

**Files:** `src/components/overlays/CommandPalette.tsx`, `src/lib/fuzzy.ts`
**Test:** `tests/overlays/command-palette.test.tsx`, `tests/lib/fuzzy.test.ts` · **Playground:** `overlays-command-palette`

**Interfaces:**
```ts
// src/lib/fuzzy.ts
export function fuzzyMatch(query: string, text: string): { score: number; ranges: [number, number][] } | null;
// subsequence match, case-insensitive; score rewards consecutive runs and word-start hits; ranges are [start, endExclusive] for highlighting

export interface CommandItem { id: string; label: string; group?: string; kind?: FileKind; icon?: React.ReactNode; detail?: string; shortcut?: string[]; onSelect?: () => void }
export interface CommandPaletteProps {
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void;
  items?: CommandItem[];                      // default: mix of Files, Symbols, Actions (20 items)
  tabs?: string[];                            // default ["All","Files","Symbols","Actions"]; "All" shows everything, others filter by group
  query?: string; defaultQuery?: string; onQueryChange?: (q: string) => void;
  placeholder?: string;                       // default "Search files, symbols and actions"
  hotkey?: boolean;                           // registers ⌘K / Ctrl+K on window to open; default true
  footer?: React.ReactNode;                   // default "↵ open · ⇧↵ open in split · esc close"
  inline?: boolean;                           // render as an in-flow panel (no dialog) — for previews/screenshots
  className?: string;
}
export function CommandPalette(p: CommandPaletteProps): JSX.Element;
```
Behaviour: Radix Dialog (unless `inline`) positioned at 18vh from top, width 560; the panel is a tray (`hz-tray rounded-hz-tray p-2`); the search input is a 48px well (`hz-well rounded-[14px]`, 16px text) with a Search icon and a ⌘K `Kbd` keycap on the right; an optional pill Tabs strip beneath; results grouped with `hz-caps text-[11px] text-hz-fg-subtle` section headers showing a right-aligned count; rows `h-hz-palette-row rounded-[12px] text-[14.5px]` with icon, label, and right-aligned mono-caps metadata or mono shortcut; the active row sinks (`bg-hz-key-down shadow-hz-key-down`) and shows an ↵ keycap; matched characters are `font-semibold underline decoration-hz-success decoration-2 underline-offset-4`; ArrowUp/Down moves active (scrolls into view), Enter selects (calls `onSelect`, closes), Tab/⇧Tab cycles tabs; `role="combobox"` input controlling `role="listbox"`; results list max 420px `hz-scrollbar`; empty state "No results for “q”".

**Tests** (`tests/lib/fuzzy.test.ts`):
```ts
import { fuzzyMatch } from "../../src/lib/fuzzy";

test("subsequence match with ranges", () => {
  const m = fuzzyMatch("isvc", "InvoiceService.kt")!;
  expect(m).not.toBeNull();
  expect(m.ranges[0][0]).toBe(0);
});
test("no match returns null", () => { expect(fuzzyMatch("xyz", "InvoiceService")).toBeNull(); });
test("word-start and consecutive hits score higher", () => {
  expect(fuzzyMatch("rt", "RateTable")!.score).toBeGreaterThan(fuzzyMatch("rt", "carrot")!.score);
});
```

(`tests/overlays/command-palette.test.tsx`):
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CommandPalette } from "../../src";

const items = [
  { id: "1", label: "InvoiceService.kt", group: "Files", kind: "kotlin" as const },
  { id: "2", label: "RateTable.kt", group: "Files", kind: "kotlin" as const },
  { id: "3", label: "Reformat Code", group: "Actions", shortcut: ["⌥", "⌘", "L"] },
];

test("filters by query and selects with Enter", async () => {
  const onSelect = vi.fn();
  render(<CommandPalette inline items={items.map((i) => (i.id === "2" ? { ...i, onSelect } : i))} />);
  const input = screen.getByRole("combobox");
  await userEvent.type(input, "rate");
  expect(screen.getAllByRole("option")).toHaveLength(1);
  await userEvent.keyboard("{Enter}");
  expect(onSelect).toHaveBeenCalled();
});

test("tabs filter by group", async () => {
  render(<CommandPalette inline items={items} />);
  await userEvent.click(screen.getByRole("tab", { name: "Actions" }));
  expect(screen.getAllByRole("option")).toHaveLength(1);
});

test("⌘K opens the dialog", async () => {
  const onOpenChange = vi.fn();
  render(<CommandPalette items={items} onOpenChange={onOpenChange} />);
  await userEvent.keyboard("{Meta>}k{/Meta}");
  expect(onOpenChange).toHaveBeenCalledWith(true);
});
```

Exports: `CommandPalette`, `fuzzyMatch`, `CommandItem`, props. Expected-exports: `"CommandPalette"`. Commit: `feat(overlays): CommandPalette with fuzzy matching`.

---

### Task 20: Navigation

**Files:** `src/components/overlays/Tabs.tsx`, `Accordion.tsx`, `Collapsible.tsx`, `Breadcrumbs.tsx`, `Pagination.tsx`, `Sidebar.tsx`, `Stepper.tsx`, `ActionBar.tsx`
**Test:** `tests/overlays/navigation.test.tsx` · **Playground:** `nav-tabs`, `nav-accordion`, `nav-sidebar`, `nav-misc`

**Interfaces:**
```ts
export interface TabItem { value: string; label: React.ReactNode; icon?: React.ReactNode; count?: number; disabled?: boolean; closable?: boolean }
export interface TabsProps {
  items?: TabItem[];                       // default Overview / Changes (count 12) / Checks / Files
  value?: string; defaultValue?: string; onValueChange?: (v: string) => void;
  variant?: "underline" | "pill";          // default "pill"
  size?: "sm" | "md"; children?: React.ReactNode; // children = content keyed by value via TabPanel
  className?: string; "aria-label"?: string;
}
export function Tabs(p: TabsProps): JSX.Element;       // Radix Tabs; pill (default): well track (hz-well rounded-full) with a sliding keycap indicator (bg-hz-key shadow-hz-key rounded-full); underline (dense chrome): 2px indicator (rounded-full bg-hz-accent) sliding between triggers (measured left/width, transition --hz-dur-2)
export function TabPanel(p: { value: string; children?: React.ReactNode; className?: string }): JSX.Element; // fade-in on activation

export interface AccordionItem { value: string; title: React.ReactNode; content: React.ReactNode; icon?: React.ReactNode; meta?: React.ReactNode }
export interface AccordionProps { items?: AccordionItem[]; type?: "single" | "multiple"; value?: string[]; defaultValue?: string[]; onValueChange?: (v: string[]) => void; variant?: "plain" | "card"; className?: string }
// default 4 settings sections, defaultValue ["editor"]
export function Accordion(p: AccordionProps): JSX.Element; // Radix Accordion; content hz-collapsible-motion; chevron rotates 180°

export interface CollapsibleProps { title?: React.ReactNode; children?: React.ReactNode; open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void; meta?: React.ReactNode; className?: string }
// default title "Advanced options", defaultOpen false
export function Collapsible(p: CollapsibleProps): JSX.Element;

export interface BreadcrumbItem { label: React.ReactNode; href?: string; icon?: React.ReactNode; onClick?: () => void }
export interface BreadcrumbsProps { items?: BreadcrumbItem[]; maxItems?: number; className?: string } // default kotlin-service › src › main › kotlin › InvoiceService.kt, maxItems 4 → middle collapses to "…" DropdownMenu
export function Breadcrumbs(p: BreadcrumbsProps): JSX.Element;

export interface PaginationProps { page?: number; defaultPage?: number; pageCount?: number; onPageChange?: (p: number) => void; siblings?: number; className?: string } // default page 3, pageCount 12
export function Pagination(p: PaginationProps): JSX.Element; // prev/next IconButtons, page buttons with ellipses; current bg-hz-selected text-hz-accent-fg

export interface SidebarItem { id: string; label: React.ReactNode; icon?: React.ReactNode; badge?: React.ReactNode; children?: SidebarItem[] }
export interface SidebarProps {
  sections?: { id: string; title?: string; items: SidebarItem[] }[];  // default: New chat button, Search, "Workspace" (Agents, Runs, Datasets, Evals), "Recents" (6 chat titles)
  value?: string; defaultValue?: string; onValueChange?: (id: string) => void;
  header?: React.ReactNode; footer?: React.ReactNode; collapsed?: boolean; onCollapsedChange?: (c: boolean) => void; className?: string;
}
export function Sidebar(p: SidebarProps): JSX.Element; // w-60 (collapsed w-12 icons-only with tooltips, width transition --hz-dur-3); TrackList-style hover highlight within each section; active item bg-hz-selected; header has workspace switcher slot; footer has user Avatar row

export interface ActionBarAction { id: string; label: string; icon: React.ReactNode; confirm?: boolean; onSelect?: () => void }
export interface ActionBarProps {
  title?: React.ReactNode; count?: React.ReactNode; onClose?: () => void;
  actions?: ActionBarAction[]; children?: React.ReactNode; floating?: boolean; className?: string;
} // default title "InvoiceService.kt", count "3 hunks", actions More / Share / Accept(confirm)
export function ActionBar(p: ActionBarProps): JSX.Element; // tray pill (hz-tray rounded-hz-tray p-2 gap-2.5): round close Key (sm, round), title font-semibold text-hz-lg-ish (15px), count in hz-caps text-hz-fg-subtle, spacer, square action Keys (42px); `floating` positions it fixed bottom-center with slide-up entry

export interface StepperStep { id: string; label: React.ReactNode; description?: React.ReactNode }
export interface StepperProps { steps?: StepperStep[]; current?: number; defaultCurrent?: number; onCurrentChange?: (i: number) => void; children?: React.ReactNode; className?: string }
// default steps: Connect repository, Configure agent, Review permissions, Launch; current 1
export function Stepper(p: StepperProps): JSX.Element; // numbered nodes (done = Check, current = accent ring), connecting line fills; Back/Next buttons footer; content slides left/right (hz-animate-slide-up)
```

**Tests** (`tests/overlays/navigation.test.tsx`):
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Tabs, TabPanel, Accordion, Collapsible, Breadcrumbs, Pagination, Sidebar, Stepper, ActionBar } from "../../src";

test("ActionBar close and action", async () => {
  const onClose = vi.fn(); const onSelect = vi.fn();
  render(<ActionBar onClose={onClose} actions={[{ id: "ok", label: "Accept", icon: <span />, confirm: true, onSelect }]} />);
  await userEvent.click(screen.getByRole("button", { name: "Close" }));
  await userEvent.click(screen.getByRole("button", { name: "Accept" }));
  expect(onClose).toHaveBeenCalled();
  expect(onSelect).toHaveBeenCalled();
});

test("Tabs switch panels", async () => {
  render(<Tabs items={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} defaultValue="a"><TabPanel value="a">Panel A</TabPanel><TabPanel value="b">Panel B</TabPanel></Tabs>);
  expect(screen.getByText("Panel A")).toBeTruthy();
  await userEvent.click(screen.getByRole("tab", { name: "B" }));
  expect(screen.getByText("Panel B")).toBeTruthy();
});

test("Accordion toggles an item", async () => {
  render(<Accordion items={[{ value: "x", title: "Editor", content: "Font size" }]} defaultValue={[]} />);
  const trigger = screen.getByRole("button", { name: /Editor/ });
  await userEvent.click(trigger);
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
});

test("Collapsible opens", async () => {
  render(<Collapsible title="Advanced">Hidden stuff</Collapsible>);
  await userEvent.click(screen.getByRole("button", { name: /Advanced/ }));
  expect(screen.getByText("Hidden stuff")).toBeTruthy();
});

test("Breadcrumbs collapse the middle beyond maxItems", () => {
  render(<Breadcrumbs maxItems={3} items={[{ label: "a" }, { label: "b" }, { label: "c" }, { label: "d" }, { label: "e" }]} />);
  expect(screen.getByRole("button", { name: /more/i })).toBeTruthy();
  expect(screen.getByText("e")).toBeTruthy();
});

test("Pagination next", async () => {
  const onPageChange = vi.fn();
  render(<Pagination defaultPage={1} pageCount={5} onPageChange={onPageChange} />);
  await userEvent.click(screen.getByRole("button", { name: /next/i }));
  expect(onPageChange).toHaveBeenCalledWith(2);
});

test("Sidebar selects an item", async () => {
  const onValueChange = vi.fn();
  render(<Sidebar onValueChange={onValueChange} />);
  await userEvent.click(screen.getByText("Agents"));
  expect(onValueChange).toHaveBeenCalledWith(expect.any(String));
});

test("Stepper next advances", async () => {
  const onCurrentChange = vi.fn();
  render(<Stepper defaultCurrent={0} onCurrentChange={onCurrentChange} />);
  await userEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(onCurrentChange).toHaveBeenCalledWith(1);
});
```

Exports: `Tabs, TabPanel, Accordion, Collapsible, Breadcrumbs, Pagination, Sidebar, Stepper, ActionBar` + types. Expected-exports: those 9. Commit: `feat(nav): Tabs, Accordion, Collapsible, Breadcrumbs, Pagination, Sidebar, Stepper, ActionBar`.

- [ ] **Wave 4 review gate:** Opus reviewer with spec, `docs/decisions.md`, `sketch/v5.html`, Tasks 17–20, wave diff, `screenshots/overlays-*` + `screenshots/nav-*`. Fix, re-verify, commit `fix: wave 4 review findings`.

---

## Wave 5 — IDE shell

Shell fixtures: create `src/components/shell/fixtures.ts` (exported only internally, not from `src/index.ts`) holding the default demo data every shell component uses: `DEMO_TREE: TreeNode[]` (kotlin-service), `DEMO_TABS: EditorTab[]`, `DEMO_CODE: CodeLine[]` (the InvoiceService Kotlin sample, ~22 lines, tokenised with `SyntaxKind`s), `DEMO_TERMINAL: TerminalLine[]`, `DEMO_PROBLEMS: Problem[]`, `DEMO_STRIPE_LEFT/RIGHT: StripeItem[]`, `DEMO_STATUS`. Types are defined in their component files and imported here.

### Task 21: Window chrome

**Files:** `src/components/shell/fixtures.ts`, `TitleBar.tsx`, `RunControl.tsx`, `DockBar.tsx`, `DockPanel.tsx`, `StatusBar.tsx`
**Test:** `tests/shell/chrome.test.tsx` · **Playground:** `shell-titlebar`, `shell-toolwindow`, `shell-statusbar`

**Interfaces:**
```ts
export interface RunControlProps { configuration?: string; status?: "idle" | "running" | "debugging" | "building"; onRun?: () => void; onDebug?: () => void; onStop?: () => void; configurations?: string[]; onConfigurationChange?: (c: string) => void; className?: string }
// default "InvoiceServiceTest", "idle"
export function RunControl(p: RunControlProps): JSX.Element; // config chip (dropdown) + Play/Debug (idle) or Rerun/Stop (running); running chip bg-hz-success-tint with pulsing dot; building shows a thin indeterminate bar under the chip

export interface TitleBarProps {
  project?: string; branch?: string; runWidget?: React.ReactNode; actions?: React.ReactNode;
  platform?: "mac" | "windows" | "linux"; tone?: "default" | "accent"; className?: string;
  onSearch?: () => void; aiActive?: boolean;
} // default project "kotlin-service", branch "feature/rate-table", platform "mac", runWidget <RunControl />, actions: AI Sparkle button, Search, Settings
export function TitleBar(p: TitleBarProps): JSX.Element; // h-11 on the canvas (no hairline); right side actions sit in a small Tray of sm Keys (stop, AI with live="ai" when aiActive, search, settings); mac traffic lights (12px circles in fixed red/amber/green literal oklch arbitrary classes) or windows controls (WindowMinimize/Maximize/Close IconButtons right); project chip with monogram square + ChevronsUpDown; branch chip with GitBranch; aiActive → AI button gets shadow-hz-ai-glow and hz-animate-ring-pulse

export interface StripeItem { id: string; label: string; icon: React.ReactNode; badge?: number }
export interface DockBarProps { side?: "left" | "right"; top?: StripeItem[]; bottom?: StripeItem[]; active?: string; defaultActive?: string; onActiveChange?: (id: string | null) => void; className?: string }
export function DockBar(p: DockBarProps): JSX.Element; // w-11 on the canvas (no background); 32px square buttons rounded-[10px] with tooltips on the opposite side; active = sunken (bg-hz-key-down shadow-hz-key-down text-hz-fg); clicking active toggles off; badge Counter on corner

export interface DockPanelTab { id: string; label: string; count?: number }
export interface DockPanelProps {
  title?: React.ReactNode; tabs?: DockPanelTab[]; activeTab?: string; defaultActiveTab?: string; onActiveTabChange?: (id: string) => void;
  actions?: React.ReactNode; children?: React.ReactNode; onHide?: () => void; className?: string;
} // default title "Project", actions Locate/CollapseAll/More, children <Tree />
export function DockPanel(p: DockPanelProps): JSX.Element; // floating panel: bg-hz-panel rounded-hz-card shadow-hz-1 overflow-hidden; header h-10 px-3.5 (no hairline) with title font-semibold text-hz-sm; tabs use Tabs underline size sm; body flex-1 overflow-auto hz-scrollbar

export interface StatusBarItemProps { icon?: React.ReactNode; children?: React.ReactNode; onClick?: () => void; tone?: Tone; tooltip?: string; className?: string }
export function StatusBarItem(p: StatusBarItemProps): JSX.Element; // h-6 px-2 text-hz-xs text-hz-fg-muted hover:bg-hz-hover hover:text-hz-fg rounded-[4px]
export interface StatusBarProps {
  left?: React.ReactNode; right?: React.ReactNode; progress?: { label: string; value?: number };
  className?: string;
} // default left: breadcrumb path; right: "42:18", "LF", "UTF-8", "4 spaces", GitBranch "feature/rate-table", AI status "Apollo · idle"; progress undefined
export function StatusBar(p: StatusBarProps): JSX.Element; // h-7 bg-hz-panel hz-hairline-t flex; progress renders a 120px ProgressBar xs + label
```

**Tests** (`tests/shell/chrome.test.tsx`):
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TitleBar, RunControl, DockBar, DockPanel, StatusBar, StatusBarItem } from "../../src";

test("TitleBar shows project, branch and run widget", () => {
  render(<TitleBar />);
  expect(screen.getByText("kotlin-service")).toBeTruthy();
  expect(screen.getByText("feature/rate-table")).toBeTruthy();
  expect(screen.getByText("InvoiceServiceTest")).toBeTruthy();
});

test("RunControl running shows stop", async () => {
  const onStop = vi.fn();
  render(<RunControl status="running" onStop={onStop} />);
  await userEvent.click(screen.getByRole("button", { name: /stop/i }));
  expect(onStop).toHaveBeenCalled();
});

test("DockBar toggles active off on second click", async () => {
  const onActiveChange = vi.fn();
  render(<DockBar top={[{ id: "project", label: "Project", icon: <span /> }]} defaultActive="project" onActiveChange={onActiveChange} />);
  await userEvent.click(screen.getByRole("button", { name: "Project" }));
  expect(onActiveChange).toHaveBeenLastCalledWith(null);
});

test("DockPanel tabs", async () => {
  const onActiveTabChange = vi.fn();
  render(<DockPanel title="Problems" tabs={[{ id: "a", label: "Current File", count: 3 }, { id: "b", label: "Project" }]} onActiveTabChange={onActiveTabChange} />);
  await userEvent.click(screen.getByRole("tab", { name: /Project/ }));
  expect(onActiveTabChange).toHaveBeenCalledWith("b");
});

test("StatusBar defaults and item click", async () => {
  const onClick = vi.fn();
  render(<StatusBar right={<StatusBarItem onClick={onClick}>UTF-8</StatusBarItem>} />);
  await userEvent.click(screen.getByRole("button", { name: "UTF-8" }));
  expect(onClick).toHaveBeenCalled();
});
```

Exports: `TitleBar, RunControl, DockBar, DockPanel, StatusBar, StatusBarItem` + types. Expected-exports: those 6. Commit: `feat(shell): TitleBar, RunControl, DockBar, DockPanel, StatusBar`.

---

### Task 22: Editor surfaces

**Files:** `src/components/shell/EditorTabs.tsx`, `CodeEditor.tsx`, `Minimap.tsx`, `Terminal.tsx`, `ProblemsList.tsx`, `PathBar.tsx`, `src/lib/highlight.ts`
**Test:** `tests/shell/editor.test.tsx`, `tests/lib/highlight.test.ts` · **Playground:** `shell-editor`, `shell-terminal`, `shell-problems`

**Interfaces:**
```ts
// src/lib/highlight.ts — tiny tokenizer for demos and CodeBlock (not a real parser)
export type SyntaxKind = "plain" | "keyword" | "string" | "number" | "comment" | "doc" | "function" | "type" | "constant" | "field" | "annotation" | "operator" | "tag";
export interface CodeToken { text: string; kind?: SyntaxKind }
export interface CodeLine { tokens: CodeToken[]; marker?: "added" | "modified" | "deleted"; diff?: "add" | "remove"; ghost?: string }
export type Language = "kotlin" | "typescript" | "tsx" | "javascript" | "python" | "go" | "rust" | "json" | "bash" | "diff" | "plain";
export function highlight(code: string, language: Language): CodeLine[];  // regex-based: keywords per language, strings, numbers, comments, annotations, capitalised identifiers → type, identifier followed by "(" → function
export const SYNTAX_CLASS: Record<SyntaxKind, string>; // plain→text-hz-fg, keyword→text-hz-syn-keyword, … (literal)

export interface EditorTab { id: string; label: string; kind?: FileKind; dirty?: boolean; pinned?: boolean; preview?: boolean }
export interface EditorTabsProps { tabs?: EditorTab[]; active?: string; defaultActive?: string; onActiveChange?: (id: string) => void; onClose?: (id: string) => void; actions?: React.ReactNode; className?: string }
export function EditorTabs(p: EditorTabsProps): JSX.Element; // h-10 px-1.5 inside the editor panel; tabs h-[30px] px-3 rounded-[9px] with FileIcon; active tab is sunken (bg-hz-key-down shadow-hz-key-down text-hz-fg), inactive text-hz-fg-muted; dirty = 6px dot that becomes Close on hover; preview tab label italic; pinned shows Pin and no close; horizontal scroll with fade edges

export interface CodeEditorProps {
  lines?: CodeLine[]; code?: string; language?: Language;    // lines wins; else highlight(code, language); default DEMO_CODE
  firstLine?: number; caretLine?: number; selection?: { from: number; to: number };
  showGutter?: boolean; showMinimap?: boolean; wrap?: boolean; fontSize?: 12 | 13 | 14;
  breakpoints?: number[]; onToggleBreakpoint?: (line: number) => void;
  inlineHints?: Record<number, React.ReactNode>;             // right-side inline hint per line (e.g. AI suggestion chip, error lens)
  className?: string;
}
export function CodeEditor(p: CodeEditorProps): JSX.Element; // bg-hz-surface font-hz-mono; gutter: breakpoint column (click toggles red dot bg-hz-danger), line numbers text-hz-fg-subtle hz-tabular right-aligned, VCS marker 3px bar (added/modified/deleted colours); caret line bg-hz-caret-row + blinking 2px caret; diff add lines bg-hz-success-tint with "+" gutter sign, remove bg-hz-danger-tint "−"; ghost text (line.ghost) rendered text-hz-fg-subtle italic after tokens with a "Tab to accept" chip; indent guides; role="textbox" aria-readonly aria-multiline

export interface MinimapProps { lines?: CodeLine[]; viewport?: { from: number; to: number }; className?: string }
export function Minimap(p: MinimapProps): JSX.Element; // 64px wide; each line a 2px-tall row of token-coloured bars at 40% opacity; viewport rect bg-hz-hover

export interface TerminalLine { text: string; tone?: "default" | "muted" | "success" | "warning" | "danger" | "info" | "accent"; prompt?: boolean }
export interface TerminalProps { lines?: TerminalLine[]; ansi?: string; prompt?: string; cwd?: string; input?: boolean; onCommand?: (cmd: string) => void; tabs?: string[]; className?: string }
// default: a gradle test run (prompt "❯", cwd "~/kotlin-service"), with passing/failing lines; ansi (if given) parsed for SGR 30–37/90–97/1/2/0
export function Terminal(p: TerminalProps): JSX.Element; // bg-hz-inset font-hz-mono text-hz-sm; prompt line with cwd in text-hz-accent-fg; input line with blinking block caret when input; Enter calls onCommand and appends; tabs strip (Local, Tests) when tabs
export function parseAnsi(s: string): TerminalLine[];

export interface Problem { id: string; severity: "error" | "warning" | "info" | "hint"; message: string; file: string; line: number; column?: number; source?: string; quickFix?: string }
export interface ProblemsListProps { problems?: Problem[]; groupByFile?: boolean; onOpen?: (p: Problem) => void; onQuickFix?: (p: Problem) => void; className?: string }
// default 7 problems across 3 files; groupByFile true
export function ProblemsList(p: ProblemsListProps): JSX.Element; // file group rows (FileIcon, name, count Counter, collapsible), problem rows h-hz-row with severity icon (Error danger / Warning warning / Info info / Help hint), message, muted "line:col"; quick fix = Lightbulb IconButton on hover; summary header "3 errors · 4 warnings"

export interface PathBarProps { segments?: { label: string; kind?: FileKind; icon?: React.ReactNode }[]; className?: string } // default module › package › InvoiceService › post()
export function PathBar(p: PathBarProps): JSX.Element; // h-7 text-hz-xs text-hz-fg-muted breadcrumb with icons, last segment text-hz-fg
```

**Tests** (`tests/lib/highlight.test.ts`):
```ts
import { highlight } from "../../src/lib/highlight";

test("kotlin keywords, strings, numbers, comments", () => {
  const [l1, l2] = highlight('val x = "hi" // c\nfun post(a: Int) = 42', "kotlin");
  expect(l1.tokens.find((t) => t.text === "val")!.kind).toBe("keyword");
  expect(l1.tokens.find((t) => t.text === '"hi"')!.kind).toBe("string");
  expect(l1.tokens.find((t) => t.text.startsWith("//"))!.kind).toBe("comment");
  expect(l2.tokens.find((t) => t.text === "post")!.kind).toBe("function");
  expect(l2.tokens.find((t) => t.text === "Int")!.kind).toBe("type");
  expect(l2.tokens.find((t) => t.text === "42")!.kind).toBe("number");
});

test("diff language marks add/remove lines", () => {
  const lines = highlight("+ added\n- removed\n  same", "diff");
  expect(lines.map((l) => l.diff)).toEqual(["add", "remove", undefined]);
});

test("round-trips text", () => {
  const src = "const a = 1;\nconsole.log(a)";
  expect(highlight(src, "typescript").map((l) => l.tokens.map((t) => t.text).join("")).join("\n")).toBe(src);
});
```

(`tests/shell/editor.test.tsx`):
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EditorTabs, CodeEditor, Minimap, Terminal, parseAnsi, ProblemsList, PathBar } from "../../src";

test("EditorTabs activate and close", async () => {
  const onActiveChange = vi.fn(); const onClose = vi.fn();
  render(<EditorTabs tabs={[{ id: "a", label: "A.kt" }, { id: "b", label: "B.kt" }]} defaultActive="a" onActiveChange={onActiveChange} onClose={onClose} />);
  await userEvent.click(screen.getByRole("tab", { name: /B.kt/ }));
  expect(onActiveChange).toHaveBeenCalledWith("b");
  await userEvent.click(screen.getByRole("button", { name: "Close B.kt" }));
  expect(onClose).toHaveBeenCalledWith("b");
});

test("CodeEditor renders line numbers and toggles breakpoints", async () => {
  const onToggleBreakpoint = vi.fn();
  render(<CodeEditor code={"a\nb\nc"} language="plain" onToggleBreakpoint={onToggleBreakpoint} />);
  expect(screen.getByText("3")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Toggle breakpoint on line 2" }));
  expect(onToggleBreakpoint).toHaveBeenCalledWith(2);
});

test("CodeEditor renders ghost suggestion", () => {
  render(<CodeEditor lines={[{ tokens: [{ text: "fun " }], ghost: "post(item: LineItem)" }]} />);
  expect(screen.getByText("post(item: LineItem)")).toBeTruthy();
});

test("parseAnsi maps colours", () => {
  const lines = parseAnsi("\u001b[32mPASS\u001b[0m ok\n\u001b[31mFAIL\u001b[0m");
  expect(lines[1].tone).toBe("danger");
});

test("Terminal input calls onCommand", async () => {
  const onCommand = vi.fn();
  render(<Terminal input onCommand={onCommand} />);
  await userEvent.type(screen.getByRole("textbox", { name: /terminal input/i }), "git status{Enter}");
  expect(onCommand).toHaveBeenCalledWith("git status");
});

test("ProblemsList summary and open", async () => {
  const onOpen = vi.fn();
  render(<ProblemsList problems={[{ id: "1", severity: "error", message: "Unresolved reference", file: "A.kt", line: 3 }]} onOpen={onOpen} />);
  expect(screen.getByText(/1 error/)).toBeTruthy();
  await userEvent.click(screen.getByText("Unresolved reference"));
  expect(onOpen).toHaveBeenCalled();
});

test("Minimap and PathBar render defaults", () => {
  render(<><Minimap /><PathBar /></>);
  expect(screen.getByText("post()")).toBeTruthy();
});
```

Exports: `EditorTabs, CodeEditor, Minimap, Terminal, parseAnsi, ProblemsList, PathBar, highlight, SYNTAX_CLASS` + types (`EditorTab`, `CodeLine`, `CodeToken`, `SyntaxKind`, `Language`, `TerminalLine`, `Problem`). Expected-exports: `EditorTabs, CodeEditor, Minimap, Terminal, ProblemsList, PathBar`. Commit: `feat(shell): EditorTabs, CodeEditor, Minimap, Terminal, ProblemsList, PathBar`.

---

### Task 23: AppFrame and SettingsLayout

**Files:** `src/components/shell/AppFrame.tsx`, `SettingsLayout.tsx`
**Test:** `tests/shell/frame.test.tsx` · **Playground:** `shell-app-frame`, `shell-settings`

**Interfaces:**
```ts
export interface AppFrameProps {
  titleBar?: React.ReactNode;           // default <TitleBar />
  leftStripe?: React.ReactNode;         // default <DockBar side="left" …/>
  rightStripe?: React.ReactNode;        // default <DockBar side="right" …/> (AI Assistant, Database, Gradle)
  left?: React.ReactNode;               // docked left tool window; default <DockPanel title="Project"><Tree/></DockPanel>
  right?: React.ReactNode;              // docked right tool window (e.g. AI chat); default undefined
  bottom?: React.ReactNode;             // docked bottom tool window; default undefined
  children?: React.ReactNode;           // editor area; default EditorTabs + PathBar + CodeEditor
  statusBar?: React.ReactNode;          // default <StatusBar />
  leftWidth?: number; rightWidth?: number; bottomHeight?: number;  // defaults 280 / 380 / 220; resizable via SplitPane
  height?: number | string;             // default "100%" (min 480)
  className?: string;
}
export function AppFrame(p: AppFrameProps): JSX.Element; // bg-hz-canvas rounded-hz-window shadow-hz-4 overflow-hidden; CSS grid: titlebar / [stripe | left | editor | right | stripe] / statusbar with 6px gaps and 6px side padding, each docked area a floating panel (rounded-hz-card shadow-hz-1; editor bg-hz-surface, side panels bg-hz-panel); bottom panel splits the centre column; docked panels animate width in (hz-transition on width) when they appear

export interface SettingsNode { id: string; label: string; children?: SettingsNode[]; badge?: React.ReactNode }
export interface SettingsLayoutProps {
  tree?: SettingsNode[];                // default: Appearance & Behavior (Appearance, Keymap), Editor (General, Font, Color Scheme, Code Style), Plugins, Version Control (Git, GitHub), Build Tools, AI Assistant (Models, Context, Permissions)
  selected?: string; defaultSelected?: string; onSelectedChange?: (id: string) => void;
  children?: React.ReactNode;           // right pane content; default: the "AI Assistant › Models" form (ModelPicker-like Select, Temperature Slider, Switches, context size NumberField)
  search?: string; onSearchChange?: (q: string) => void;
  footer?: React.ReactNode;             // default Cancel / Apply / OK
  modified?: boolean;                   // shows "Modified" Badge next to the page title and enables Apply
  className?: string;
}
export function SettingsLayout(p: SettingsLayoutProps): JSX.Element; // left 240px SearchField + Tree (filtered by search, matches highlighted), right pane with breadcrumb title (text-hz-lg font-semibold) and content, footer bar hz-hairline-t
```

**Tests** (`tests/shell/frame.test.tsx`):
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppFrame, SettingsLayout } from "../../src";

test("AppFrame composes titlebar, tree, editor and status bar by default", () => {
  render(<AppFrame />);
  expect(screen.getByText("kotlin-service", { selector: "*" })).toBeTruthy();
  expect(screen.getByRole("tree")).toBeTruthy();
  expect(screen.getByRole("textbox", { name: /editor/i })).toBeTruthy();
  expect(screen.getByText("UTF-8")).toBeTruthy();
});

test("AppFrame renders docked right panel when given", () => {
  render(<AppFrame right={<div>AI panel</div>} />);
  expect(screen.getByText("AI panel")).toBeTruthy();
});

test("SettingsLayout filters the tree by search", async () => {
  render(<SettingsLayout />);
  await userEvent.type(screen.getByRole("searchbox"), "git");
  expect(screen.getByRole("treeitem", { name: /Git$/ })).toBeTruthy();
  expect(screen.queryByRole("treeitem", { name: /Keymap/ })).toBeNull();
});
```


Exports: `AppFrame, SettingsLayout` + types. Expected-exports: those 2. Commit: `feat(shell): AppFrame and SettingsLayout`.

- [ ] **Wave 5 review gate:** Opus reviewer with spec, `docs/decisions.md`, `sketch/v5.html`, Tasks 21–23, wave diff, `screenshots/shell-*`. Fix, re-verify, commit `fix: wave 5 review findings`.

---

## Wave 6 — AI and ADE

AI visual language (applies to every task in this wave):
- The horizon gradient marks AI activity only: `hz-ai-shimmer` on live status text, `border-hz-ai` on the focused composer and active agent cards, `shadow-hz-ai-glow` on the active agent, `bg-hz-ai` on AI avatars and the primary AI action.
- Assistant content sits on `bg-hz-surface`; user messages on `bg-hz-inset` right-aligned bubbles (`rounded-hz-card rounded-br-[4px]`).
- Streaming text uses `useStream` + `hz-stream-tail` on the last text node while streaming and an `hz-animate-caret` 2px caret (`bg-hz-ai-2`) that blinks when idle and stays solid while streaming.
- Components never fetch. Streaming is prop-driven: `streaming?: boolean` (content still arriving; component renders `content` as-is with caret) or `simulate?: boolean` (component reveals `content` itself via `useStream`; default true only when the component is rendered with zero props, for demos).

AI fixtures: `src/components/ai/fixtures.ts` (internal) with `DEMO_MESSAGES`, `DEMO_TOOL_CALLS`, `DEMO_PLAN`, `DEMO_DIFF`, `DEMO_CONTEXT`, `DEMO_MODELS`, `DEMO_SESSIONS`, `DEMO_FLOW` — realistic content about refactoring `InvoiceService.kt` to use `RateTable`.

### Task 24: Streaming and status

**Files:** `src/components/ai/fixtures.ts`, `ThoughtTrace.tsx`, `StreamedAnswer.tsx`, `AgentStatus.tsx`, `Markdown.tsx`
**Test:** `tests/ai/streaming.test.tsx` · **Playground:** `ai-thinking`, `ai-streaming`, `ai-status`

**Interfaces:**
```ts
export interface MarkdownProps { source?: string; className?: string; onCopyCode?: (code: string) => void }
export function Markdown(p: MarkdownProps): JSX.Element;
// markdown-lite renderer (no deps): paragraphs, **bold**, *italic*, `code`, [links](url), "- " and "1. " lists, "> " quotes, "### " headings, fenced ``` blocks rendered with CodeBlock (Task 27 — until then a <pre> with highlight()), tables with | pipes |. HTML in source is escaped, never injected.

export interface ThoughtStep { id: string; label: string; detail?: string; status: "pending" | "active" | "done" }
export interface ThoughtTraceProps {
  variant?: "steps" | "reasoning" | "search" | "coding";   // default "steps"
  steps?: ThoughtStep[]; reasoning?: string; sources?: { title: string; url?: string; favicon?: React.ReactNode }[];
  elapsedMs?: number; collapsed?: boolean; defaultCollapsed?: boolean; onCollapsedChange?: (c: boolean) => void;
  simulate?: boolean; onSettled?: () => void; className?: string;
}
export function ThoughtTrace(p: ThoughtTraceProps): JSX.Element;
// header row: Sparkle icon (slow spin while active), label "Thinking…" in hz-ai-shimmer → "Thought for 8s" in text-hz-fg-muted when settled, chevron to collapse.
// steps: list with per-step status (active shimmer text + Spinner tone ai, done Check text-hz-success), new steps slide-up.
// reasoning: italic muted streamed paragraph with hz-stream-tail, max 4 lines while collapsed.
// search: source chips appear one by one (pop-in) with favicons (Globe fallback) and a count.
// coding: a mini CodeBlock whose lines type in.
// simulate advances steps every ~900ms, then calls onSettled.

export interface StreamedAnswerProps {
  content?: string; streaming?: boolean; simulate?: boolean; speed?: number;   // chars per 16ms tick when simulating; default 3
  sources?: { id: string; title: string; url?: string }[];                     // numbered citation chips after the text
  followUps?: string[]; onFollowUp?: (q: string) => void; onDone?: () => void;
  markdown?: boolean;                                                           // default true
  className?: string;
}
export function StreamedAnswer(p: StreamedAnswerProps): JSX.Element; // renders Markdown of the revealed prefix; last block gets hz-stream-tail while streaming; caret; follow-up chips fade in after done

export type AgentState = "idle" | "thinking" | "acting" | "waiting" | "error" | "done";
export interface AgentStatusProps { state?: AgentState; name?: string; detail?: React.ReactNode; elapsedMs?: number; model?: string; compact?: boolean; className?: string }
// default state "acting", name "Apollo", detail "Editing InvoiceService.kt", model "apollo-deep"
export function AgentStatus(p: AgentStatusProps): JSX.Element;
// avatar (bg-hz-ai Bot) with state ring: thinking/acting → shadow-hz-ai-glow + hz-animate-ring-pulse; waiting → warning dot; error → danger; done → success check; idle → no ring.
// text: name font-medium + state label (thinking/acting in hz-ai-shimmer) + detail muted + elapsed mm:ss hz-tabular. compact = single 24px row.
```

**Tests** (`tests/ai/streaming.test.tsx`):
```tsx
import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Markdown, ThoughtTrace, StreamedAnswer, AgentStatus } from "../../src";

test("Markdown renders inline formatting and escapes HTML", () => {
  const { container } = render(<Markdown source={"**bold** and `code` <script>x</script>\n\n- one\n- two"} />);
  expect(container.querySelector("strong")!.textContent).toBe("bold");
  expect(container.querySelector("code")!.textContent).toBe("code");
  expect(container.querySelector("script")).toBeNull();
  expect(container.querySelectorAll("li")).toHaveLength(2);
});

test("Markdown fenced code block", () => {
  const { container } = render(<Markdown source={"```kotlin\nval x = 1\n```"} />);
  expect(container.textContent).toContain("val x = 1");
});

test("ThoughtTrace settles after simulated steps", () => {
  vi.useFakeTimers();
  const onSettled = vi.fn();
  render(<ThoughtTrace simulate onSettled={onSettled} steps={[{ id: "1", label: "Reading files", status: "pending" }, { id: "2", label: "Planning edit", status: "pending" }]} />);
  expect(screen.getByText("Thinking…")).toBeTruthy();
  act(() => vi.advanceTimersByTime(5000));
  expect(onSettled).toHaveBeenCalled();
  expect(screen.getByText(/Thought for/)).toBeTruthy();
  vi.useRealTimers();
});

test("ThoughtTrace collapses", async () => {
  const onCollapsedChange = vi.fn();
  render(<ThoughtTrace simulate={false} onCollapsedChange={onCollapsedChange} />);
  await userEvent.click(screen.getByRole("button", { name: /thinking|thought/i }));
  expect(onCollapsedChange).toHaveBeenCalled();
});

test("StreamedAnswer simulate reveals all content and shows follow-ups", () => {
  vi.useFakeTimers();
  const onDone = vi.fn();
  render(<StreamedAnswer simulate content="Refactor complete." followUps={["Run tests"]} onDone={onDone} />);
  act(() => vi.advanceTimersByTime(2000));
  expect(onDone).toHaveBeenCalled();
  expect(screen.getByText("Refactor complete.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Run tests" })).toBeTruthy();
  vi.useRealTimers();
});

test("StreamedAnswer streaming=true renders content as-is with a caret", () => {
  const { container } = render(<StreamedAnswer streaming simulate={false} content="Partial answ" />);
  expect(container.textContent).toContain("Partial answ");
  expect(container.querySelector("[data-hz-caret]")).not.toBeNull();
});

test("AgentStatus shows state label", () => {
  render(<AgentStatus state="waiting" name="Apollo" />);
  expect(screen.getByText(/Waiting/i)).toBeTruthy();
});
```

Exports: `Markdown, ThoughtTrace, StreamedAnswer, AgentStatus` + types (`ThoughtStep`, `AgentState`, props). Expected-exports: those 4. Commit: `feat(ai): Markdown, ThoughtTrace, StreamedAnswer, AgentStatus`.

---

### Task 25: Chat

**Files:** `src/components/ai/ChatMessage.tsx`, `ChatThread.tsx`, `PromptComposer.tsx`, `ModelPicker.tsx`
**Test:** `tests/ai/chat.test.tsx` · **Playground:** `ai-chat`, `ai-composer`

**Interfaces:**
```ts
export interface Attachment { id: string; name: string; kind?: FileKind; size?: string; tokens?: number }
export interface ChatMessageData {
  id: string; role: "user" | "assistant" | "system" | "tool";
  content?: string;                                   // markdown
  streaming?: boolean;
  thinking?: ThoughtTraceProps;                      // assistant only, rendered above content
  toolCalls?: ToolRunData[];                         // rendered between thinking and content (Task 26 type)
  attachments?: Attachment[];
  createdAt?: string; model?: string; error?: string;
}
export interface ChatMessageProps { message?: ChatMessageData; onCopy?: (text: string) => void; onRetry?: () => void; onFeedback?: (v: "up" | "down") => void; className?: string }
export function ChatMessage(p: ChatMessageProps): JSX.Element; // assistant: 24px bg-hz-ai avatar + name/model header; hover action row (Copy, Retry, thumbs) fades in; error → InlineAlert danger with Retry; system → centered muted pill; slide-up on mount

export interface ChatThreadProps {
  messages?: ChatMessageData[];                       // default DEMO_MESSAGES (user asks to refactor; assistant thinks, calls 2 tools, streams answer with a code block)
  typing?: boolean;                                   // shows an assistant ThoughtTrace placeholder at the end
  autoScroll?: boolean;                               // stick to bottom while new content arrives unless user scrolled up; default true
  emptyState?: React.ReactNode;                       // default: EmptyState-like hero with Sparkles + 4 suggested prompts
  onCopy?: ChatMessageProps["onCopy"]; onRetry?: (id: string) => void; className?: string;
}
export function ChatThread(p: ChatThreadProps): JSX.Element; // role="log" aria-live="polite"; messages gap-6; max-w-3xl centered; "Jump to latest" floating button (fade) when scrolled up

export interface SlashCommand { name: string; description: string; icon?: React.ReactNode }
export interface MentionItem { id: string; label: string; kind?: FileKind; detail?: string }
export interface PromptComposerProps {
  value?: string; defaultValue?: string; onValueChange?: (v: string) => void;
  onSubmit?: (v: { text: string; attachments: Attachment[]; model?: string }) => void;
  onStop?: () => void; busy?: boolean;                // busy → Send becomes Stop (square), border shimmer
  attachments?: Attachment[]; onAttachmentsChange?: (a: Attachment[]) => void;
  commands?: SlashCommand[];                          // default /explain /fix /test /refactor /doc
  mentions?: MentionItem[];                           // default: 8 files/symbols
  model?: string; models?: ModelOption[]; onModelChange?: (id: string) => void;
  placeholder?: string;                               // default "Ask Apollo to change code, explain, or run a task…"
  variant?: "rounded" | "pill";                       // default "rounded"
  contextMeter?: React.ReactNode;                     // slot, e.g. <ContextMeter compact />
  disabled?: boolean; className?: string;
}
export function PromptComposer(p: PromptComposerProps): JSX.Element;
// container is a tray (hz-tray rounded-[22px] p-3) with the text in a well (hz-well rounded-[14px] px-3 py-2.5); focus-within → border-hz-ai + shadow-hz-ai-glow on the tray (transition); TextArea autoGrow (1–10 rows) without its own chrome;
// "/" at line start opens a command popover (filtered, ArrowUp/Down/Enter/Tab inserts "/cmd "); "@" opens mention popover inserting an inline ResourceChip-like token "@InvoiceService.kt" and adds it to attachments;
// attachment chips row above input (FileIcon, name, token count, remove) with pop-in; bottom toolbar: Paperclip, At, ModelPicker (compact), contextMeter slot, spacer, Send (bg-hz-ai IconButton, disabled when empty) / Stop;
// Enter submits, Shift+Enter newline; Escape closes popovers.

export interface ModelOption { id: string; name: string; provider?: string; description?: string; context?: string; badge?: string; speed?: 1 | 2 | 3; intelligence?: 1 | 2 | 3 }
export interface ModelPickerProps { models?: ModelOption[]; value?: string; defaultValue?: string; onValueChange?: (id: string) => void; compact?: boolean; className?: string }
// default models: apollo-deep "Apollo Deep" (badge "Most capable"), apollo-balanced "Apollo Balanced", apollo-fast "Apollo Fast" (badge "Fastest"); defaultValue opus
export function ModelPicker(p: ModelPickerProps): JSX.Element; // Radix Popover list with name, description, context size, speed/intelligence as 3-dot meters; compact trigger = ghost button "Apollo Deep ▾"
```

**Tests** (`tests/ai/chat.test.tsx`):
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChatMessage, ChatThread, PromptComposer, ModelPicker } from "../../src";

test("ChatThread renders default conversation as a log", () => {
  render(<ChatThread />);
  expect(screen.getByRole("log")).toBeTruthy();
  expect(screen.getAllByText(/InvoiceService/).length).toBeGreaterThan(0);
});

test("ChatMessage error shows retry", async () => {
  const onRetry = vi.fn();
  render(<ChatMessage message={{ id: "1", role: "assistant", error: "Rate limited" }} onRetry={onRetry} />);
  await userEvent.click(screen.getByRole("button", { name: /retry/i }));
  expect(onRetry).toHaveBeenCalled();
});

test("PromptComposer submits on Enter with text and keeps Shift+Enter as newline", async () => {
  const onSubmit = vi.fn();
  render(<PromptComposer onSubmit={onSubmit} />);
  const box = screen.getByRole("textbox");
  await userEvent.type(box, "Add tests{Shift>}{Enter}{/Shift}please{Enter}");
  expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ text: "Add tests\nplease" }));
});

test("PromptComposer slash menu inserts a command", async () => {
  render(<PromptComposer />);
  const box = screen.getByRole("textbox");
  await userEvent.type(box, "/te");
  await userEvent.keyboard("{Enter}");
  expect((box as HTMLTextAreaElement).value).toBe("/test ");
});

test("PromptComposer busy shows Stop", async () => {
  const onStop = vi.fn();
  render(<PromptComposer busy onStop={onStop} />);
  await userEvent.click(screen.getByRole("button", { name: /stop/i }));
  expect(onStop).toHaveBeenCalled();
});

test("ModelPicker changes model", async () => {
  const onValueChange = vi.fn();
  render(<ModelPicker onValueChange={onValueChange} />);
  await userEvent.click(screen.getByRole("button", { name: /Apollo Deep/ }));
  await userEvent.click(await screen.findByRole("option", { name: /Apollo Fast/ }));
  expect(onValueChange).toHaveBeenCalledWith("apollo-fast");
});
```

Exports: `ChatMessage, ChatThread, PromptComposer, ModelPicker` + types (`Attachment`, `ChatMessageData`, `SlashCommand`, `MentionItem`, `ModelOption`). Expected-exports: those 4. Note: `ChatMessageData.toolCalls` references `ToolRunData` from Task 26 — create `src/components/ai/types.ts` in this task holding `ToolRunData` (defined in Task 26 Interfaces) so both tasks import it from there. Commit: `feat(ai): ChatMessage, ChatThread, PromptComposer, ModelPicker`.

---

### Task 26: Tools, plans, approvals

**Files:** `src/components/ai/types.ts` (extend), `ToolRun.tsx`, `PlanChecklist.tsx`, `PermissionPrompt.tsx`, `SessionList.tsx`
**Test:** `tests/ai/tools.test.tsx` · **Playground:** `ai-tools`, `ai-plan`, `ai-approval`, `ai-sessions`

**Interfaces:**
```ts
// src/components/ai/types.ts
export interface ToolRunData {
  id: string; tool: string;                          // e.g. "read_file", "edit_file", "bash", "search"
  title?: string;                                    // human label, e.g. "Read InvoiceService.kt"
  args?: Record<string, unknown>; result?: string; resultKind?: "text" | "code" | "diff" | "json";
  status: "pending" | "running" | "success" | "error" | "denied";
  durationMs?: number; error?: string;
}

export interface ToolRunProps { call?: ToolRunData; open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void; className?: string }
export function ToolRun(p: ToolRunProps): JSX.Element;
// compact keycap card (h-9, hz-key rounded-[12px], i.e. raised, not flat): tool icon by tool name (literal map: read_file→FileText, edit_file→Pencil, bash→Terminal, search→Search, web→Globe, default Tool), title, status (running: Spinner ai + shimmer title; success: Check success; error: Error danger; denied: Ban muted), duration hz-tabular; click expands (hz-collapsible-motion) to Args (PropertyGrid-like key/value mono) and Result (CodeBlock or pre, max 240px scroll)
export function ToolRunGroup(p: { calls?: ToolRunData[]; className?: string }): JSX.Element; // "Used 3 tools" summary chip row that expands to the list; default DEMO_TOOL_CALLS

export interface PlanItem { id: string; label: string; status: "pending" | "active" | "done" | "skipped" | "failed"; detail?: string; children?: PlanItem[] }
export interface PlanChecklistProps { items?: PlanItem[]; title?: string; variant?: "list" | "capsules"; onToggle?: (id: string) => void; className?: string }
// default title "Plan", DEMO_PLAN (5 items: 2 done, 1 active, 2 pending)
export function PlanChecklist(p: PlanChecklistProps): JSX.Element; // header with progress "2 of 5" + thin ProgressBar tone ai; list rows with round status checks (done fills with a check draw-in, active Spinner ai, failed Error); capsules variant = horizontal pills; items re-order-free, status changes animate

export interface PermissionPromptProps {
  title?: string; description?: React.ReactNode;
  action?: { tool: string; summary: string; command?: string; files?: string[]; risk?: "low" | "medium" | "high" };
  onDecision?: (d: "allow-once" | "allow-always" | "deny", note?: string) => void;
  decided?: "allow-once" | "allow-always" | "deny"; className?: string;
} // default: Apollo wants to run `./gradlew test --tests InvoiceServiceTest`, risk medium
export function PermissionPrompt(p: PermissionPromptProps): JSX.Element;
// tray (hz-tray rounded-[16px] p-4.5) with border-hz-ai at 80% while pending; header Shield icon + title; command in a well (hz-well rounded-[10px] font-hz-mono); risk Badge (low success / medium warning / high danger); buttons: Deny (secondary keycap), Allow once (secondary keycap), Always allow (accent) + keyboard hints (Esc / ⏎ / ⌘⏎); optional note TextField "Tell Apollo what to do instead" appears on Deny; after decision collapses to a one-line receipt ("Allowed once" / "Denied") with fade

export interface SessionItem { id: string; title: string; status: AgentState; updated: string; branch?: string; changes?: { added: number; removed: number }; unread?: boolean }
export interface SessionListProps { sessions?: SessionItem[]; value?: string; defaultValue?: string; onValueChange?: (id: string) => void; onNew?: () => void; className?: string }
// default DEMO_SESSIONS (6: 1 acting, 1 waiting, 1 error, 3 done)
export function SessionList(p: SessionListProps): JSX.Element; // header "Sessions" + New IconButton; TrackList rows: AgentStatus compact dot, title (truncate), branch chip, +N −M in vcs colours, relative time; waiting rows show a warning dot badge; unread bold
```

**Tests** (`tests/ai/tools.test.tsx`):
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToolRun, ToolRunGroup, PlanChecklist, PermissionPrompt, SessionList } from "../../src";

test("ToolRun expands to show args and result", async () => {
  render(<ToolRun call={{ id: "1", tool: "read_file", title: "Read RateTable.kt", status: "success", args: { path: "src/RateTable.kt" }, result: "class RateTable" }} />);
  await userEvent.click(screen.getByRole("button", { name: /Read RateTable.kt/ }));
  expect(screen.getByText("src/RateTable.kt")).toBeTruthy();
  expect(screen.getByText("class RateTable")).toBeTruthy();
});

test("ToolRunGroup summarises count", () => {
  render(<ToolRunGroup calls={[{ id: "a", tool: "bash", status: "success" }, { id: "b", tool: "search", status: "running" }]} />);
  expect(screen.getByText(/2 tools/)).toBeTruthy();
});

test("PlanChecklist shows progress", () => {
  render(<PlanChecklist items={[{ id: "1", label: "A", status: "done" }, { id: "2", label: "B", status: "active" }, { id: "3", label: "C", status: "pending" }]} />);
  expect(screen.getByText("1 of 3")).toBeTruthy();
});

test("PermissionPrompt decisions", async () => {
  const onDecision = vi.fn();
  render(<PermissionPrompt onDecision={onDecision} />);
  await userEvent.click(screen.getByRole("button", { name: /Allow once/ }));
  expect(onDecision).toHaveBeenCalledWith("allow-once", undefined);
});

test("PermissionPrompt deny with note", async () => {
  const onDecision = vi.fn();
  render(<PermissionPrompt onDecision={onDecision} />);
  await userEvent.click(screen.getByRole("button", { name: /^Deny/ }));
  await userEvent.type(screen.getByRole("textbox"), "Run only unit tests{Enter}");
  expect(onDecision).toHaveBeenCalledWith("deny", "Run only unit tests");
});

test("SessionList selects a session", async () => {
  const onValueChange = vi.fn();
  render(<SessionList sessions={[{ id: "s1", title: "Fix flaky test", status: "done", updated: "2m" }]} onValueChange={onValueChange} />);
  await userEvent.click(screen.getByText("Fix flaky test"));
  expect(onValueChange).toHaveBeenCalledWith("s1");
});
```

Exports: `ToolRun, ToolRunGroup, PlanChecklist, PermissionPrompt, SessionList` + types (`ToolRunData`, `PlanItem`, `SessionItem`). Expected-exports: those 5. Commit: `feat(ai): ToolRun, ToolRunGroup, PlanChecklist, PermissionPrompt, SessionList`.

---

### Task 27: Code, diff, context

**Files:** `src/components/ai/CodeBlock.tsx`, `DiffReview.tsx`, `ContextTray.tsx`, `ContextMeter.tsx`, `InlineSuggestion.tsx`, `SelectionToolbar.tsx`, `TokenUsage.tsx`
**Test:** `tests/ai/code.test.tsx` · **Playground:** `ai-code`, `ai-diff`, `ai-context`, `ai-inline`

**Interfaces:**
```ts
export interface CodeBlockProps {
  code?: string; language?: Language; filename?: string; lines?: CodeLine[];
  variant?: "code" | "diff";                           // diff: highlight(code, "diff") colouring
  showLineNumbers?: boolean; maxHeight?: number; wrap?: boolean;
  onCopy?: (code: string) => void; onApply?: () => void; onInsert?: () => void;
  applied?: boolean; className?: string;
} // default: 14-line Kotlin snippet, filename "RateTable.kt"
export function CodeBlock(p: CodeBlockProps): JSX.Element; // header h-8 bg-hz-panel: FileIcon + filename + language label + actions (Copy → Check for 1.5s with fade, Apply primary sm, Insert ghost); body bg-hz-inset font-hz-mono text-hz-sm hz-scrollbar; applied → header shows success Badge "Applied"

export interface DiffHunk { id: string; header: string; lines: CodeLine[]; status?: "pending" | "accepted" | "rejected" }
export interface DiffFile { path: string; kind?: FileKind; added: number; removed: number; hunks: DiffHunk[] }
export interface DiffReviewProps {
  files?: DiffFile[];                                  // default DEMO_DIFF (2 files, 3 hunks)
  view?: "unified" | "split"; defaultView?: "unified" | "split"; onViewChange?: (v: "unified" | "split") => void;
  onHunkDecision?: (fileIdx: number, hunkId: string, d: "accepted" | "rejected") => void;
  onAcceptAll?: () => void; onRejectAll?: () => void; className?: string;
}
export function DiffReview(p: DiffReviewProps): JSX.Element;
// toolbar: "2 files changed +18 −7", SegmentedControl Unified/Split, Reject all / Accept all (ai);
// each file a Collapsible card (FileIcon path, +/− counts); each hunk has a floating Accept/Reject pair on hover (always visible when focused); accepted hunks collapse to a success receipt row, rejected to a muted struck row; split view renders before/after columns with aligned line numbers.

export interface ContextItem { id: string; kind: "file" | "selection" | "symbol" | "url" | "doc" | "terminal" | "image"; label: string; detail?: string; tokens?: number; fileKind?: FileKind; pinned?: boolean }
export interface ContextTrayProps { items?: ContextItem[]; onRemove?: (id: string) => void; onPinChange?: (id: string, pinned: boolean) => void; layout?: "row" | "grid"; className?: string }
// default DEMO_CONTEXT (5 items)
export function ContextTray(p: ContextTrayProps): JSX.Element; // cards bg-hz-surface shadow-hz-1 rounded-hz-card p-2.5 w-[200px]: kind icon/FileIcon, label truncate, detail muted, token count mono; hover lifts (shadow-hz-2) and shows pin/remove; enter pop-in staggered

export interface ContextMeterProps { used?: number; limit?: number; breakdown?: { label: string; tokens: number; tone: "cat-1" | "cat-2" | "cat-3" | "cat-4" | "cat-5" | "cat-6" }[]; compact?: boolean; className?: string }
// default used 84_200, limit 200_000, breakdown System 6k / Files 52k / Chat 22k / Tools 4.2k
export function ContextMeter(p: ContextMeterProps): JSX.Element; // segmented bar with literal bg-hz-cat-N segments, width transitions; label "84.2k / 200k tokens"; ≥80% turns the label text-hz-warning-fg, ≥95% text-hz-danger-fg; compact = 16px ring + percentage with a HoverCard breakdown

export interface InlineSuggestionProps { before?: CodeLine[]; suggestion?: CodeLine[]; onAccept?: () => void; onReject?: () => void; onNext?: () => void; index?: number; total?: number; className?: string }
// default: 3 lines before, 4-line ghost suggestion
export function InlineSuggestion(p: InlineSuggestionProps): JSX.Element; // CodeEditor-like excerpt; suggestion lines in text-hz-fg-subtle italic with a left 2px bg-hz-ai bar; floating hint chip "Tab accept · Esc dismiss · ⌥] next (1/3)" pop-in; Tab/Escape/Alt+] keyboard when focused

export interface SelectionToolbarAction { id: string; label: string; icon?: React.ReactNode; shortcut?: string; ai?: boolean }
export interface SelectionToolbarProps { text?: string; actions?: SelectionToolbarAction[]; onAction?: (id: string, text: string) => void; open?: boolean; anchor?: "above" | "below"; className?: string }
// default text "rates.lookup(currency)", actions Ask (ai), Explain (ai), Refactor (ai), Add to chat, Copy
export function SelectionToolbar(p: SelectionToolbarProps): JSX.Element; // floating tray pill (hz-tray rounded-full h-12 pl-4 pr-1.5 gap-1.5) with a muted "Describe edits" field and keycap action buttons; pop-in; ai actions carry Sparkle icon in text-hz-ai; rendered above a sample highlighted text span when used standalone

export interface TokenUsageProps { input?: number; output?: number; cached?: number; cost?: number; currency?: string; period?: string; history?: number[]; budget?: number; className?: string }
// default input 1_240_000, output 182_000, cached 640_000, cost 18.42, "USD", period "Today", 14-day history, budget 50
export function TokenUsage(p: TokenUsageProps): JSX.Element; // Card with Stat-style cost (hz-tabular), budget ProgressBar (warning ≥80%), 3 mini stats (input/output/cached), Sparkline tone ai of history
```

**Tests** (`tests/ai/code.test.tsx`):
```tsx
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CodeBlock, DiffReview, ContextTray, ContextMeter, InlineSuggestion, SelectionToolbar, TokenUsage } from "../../src";

test("CodeBlock copy calls back with code", async () => {
  const onCopy = vi.fn();
  render(<CodeBlock code="val x = 1" language="kotlin" filename="X.kt" onCopy={onCopy} />);
  await userEvent.click(screen.getByRole("button", { name: /copy/i }));
  expect(onCopy).toHaveBeenCalledWith("val x = 1");
});

test("DiffReview accept all and hunk decision", async () => {
  const onAcceptAll = vi.fn(); const onHunkDecision = vi.fn();
  render(<DiffReview onAcceptAll={onAcceptAll} onHunkDecision={onHunkDecision} />);
  await userEvent.click(screen.getByRole("button", { name: "Accept all" }));
  expect(onAcceptAll).toHaveBeenCalled();
  await userEvent.click(screen.getAllByRole("button", { name: "Accept hunk" })[0]);
  expect(onHunkDecision).toHaveBeenCalledWith(0, expect.any(String), "accepted");
});

test("DiffReview split view", async () => {
  render(<DiffReview defaultView="split" />);
  expect(screen.getByRole("radio", { name: "Split" }).getAttribute("data-state")).toBe("on");
});

test("ContextTray remove", async () => {
  const onRemove = vi.fn();
  render(<ContextTray items={[{ id: "c", kind: "file", label: "RateTable.kt", tokens: 1200 }]} onRemove={onRemove} />);
  await userEvent.click(screen.getByRole("button", { name: "Remove RateTable.kt" }));
  expect(onRemove).toHaveBeenCalledWith("c");
});

test("ContextMeter warns near the limit", () => {
  const { container } = render(<ContextMeter used={170_000} limit={200_000} />);
  expect(container.innerHTML).toContain("text-hz-warning-fg");
});

test("InlineSuggestion Tab accepts", () => {
  const onAccept = vi.fn();
  render(<InlineSuggestion onAccept={onAccept} />);
  fireEvent.keyDown(screen.getByRole("group", { name: /suggestion/i }), { key: "Tab" });
  expect(onAccept).toHaveBeenCalled();
});

test("SelectionToolbar fires with the selected text", async () => {
  const onAction = vi.fn();
  render(<SelectionToolbar onAction={onAction} />);
  await userEvent.click(screen.getByRole("button", { name: /Explain/ }));
  expect(onAction).toHaveBeenCalledWith("explain", "rates.lookup(currency)");
});

test("TokenUsage shows cost", () => {
  render(<TokenUsage />);
  expect(screen.getByText(/18\.42/)).toBeTruthy();
});
```

Exports: `CodeBlock, DiffReview, ContextTray, ContextMeter, InlineSuggestion, SelectionToolbar, TokenUsage` + types (`DiffHunk`, `DiffFile`, `ContextItem`, `SelectionToolbarAction`). Update `Markdown` to use `CodeBlock` for fenced blocks. Expected-exports: those 7. Commit: `feat(ai): CodeBlock, DiffReview, ContextTray, ContextMeter, InlineSuggestion, SelectionToolbar, TokenUsage`.

---

### Task 28: Insight and flow

**Files:** `src/components/ai/WorkflowGraph.tsx`, `InsightCarousel.tsx`, `ParameterPanel.tsx`, `DecisionCard.tsx`, `AgentLiveView.tsx`
**Test:** `tests/ai/insight.test.tsx` · **Playground:** `ai-flow`, `ai-insights`, `ai-agent-screen`

**Interfaces:**
```ts
export interface FlowNode { id: string; label: string; kind?: "trigger" | "agent" | "tool" | "condition" | "output"; status?: "idle" | "running" | "done" | "error"; detail?: string }
export interface FlowEdge { from: string; to: string; label?: string }
export interface WorkflowGraphProps { nodes?: FlowNode[]; edges?: FlowEdge[]; direction?: "vertical" | "horizontal"; onNodeClick?: (id: string) => void; className?: string }
// default DEMO_FLOW: PR opened → Review agent → (condition "tests pass?") → Merge / Request changes
export function WorkflowGraph(p: WorkflowGraphProps): JSX.Element; // layered layout computed from edges (longest-path ranks, nodes centred per rank), SVG edges with rounded elbows; nodes are cards (kind icon, label, detail, status dot); running node border-hz-ai + shadow-hz-ai-glow; edges into a running node animate a dash offset flow; hz-grid-bg canvas

export interface Insight { id: string; title: string; value?: string; delta?: number; body?: string; series?: number[]; tone?: Tone }
export interface InsightCarouselProps { insights?: Insight[]; pageSize?: number; className?: string }
// default 6 insights (Test flakiness ↓, Build time, Agent success rate, Review turnaround, Token spend, Open incidents), pageSize 3
export function InsightCarousel(p: InsightCarouselProps): JSX.Element; // row of Cards with Sparkline + DeltaPill; pager dots + prev/next; page change cross-fades/slides

export interface ParameterField { id: string; label: string; min: number; max: number; step: number; value: number; format?: (v: number) => string; hint?: string }
export interface ParameterPanelProps { fields?: ParameterField[]; options?: { id: string; label: string; checked: boolean }[]; onChange?: (id: string, v: number | boolean) => void; onReset?: () => void; title?: string; className?: string }
// default title "Generation", fields Temperature 0.7 (0–2), Top-p 0.95 (0–1), Max tokens 4096 (256–32768), options Extended thinking (on), Stream responses (on)
export function ParameterPanel(p: ParameterPanelProps): JSX.Element; // Card with Slider rows (tone ai), live formatted values, Switch options, Reset ghost button

export interface DecisionOption { id: string; title: string; description: string; pros?: string[]; cons?: string[]; recommended?: boolean; effort?: "low" | "medium" | "high" }
export interface DecisionCardProps { options?: DecisionOption[]; value?: string; defaultValue?: string; onValueChange?: (id: string) => void; onConfirm?: (id: string) => void; title?: string; className?: string }
// default title "How should I fix the flaky test?", 3 options, one recommended
export function DecisionCard(p: DecisionCardProps): JSX.Element; // radio-card list; recommended gets a "Recommended" Badge tone ai and border-hz-ai; selected card elevates; pros/cons lists with Check/Minus; Confirm primary

export interface AgentLiveViewProps { agentName?: string; task?: string; state?: AgentState; frame?: React.ReactNode; log?: { time: string; text: string }[]; progress?: number; onPause?: () => void; onStop?: () => void; onTakeOver?: () => void; className?: string }
// default agentName "Apollo", task "Updating billing dashboard", state "acting", frame a mock browser window (title bar + skeleton page with a moving cursor dot), log 5 entries, progress 45
export function AgentLiveView(p: AgentLiveViewProps): JSX.Element; // "live view" frame with rounded-hz-window shadow-hz-3 and border-hz-ai when acting, LIVE badge with pulsing dot, action log sidebar (newest slides in), bottom controls Pause / Take over / Stop; cursor dot animates along a CSS keyframed path (disabled under reduced motion)
```

**Tests** (`tests/ai/insight.test.tsx`):
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WorkflowGraph, InsightCarousel, ParameterPanel, DecisionCard, AgentLiveView } from "../../src";

test("WorkflowGraph renders nodes and edges", () => {
  const { container } = render(<WorkflowGraph nodes={[{ id: "a", label: "Start" }, { id: "b", label: "End" }]} edges={[{ from: "a", to: "b" }]} />);
  expect(screen.getByText("Start")).toBeTruthy();
  expect(container.querySelectorAll("svg path[data-edge]")).toHaveLength(1);
});

test("WorkflowGraph node click", async () => {
  const onNodeClick = vi.fn();
  render(<WorkflowGraph onNodeClick={onNodeClick} />);
  await userEvent.click(screen.getAllByRole("button")[0]);
  expect(onNodeClick).toHaveBeenCalled();
});

test("InsightCarousel paginates", async () => {
  render(<InsightCarousel pageSize={3} />);
  const first = screen.getAllByRole("article").map((a) => a.textContent);
  await userEvent.click(screen.getByRole("button", { name: /next/i }));
  expect(screen.getAllByRole("article").map((a) => a.textContent)).not.toEqual(first);
});

test("ParameterPanel reset", async () => {
  const onReset = vi.fn();
  render(<ParameterPanel onReset={onReset} />);
  await userEvent.click(screen.getByRole("button", { name: /reset/i }));
  expect(onReset).toHaveBeenCalled();
});

test("DecisionCard confirm selected", async () => {
  const onConfirm = vi.fn();
  render(<DecisionCard onConfirm={onConfirm} />);
  await userEvent.click(screen.getByRole("button", { name: /confirm/i }));
  expect(onConfirm).toHaveBeenCalledWith(expect.any(String));
});

test("AgentLiveView controls", async () => {
  const onStop = vi.fn();
  render(<AgentLiveView onStop={onStop} />);
  expect(screen.getByText("LIVE")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: /stop/i }));
  expect(onStop).toHaveBeenCalled();
});
```

Exports: `WorkflowGraph, InsightCarousel, ParameterPanel, DecisionCard, AgentLiveView` + types. Expected-exports: those 5. Commit: `feat(ai): WorkflowGraph, InsightCarousel, ParameterPanel, DecisionCard, AgentLiveView`.

- [ ] **Wave 6 review gate:** Opus reviewer with spec, `docs/decisions.md`, `sketch/v5.html`, Tasks 24–28, wave diff, `screenshots/ai-*`. It must specifically check that the AI gradient appears only on AI-related UI and that streaming/caret behaviour matches the AI visual language. Fix, re-verify, commit `fix: wave 6 review findings`.

---

## Wave 7 — Composed screens and polish

### Task 29: Demo screens, README, polish sweep

**Files:**
- Create: `playground/src/screens/AdeScreen.tsx`, `playground/src/screens/AgentDashboard.tsx`, `playground/src/screens/SettingsScreen.tsx`, `playground/src/sections/screens.tsx`
- Create: `README.md`
- Test: `tests/screens/screens.test.tsx`

**Interfaces:**
- Consumes: every export from Waves 1–6, imported only from `"horizon-ui"` (the playground alias).
- Produces: sections `screens-ade`, `screens-agent-dashboard`, `screens-settings` (viewport 1440×900 in screenshots: pass `?w=1440` and have `screenshot.mjs` honour a per-section `viewport` field on `SectionDef`).

Screen contents:
- **AdeScreen**: `AppFrame` with `TitleBar aiActive`; left `DockPanel` Project/`Tree`; centre `EditorTabs` + `PathBar` + `CodeEditor` whose caret line carries a ghost suggestion and an `inlineHints` AI chip; right docked AI panel (380px): `AgentStatus` header, `ChatThread` (default conversation with thinking, tool calls, streaming answer, `CodeBlock`), `PermissionPrompt` pending at the bottom of the thread, `PromptComposer` with `ContextMeter compact` and attachments; bottom `DockPanel` with tabs Terminal / Problems (`Terminal`, `ProblemsList`); `StatusBar` with AI status item "Apollo · acting" in `hz-ai-shimmer`. A `DiffReview` opens in a `Sheet` from a "Review changes (2)" Button in the chat.
- **AgentDashboard**: `Sidebar` (Workspace section active "Runs"); header with `Breadcrumbs`, `SearchField` shortcut ⌘K, `CommandPalette` hotkey, primary `Button variant="ai"` "New agent"; `InsightCarousel`; two-column: `DataGrid` of runs (status Badges, duration, owner Avatar, cost) + right column `SessionList` and `TokenUsage`; `WorkflowGraph` of the active workflow in a `Card`; `Toaster` with one `toast.ai` fired on mount.
- **SettingsScreen**: `SettingsLayout` inside a `Dialog size="xl" defaultOpen`, AI Assistant › Models page with `ModelPicker`, `ParameterPanel`, `Switch` list, `SegmentedControl` for approval mode (Ask / Auto-edit / Full auto).

- [ ] **Step 1: Write the failing test**

`tests/screens/screens.test.tsx`:
```tsx
import { readFileSync, readdirSync } from "node:fs";
import { render } from "@testing-library/react";
import { HorizonProvider } from "../../src";
import { AdeScreen } from "../../playground/src/screens/AdeScreen";
import { AgentDashboard } from "../../playground/src/screens/AgentDashboard";
import { SettingsScreen } from "../../playground/src/screens/SettingsScreen";

vi.mock("horizon-ui", async () => await import("../../src"));

test.each([["AdeScreen", AdeScreen], ["AgentDashboard", AgentDashboard], ["SettingsScreen", SettingsScreen]])(
  "%s renders in both themes", (_n, Screen) => {
    for (const theme of ["light", "dark"] as const) {
      const { container, unmount } = render(<HorizonProvider theme={theme}><Screen /></HorizonProvider>);
      expect(container.textContent!.length).toBeGreaterThan(200);
      unmount();
    }
  },
);

test("screens import only from horizon-ui and react", () => {
  for (const f of readdirSync("playground/src/screens")) {
    const src = readFileSync(`playground/src/screens/${f}`, "utf8");
    for (const m of src.matchAll(/from\s+["']([^"']+)["']/g)) {
      expect(["horizon-ui", "react"], `${f} imports ${m[1]}`).toContain(m[1]);
    }
  }
});
```

Add to `vitest.config.ts` `test.alias: { "horizon-ui": "/src/index.ts" }` (resolve relative to root) so the playground imports resolve in tests.

- [ ] **Step 2: Run to verify failure** — `npx vitest run tests/screens` → FAIL (screens missing).

- [ ] **Step 3: Build the three screens** per "Screen contents"; register sections with `viewport: { width: 1440, height: 900 }`.

- [ ] **Step 4: Write README.md** covering: what HorizonUI is; install (`npm i` from the repo, import `horizon-ui/styles.css`); wrap in `HorizonProvider theme density`; the styling idiom (hz token utilities, force-shipped layout families, AI gradient rule, motion utilities); component group index with one line each; AI components are prop-driven (no fetching) with a streaming example using `StreamedAnswer streaming content={partial}`; development scripts table (build, test, dev, screenshots, check).

- [ ] **Step 5: Run everything**

Run: `npx vitest run && npm run build && npm run playground:build && npm run screenshots`
Expected: all PASS; class check clean; screenshots for every section in both themes.

- [ ] **Step 6: Polish sweep**

Dispatch an Opus reviewer over the complete `screenshots/` set (every section, both themes) with this rubric: consistent spacing/density across groups; elevation levels distinguishable in dark; no default-browser text or unstyled controls; AI gradient only on AI UI; motion end-states correct (no half-faded elements in screenshots); contrast of `fg-muted`/`fg-subtle` on every surface reads clearly; icons consistent in weight. Also check bundle size: `dist/index.js` and `dist/horizon-ui.css` sizes reported (budget: JS ≤ 600 KB unminified, CSS ≤ 450 KB including fonts); if over, report the largest contributors (`npx esbuild src/index.ts --bundle --external:react --external:react-dom --external:react/jsx-runtime --metafile=meta.json --outfile=/dev/null` then summarise inputs by bytes). Fix confirmed findings, re-run Step 5.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat(playground): ADE, agent dashboard and settings demo screens; README; polish"
```

---

## Wave 8 — Claude Design sync

### Task 30: Sync HorizonUI to a new Claude Design project

**Files:**
- Create: `.design-sync/config.json`, `.design-sync/NOTES.md`, `.design-sync/conventions.md`, `.design-sync/previews/<Name>.tsx` (one per component)

**Interfaces:**
- Consumes: `dist/index.js`, `dist/types/`, `dist/horizon-ui.css` from `npm run build`; the playground sections as composition references.

- [ ] **Step 1: Invoke `/design-sync`** from the `horizon-ui` repo root and follow the skill (package shape). It creates a new Claude Design project; propose the name "HorizonUI" and confirm with the user before creating it. Config to write:

```json
{
  "projectId": "<set by the skill at project creation>",
  "shape": "package",
  "pkg": "horizon-ui",
  "globalName": "HorizonUI",
  "buildCmd": "npm run build",
  "cssEntry": "dist/horizon-ui.css",
  "provider": { "component": "HorizonProvider", "props": { "theme": "light" } },
  "readmeHeader": ".design-sync/conventions.md"
}
```

Converter entry: `--entry ./dist/index.js --node-modules ./node_modules`.

- [ ] **Step 2: Author previews for every component** (`.design-sync/previews/<Name>.tsx`), porting the playground specimens: 2–6 named exports per component including a `DarkTheme` cell (nested `<HorizonProvider theme="dark">`). Overlays use `defaultOpen` and `cardMode: "single"` with a viewport; wide shell/AI components use `cardMode: "column"`. Grade every cell on the skill's absolute rubric until all are `good`; push verified batches as the skill's incremental path describes.

- [ ] **Step 3: Author the conventions header** (`.design-sync/conventions.md`) per the skill: wrap in `HorizonProvider`; the `hz` token utility vocabulary (surfaces, text, lines, status, categorical, syntax, AI); force-shipped layout families; the AI gradient rule; motion utilities; one ADE-style build snippet adapted from a verified preview. Validate every named class/token/component against the built CSS and bundle.

- [ ] **Step 4: Close out** per the skill (final driver run, full upload, reconciliation deletes, `_ds_sync.json` last), record Known render warns and Re-sync risks in NOTES.md, and commit the `.design-sync/` durable set:

```bash
git add .design-sync && git commit -m "design-sync: HorizonUI previews, conventions, config, notes"
```

---

## Self-review checklist (run by the plan author — done)

- Spec coverage: foundations (Tasks 2–6), actions (7–8), inputs (9–11), data display (12–15), feedback (16), overlays/navigation (17–20), IDE shell (21–23), AI/ADE (24–28), composed screens + polish (29), Claude Design sync (30). Behaviour rules are in Global Constraints and each task's API. Verification (typecheck via `npm run types`, smoke test, class check, screenshots, Opus review per wave) is in Tasks 4, 3, 6 and every wave gate.
- Type names used across tasks: `ControlState`, `ControlSize`, `Tone`, `Validation`, `FileKind`, `TreeNode`, `CodeLine`, `SyntaxKind`, `Language`, `ToolRunData`, `AgentState`, `ThoughtTraceProps`, `ModelOption`, `Attachment` — each defined once (Tasks 1, 9, 5, 14, 22, 26/25, 24, 25) and imported elsewhere.
- Revision 3 (v5 direction): tokens/tactile layer (Tasks 2–4), Lucide icons (Task 5), Key/Toolbar (Task 8), StatusPill (Task 12), ActionBar (Task 20), tray menus and palette (Tasks 18–19), sunken glide (Task 14), floating panels (Tasks 21–23), tactile AI surfaces (Tasks 25–27), renames per `docs/decisions.md`, Apollo demo copy, licence files and originality guard (Task 1).
