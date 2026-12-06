/* Optional GitHub sign-in for the hosted server, on @cloudflare/workers-oauth-provider: this Worker is the MCP
 * authorization server and its only resource, and GitHub only says who the user is (no scopes: public profile).
 *
 *   /mcp without a token   anonymous, 20 tool calls a minute per IP (ANON_LIMIT); past that a 401 whose
 *                          WWW-Authenticate names the OAuth metadata, so the client offers sign-in
 *   /mcp with a token      the provider checks it, then 240 tool calls a minute per GitHub account (USER_LIMIT)
 *   /authorize             consent page (DCR clients name themselves, so every client is shown), then GitHub
 *   /callback              GitHub's answer: the token goes no further than reading the user's id and login
 *   /token, /register, /.well-known/*   the provider's own
 *
 * The KV (OAUTH_KV) keeps, beside each grant, only the GitHub id (as the grant's user) and login (encrypted props). */
import { AuthorizationError, CimdFetchError, OAuthProvider, authorizationErrorRedirect } from "@cloudflare/workers-oauth-provider";
import type { ConsentDescription, OAuthHelpers } from "@cloudflare/workers-oauth-provider";
import type { Admit, Env as McpEnv } from "./worker";

export interface Env extends McpEnv {
  OAUTH_KV: KVNamespace;
  /** Set by the provider for the sign-in pages. */
  OAUTH_PROVIDER: OAuthHelpers;
  ANON_LIMIT: RateLimit;
  USER_LIMIT: RateLimit;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  /** Signs the cookie that remembers a browser's consent per client. */
  COOKIE_ENCRYPTION_KEY: string;
}

/** What a token carries: the GitHub account it was issued to. */
interface Props {
  id: number;
  login: string;
}

type ServeMcp = (request: Request, env: Env, ctx: ExecutionContext, admit: Admit) => Promise<Response>;

const ANON_PER_MINUTE = 20;
const USER_PER_MINUTE = 240;

/** True while every one of `calls` tool calls fits under the limiter's count for `key`. */
async function within(limiter: RateLimit, key: string, calls: number): Promise<boolean> {
  for (let i = 0; i < calls; i++) if (!(await limiter.limit({ key })).success) return false;
  return true;
}

const escape = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function page(title: string, body: string, init?: ResponseInit): Response {
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(title)}</title>`
      + `<body style="font:16px/1.5 system-ui,sans-serif;max-width:34rem;margin:3rem auto;padding:0 1rem">${body}</body></html>`,
    { ...init, headers },
  );
}

function consentPage(d: ConsentDescription, handle: string, headers: Headers): Response {
  const name = escape(d.clientName);
  const origin = d.clientDomain ? `Published by <strong>${escape(d.clientDomain)}</strong>.` : "This app registered itself; its name is not verified.";
  return page(`Sign in to HorizonUI MCP`, `<h1>Sign in to HorizonUI MCP from ${name}?</h1>
