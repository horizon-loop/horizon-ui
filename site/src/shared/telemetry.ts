/* PostHog analytics for the website, EU cloud, cookieless: nothing is stored in the browser, so no consent banner. Events go
 * through PostHog's managed reverse proxy on our own domain (b.horizonui.dev, a CNAME to PostHog's EU proxy), so blockers
 * that drop *.posthog.com don't lose them; ui_host keeps links into the PostHog app on eu.posthog.com. The
 * project token comes from the build (GitHub Actions variable POSTHOG_PROJECT_TOKEN → VITE_POSTHOG_PROJECT_TOKEN); without
 * it, as in local dev, PostHog is never downloaded. Pageviews and clicks are autocaptured; session replay stays off.
 * A function, not a side-effect import: package.json marks only CSS as having side effects, so a bare import is dropped. */
export function startTelemetry(): void {
  const token = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN as string | undefined;
  if (!token) return;
  void import("posthog-js").then(({ default: posthog }) =>
    posthog.init(token, {
      api_host: "https://b.horizonui.dev",
      ui_host: "https://eu.posthog.com",
      defaults: "2026-08-30",
      cookieless_mode: "always",
      disable_session_recording: true,
    }),
  );
}
