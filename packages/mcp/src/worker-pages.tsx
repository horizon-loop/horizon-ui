/* The hosted server's own pages (the sign-in consent page and its errors), drawn with HorizonUI and rendered to HTML on
 * the server. The only script picks light or dark from the system setting before first paint; the buttons are plain
 * form submits. The stylesheet is HorizonUI's plus these pages' utilities (pages.css), served at PAGES_CSS_PATH. */
import { Button, Card, HorizonProvider, Inline, InlineAlert, Link, PropertyGrid, Stack } from "@horizonloop/ui";
import type { ConsentDescription } from "@cloudflare/workers-oauth-provider";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { css, hash } from "hz:pages-css";
import { Mark } from "../../../site/src/shared/Mark";

/** Named by content: a new stylesheet gets a new URL, so the old one may be cached for good. */
export const PAGES_CSS_PATH = `/assets/horizonui-${hash}.css`;

export function pagesCss(): Response {
  return new Response(css, { headers: { "Content-Type": "text/css; charset=utf-8", "Cache-Control": "public, max-age=31536000, immutable" } });
}

// The server renders dark; this switches to light when the system asks for it, before the page is painted.
const THEME_SCRIPT = `if(matchMedia("(prefers-color-scheme: light)").matches)document.querySelector("[data-hz-theme]").dataset.hzTheme="light"`;

function html(title: string, body: ReactNode, init?: ResponseInit): Response {
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  const page = renderToStaticMarkup(
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="dark light" />
        <meta name="robots" content="noindex" />
        <title>{title}</title>
        {/* No favicon of our own: this keeps the browser from asking for /favicon.ico. */}
        <link rel="icon" href="data:," />
        <link rel="stylesheet" href={PAGES_CSS_PATH} />
      </head>
      <body style={{ margin: 0 }}>
        <HorizonProvider theme="dark" className="flex min-h-dvh items-center justify-center p-6">
          <Stack gap={4} className="w-full max-w-[30rem]">
            <Inline gap={2}>
              <Mark size={28} />
              <span className="text-hz-md font-semibold text-hz-fg">HorizonUI MCP</span>
            </Inline>
            {body}
            <p className="text-hz-xs text-hz-fg-muted">
              What the server keeps: <Link href="https://horizonui.dev/privacy/" muted>horizonui.dev/privacy</Link>
            </p>
          </Stack>
        </HorizonProvider>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </body>
    </html>,
  );
  return new Response(`<!doctype html>${page}`, { ...init, headers });
}

/** GitHub's mark (the Octicon), in currentColor. */
function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

/** The consent page: which app asks, where access goes, then Continue with GitHub or Cancel. Every string the app
 * supplied (its name, domain, redirect host) is text React escapes. */
export function consentPage(d: ConsentDescription, handle: string, limits: { anonymous: number; signedIn: number }, headers: Headers): Response {
  return html(`Sign in to HorizonUI MCP from ${d.clientName}`, (
    <form method="post">
      <input type="hidden" name="handle" value={handle} />
      <Card
        elevation={2}
        padding="lg"
        title="Sign in to HorizonUI MCP"
        description={null}
        footer={(
          <Inline justify="end" gap={2}>
            <Button type="submit" name="decision" value="deny">Cancel</Button>
            <Button type="submit" name="decision" value="approve" variant="primary" leading={<GitHubMark />}>Continue with GitHub</Button>
          </Inline>
        )}
      >
        <Stack gap={4} className="pt-2">
          <PropertyGrid
            rows={[
              { key: "App", value: d.clientName },
              { key: "Published by", value: d.clientDomain ?? "Not verified" },
              { key: "Access goes to", value: d.redirectHost, mono: true },
            ]}
          />
          {d.redirectIsLoopback && (
            <InlineAlert tone="warning" title="This sends access to an app on your computer">
              Continue only if you just started signing in from it.
            </InlineAlert>
          )}
          <p className="text-hz-sm text-hz-fg-muted">
            Signing in raises the limit from {limits.anonymous} to {limits.signedIn} tool calls a minute. GitHub tells
            us your account id and login, nothing else: no email, no repositories.
          </p>
        </Stack>
      </Card>
    </form>
  ), { headers });
}

/** A sign-in that cannot go on: what went wrong, and where to start again. */
export function failurePage(message: string, status: number): Response {
  return html("Sign-in failed", (
    <Card elevation={2} padding="lg" title="Sign-in failed" description={null}>
      <Stack gap={3} className="pt-2">
        <InlineAlert tone="danger">{message}</InlineAlert>
        <p className="text-hz-sm text-hz-fg-muted">Start again from your MCP client.</p>
      </Stack>
    </Card>
  ), { status });
}