<p>${origin} Access goes to <strong>${escape(d.redirectHost)}</strong>.</p>
${d.redirectIsLoopback ? "<p><strong>This sends access to an app on your computer.</strong> Continue only if you just started signing in from it.</p>" : ""}
<p>Signing in lifts the limit from ${ANON_PER_MINUTE} to ${USER_PER_MINUTE} tool calls a minute. GitHub tells us your account id and login, nothing else: no email, no repositories.</p>
<form method="post"><input type="hidden" name="handle" value="${escape(handle)}">
<p><button name="decision" value="approve">Continue with GitHub</button> <button name="decision" value="deny">Cancel</button></p></form>`, { headers });
}

const base64url = (bytes: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** Hands the approved request to GitHub, with PKCE; the verifier stays with the provider until the callback. */
async function toGitHub(oauth: OAuthHelpers, env: Env, origin: string, request: Parameters<OAuthHelpers["beginUpstream"]>[0], headers?: Headers): Promise<Response> {
  const verifier = crypto.randomUUID() + crypto.randomUUID();
  const upstream = await oauth.beginUpstream(request, { data: { verifier }, headers });
  const challenge = base64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  const url = new URL("https://github.com/login/oauth/authorize");
  url.search = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID,
    redirect_uri: `${origin}/callback`,
    state: upstream.state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();
  upstream.headers.set("Location", url.href);
  return new Response(null, { status: 302, headers: upstream.headers });
}

/** GitHub's code → the account's id and login. The GitHub token is used for that one call and dropped. */
async function githubUser(env: Env, origin: string, code: string, verifier: string): Promise<Props> {
  const exchange = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: `${origin}/callback`, code_verifier: verifier }),
  });
  const token: { access_token?: string; error?: string } = await exchange.json();
  if (!token.access_token) throw new Error(`GitHub refused the sign-in (${token.error ?? exchange.status}).`);
  const user = await fetch("https://api.github.com/user", {
    headers: { Authorization: `Bearer ${token.access_token}`, Accept: "application/vnd.github+json", "User-Agent": "horizonui-mcp" },
  });
  if (!user.ok) throw new Error(`GitHub did not answer who signed in (${user.status}).`);
  const { id, login }: Props = await user.json();
  return { id, login };
}

async function signInPages(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const oauth = env.OAUTH_PROVIDER;
  // No subject: who the user is is known only after GitHub, so a remembered consent belongs to the browser.
  const remember = { secret: env.COOKIE_ENCRYPTION_KEY };
  try {
    if (url.pathname === "/authorize" && request.method === "GET") {
      const auth = await oauth.parseAuthRequest(request);
      if (await oauth.isConsentRemembered(request, auth, remember)) return await toGitHub(oauth, env, url.origin, auth);
      const details = await oauth.describeConsent(auth);
      const consent = await oauth.beginConsent(auth);
      return consentPage(details, consent.handle, consent.headers);
    }
    if (url.pathname === "/authorize" && request.method === "POST") {
      const form = await request.formData();
      const handle = String(form.get("handle"));
      if (form.get("decision") !== "approve") {
        const denied = await oauth.denyConsent(request, handle);
        denied.headers.set("Location", denied.redirectTo);
        return new Response(null, { status: 302, headers: denied.headers });
      }
      const approved = await oauth.approveConsent(request, handle, { remember });
      return await toGitHub(oauth, env, url.origin, approved.request, approved.headers);
    }
    if (url.pathname === "/callback" && request.method === "GET") {
      const resumed = await oauth.finishUpstream<{ verifier: string }>(request);
      const code = url.searchParams.get("code");
      if (url.searchParams.get("error") || !code) {
        resumed.headers.set("Location", authorizationErrorRedirect(resumed.request, "access_denied"));
        return new Response(null, { status: 302, headers: resumed.headers });
      }
      let user: Props;
      try {
        user = await githubUser(env, url.origin, code, resumed.data.verifier);
      } catch (e) {
        return page("Sign-in failed", `<h1>Sign-in failed</h1><p>${escape(e instanceof Error ? e.message : String(e))} Start again from your MCP client.</p>`, { status: 502 });
      }
      const { redirectTo } = await oauth.completeAuthorization({
        request: resumed.request,
        userId: String(user.id),
        metadata: {},
        scope: resumed.request.scope,
        props: user,
      });
      resumed.headers.set("Location", redirectTo);
      return new Response(null, { status: 302, headers: resumed.headers });
    }
  } catch (e) {
    // Redirect only to a client and redirect URI the provider validated; anything else is shown here.
    if (e instanceof AuthorizationError && e.redirectTo) return Response.redirect(e.redirectTo, 302);
    if (e instanceof AuthorizationError || e instanceof CimdFetchError) {
      const message = e instanceof AuthorizationError ? e.description : "This app could not be verified.";
      return page("Sign-in failed", `<h1>Sign-in failed</h1><p>${escape(message)} Start again from your MCP client.</p>`, { status: 400 });
    }
    throw e;
  }
  return new Response("Not found\n", { status: 404 });
}

/** One provider per origin: the resource and issuer are this Worker's own URL (localhost under wrangler dev). */
const providers = new Map<string, OAuthProvider<Env>>();

function providerFor(origin: string, serve: ServeMcp): OAuthProvider<Env> {
  let provider = providers.get(origin);
  if (!provider) {
    provider = new OAuthProvider<Env>({
      apiRoute: "/mcp",
      apiHandler: {
        fetch: (request, env, ctx) => {
          const { id } = (ctx as ExecutionContext<Props>).props;
          return serve(request, env, ctx, async (calls) =>
            (await within(env.USER_LIMIT, `github:${id}`, calls))
              ? undefined
              : { status: 429, message: `Over ${USER_PER_MINUTE} tool calls a minute for this GitHub account. Try again in a minute.`, headers: { "Retry-After": "60" } });
        },
      },
      defaultHandler: { fetch: (request, env) => signInPages(request, env) },
      authorizeEndpoint: "/authorize",
      tokenEndpoint: "/token",
      clientRegistrationEndpoint: "/register",
      clientIdMetadataDocumentEnabled: true,
      resourceMetadata: { resource: `${origin}/mcp`, authorization_servers: [origin], resource_name: "HorizonUI MCP" },
    });
    providers.set(origin, provider);
  }
  return provider;
}

/** The Worker: anonymous /mcp under the per-IP limit, everything else (tokens, sign-in, metadata) through the provider. */
export function withSignIn(serve: ServeMcp, health: () => Response): ExportedHandler<Env> {
  return {
    async fetch(request, env, ctx) {
      const url = new URL(request.url);
      // OAuth needs https (the provider refuses an http issuer off loopback): send plain http over before anything else.
      if (url.protocol === "http:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
        url.protocol = "https:";
        return Response.redirect(url.href, 308);
      }
      if (url.pathname === "/" && request.method === "GET") return health();
      if (url.pathname === "/mcp" && !request.headers.has("authorization")) {
        // Cloudflare sets this header itself; a client cannot choose its own key.
        const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
        return serve(request, env, ctx, async (calls) =>
          (await within(env.ANON_LIMIT, ip, calls))
            ? undefined
            : {
              status: 401,
              message: `Over ${ANON_PER_MINUTE} tool calls a minute without signing in. Sign in with GitHub for ${USER_PER_MINUTE}.`,
              headers: { "WWW-Authenticate": `Bearer realm="OAuth", resource_metadata="${url.origin}/.well-known/oauth-protected-resource/mcp"` },
            });
      }
      return providerFor(url.origin, serve).fetch(request, env, ctx);
    },
  };
}
