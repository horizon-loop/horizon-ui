/* The hosted HorizonUI MCP server, https://mcp.horizonui.dev/mcp: a Cloudflare Worker serving create-server.ts over
 * Streamable HTTP, stateless (a fresh server and transport per request, JSON answers, no SSE), without render. Request
 * bodies are never logged: validate_a2ui input can hold the user's own data. Each tool call sends one PostHog event
 * with the tool's name and the client's name, never arguments or identity. */
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import data from "hz:data";
import { DATA_TOOLS, createServer } from "./create-server";
import { isRecord } from "./messages";
// Evaluated at startup, not inside the first validate_a2ui call: it bundles the renderer, React included.
import "./validate";

export interface Env {
  /** PostHog project token (public, as on the website); unset in local dev, which sends no events. */
  POSTHOG_PROJECT_TOKEN?: string;
}

/** Decides whether a request with this many tool calls runs: a refusal response, or undefined to go ahead. */
export type Admit = (toolCalls: number) => Promise<Response | undefined>;

const MAX_BODY = 256 * 1024;
/** JSON-RPC batches: older clients may send a few messages at once; more is not a client. */
const MAX_MESSAGES = 8;
const POSTHOG_CAPTURE = "https://b.horizonui.dev/i/v0/e/";

export function rpcError(status: number, code: number, message: string, headers?: Record<string, string>): Response {
  return Response.json({ jsonrpc: "2.0", error: { code, message }, id: null }, { status, headers });
}

/** The body as text, or undefined past MAX_BODY: by its declared length, else counted while it streams. */
async function readCapped(request: Request): Promise<string | undefined> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return undefined;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel();
      return undefined;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    bytes.set(c, at);
    at += c.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

/* The client's name for the tool-call events. Initialize carries it, and the server is stateless, so the initialize
 * answer hands it back as the session id ("<uuid>:<name>"), which clients send on every later request. The id names no
 * session here and is never stored or sent on: only the name part is read. */
const SESSION_HEADER = "mcp-session-id";

function clientOf(request: Request, messages: unknown[]): string {
  for (const m of messages) {
    if (isRecord(m) && m.method === "initialize" && isRecord(m.params) && isRecord(m.params.clientInfo) && typeof m.params.clientInfo.name === "string") {
      return m.params.clientInfo.name.slice(0, 64);
    }
  }
  const session = request.headers.get(SESSION_HEADER);
  const at = session?.indexOf(":") ?? -1;
  if (!session || at < 0) return "unknown";
  try {
    return decodeURIComponent(session.slice(at + 1)).slice(0, 64);
  } catch {
    // A session id this server did not issue.
    return "unknown";
  }
}

function sendEvents(env: Env, ctx: ExecutionContext, tools: string[], client: string): void {
  const token = env.POSTHOG_PROJECT_TOKEN;
  if (!token) return;
  for (const tool of tools) {
    const event = {
      api_key: token,
      event: "mcp_tool_call",
      // A fresh id per event: no person, no profile, no IP-based location.
      distinct_id: crypto.randomUUID(),
      properties: { tool, client, $process_person_profile: false, $geoip_disable: true },
    };
    ctx.waitUntil(fetch(POSTHOG_CAPTURE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(event) }).then(() => undefined, () => undefined));
  }
}

/** One POST /mcp: size and batch caps, then `admit` with the request's tool-call count, then the MCP server. */
export async function serveMcp(request: Request, env: Env, ctx: ExecutionContext, admit: Admit): Promise<Response> {
  const text = await readCapped(request);
  if (text === undefined) return rpcError(413, -32600, `Request body over ${MAX_BODY / 1024} KB.`);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return rpcError(400, -32700, "Parse error: the body is not JSON.");
  }
  const messages = Array.isArray(body) ? body : [body];
  if (messages.length > MAX_MESSAGES) return rpcError(400, -32600, `At most ${MAX_MESSAGES} messages per request.`);
  const calls = messages.filter((m) => isRecord(m) && m.method === "tools/call");
  const refused = await admit(calls.length);
  if (refused) return refused;

  const server = createServer(data);
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  const response = await transport.handleRequest(request, { parsedBody: body });

  const client = clientOf(request, messages);
  const known: readonly string[] = DATA_TOOLS;
  // Only our own tool names: any other string a client sends as a name is its input, not ours to record.
  sendEvents(env, ctx, calls.flatMap((m) => (isRecord(m.params) && typeof m.params.name === "string" && known.includes(m.params.name) ? [m.params.name] : [])), client);
  if (!messages.some((m) => isRecord(m) && m.method === "initialize") || !response.ok) return response;
  const answer = new Response(response.body, response);
  answer.headers.set(SESSION_HEADER, `${crypto.randomUUID()}:${encodeURIComponent(client)}`);
  return answer;
}

/** GET / : what this endpoint serves, for uptime checks and the curious. */
export function health(): Response {
  return Response.json({ name: "horizonui", version: data.version, mcp: "/mcp", tools: DATA_TOOLS });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/" && request.method === "GET") return health();
    if (pathname !== "/mcp") return new Response("Not found\n", { status: 404 });
    if (request.method !== "POST") return rpcError(405, -32000, "Method not allowed: this server is stateless and answers POST only.", { Allow: "POST" });
    return serveMcp(request, env, ctx, async () => undefined);
  },
} satisfies ExportedHandler<Env>;
