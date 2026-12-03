/* What render.ts asks the render page (page.tsx) to draw, and what the page answers. */
export type RenderTheme = "light" | "dark";

export type RenderRequest =
  | { kind: "story"; component: string; story: string; theme: RenderTheme }
  | { kind: "a2ui"; messages: unknown[]; theme: RenderTheme };

export type RenderResult = { ok: true } | { ok: false; error: string };

declare global {
  interface Window {
    /** Set by the render page once its bundle has loaded. */
    hzRender?: (request: RenderRequest) => Promise<RenderResult>;
  }
}
