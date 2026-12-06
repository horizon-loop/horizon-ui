/* The hosted server's own pages (the sign-in consent page and its errors), drawn with HorizonUI and rendered to HTML on
 * the server. The consent page is the approved "Handshake" design (plans/hosted-mcp-signin.bluedoc.json): the app's
 * keycap and HorizonUI's meeting over OAuth, the limit jump, one large key. The buttons are plain form submits; the
 * one script picks light or dark before first paint and maps Enter and Esc to them. The stylesheet is HorizonUI's plus
 * these pages' utilities (pages.css), served at PAGES_CSS_PATH. */
import { Avatar, Badge, Button, Card, Divider, HorizonProvider, Icons, Inline, InlineAlert, Kbd, Link, PropertyGrid, Stack, Stat, StatusPill, Tray } from "@horizonloop/ui";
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

/* The server renders dark; this switches to light when the system asks for it, before the page is painted. Enter
 * presses Continue and Esc presses Cancel, as their keycaps say; Enter on a focused button or link keeps its own
 * meaning. */
const PAGE_SCRIPT = `if(matchMedia("(prefers-color-scheme: light)").matches)document.querySelector("[data-hz-theme]").dataset.hzTheme="light";`
  + `addEventListener("keydown",e=>{if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;const t=e.target;`
  + `if(e.key==="Escape")document.querySelector('button[value="deny"]')?.click();`
  + `else if(e.key==="Enter"&&!(t instanceof HTMLButtonElement||t instanceof HTMLAnchorElement))document.querySelector('button[value="approve"]')?.click()})`;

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
          <div className="flex w-full max-w-[32rem] flex-col items-center gap-6">
            {body}
            <p className="text-hz-xs text-hz-fg-muted">
              What the server keeps: <Link href="https://horizonui.dev/privacy/" muted>horizonui.dev/privacy</Link>
            </p>
          </div>
        </HorizonProvider>
        <script dangerouslySetInnerHTML={{ __html: PAGE_SCRIPT }} />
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

/** HorizonUI's mark on a keycap: the right half of the handshake, and the failure page's header. */
function MarkKey() {
  return <Tray padding="sm" radius="key"><Mark size={40} /></Tray>;
}

/** The consent page: the app and HorizonUI meeting over OAuth, what signing in gives, which app asks and where access
 * goes, then Continue with GitHub or Cancel. Every string the app supplied (its name, domain, redirect host) is text
 * React escapes. */
export function consentPage(d: ConsentDescription, handle: string, limits: { anonymous: number; signedIn: number }, headers: Headers): Response {
  return html(`${d.clientName} wants to use HorizonUI`, (
    <form method="post" className="flex w-full flex-col items-center gap-6">
      <input type="hidden" name="handle" value={handle} />
      <Inline gap={3}>
        <Tray padding="sm" radius="key"><Avatar name={d.clientName} size={40} /></Tray>
        <Divider variant="dashed" className="w-8" />
        <Badge tone="neutral" icon={<Icons.Lock />}>OAuth</Badge>
        <Divider variant="dashed" className="w-8" />
        <MarkKey />
      </Inline>
      <Stack gap={2} align="center">
        <h1 className="text-center text-hz-xl font-semibold text-hz-fg sm:text-hz-2xl">{d.clientName} wants to use HorizonUI</h1>
        <p className="text-center text-hz-base text-hz-fg-muted">
          Sign in with GitHub to give it the full rate. We learn your account id and login: no email, no repositories.
        </p>
      </Stack>
      <Tray className="w-full">
        <Inline justify="between" gap={3} className="w-full">
          <Stat label="Signed out" value={String(limits.anonymous)} unit="calls/min" delta={null} />
          <Icons.ArrowRight className="size-5 text-hz-fg-muted" />
          <Stack gap={1} align="end">
            <Stat label="Signed in" value={String(limits.signedIn)} unit="calls/min" delta={null} />
            <Badge tone="success" size="sm">{Math.round(limits.signedIn / limits.anonymous)}× the rate</Badge>
          </Stack>
        </Inline>
      </Tray>
      <div className="w-full">
        <PropertyGrid
          rows={[
            { key: "App", value: d.clientName },
            {
              key: "Published by",
              value: d.clientDomain
                ? <Inline gap={2}><span>{d.clientDomain}</span><Badge tone="success" size="sm" icon={<Icons.ShieldCheck />}>Verified</Badge></Inline>
                : <Badge tone="warning" size="sm">Not verified</Badge>,
            },
            { key: "Access goes to", value: d.redirectHost, mono: true },
          ]}
        />
      </div>
      {d.redirectIsLoopback && (
        <Stack gap={2} align="center">
          <StatusPill status="warning" label="Local app" detail={d.redirectHost} />
          <p className="text-center text-hz-sm text-hz-fg-muted">Continue only if you just started signing in from {d.clientName}.</p>
        </Stack>
      )}
      <Stack gap={2} className="w-full">
        <Button type="submit" name="decision" value="approve" variant="primary" size="lg" fullWidth leading={<GitHubMark />} trailing={<Kbd keys={["↵"]} size="sm" />}>
          Continue with GitHub
        </Button>
        <Button type="submit" name="decision" value="deny" variant="ghost" size="lg" fullWidth trailing={<Kbd keys={["Esc"]} size="sm" />}>
          Cancel
        </Button>
      </Stack>
    </form>
  ), { headers });
}

/** A sign-in that cannot go on: what went wrong, and where to start again. */
export function failurePage(message: string, status: number): Response {
  return html("Sign-in failed", (
    <>
      <MarkKey />
      <Card elevation={2} padding="lg" title="Sign-in failed" description={null} className="w-full">
        <Stack gap={3} className="pt-2">
          <InlineAlert tone="danger">{message}</InlineAlert>
          <p className="text-hz-sm text-hz-fg-muted">Start again from your MCP client.</p>
        </Stack>
      </Card>
    </>
  ), { status });
}
