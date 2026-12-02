/* Where the answer's text comes from: a streaming chat model (any OpenAI-compatible endpoint, or Anthropic's Messages
 * API) over plain fetch, or a recorded answer replayed in chunks. Each source is an async iterable of text chunks. */
import { readFileSync, readdirSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

export interface ChatRequest {
  system: string;
  prompt: string;
}

/** One streamed model answer, as text chunks. */
export type ModelSource = (request: ChatRequest) => AsyncIterable<string>;

/** Reads a server-sent events body and yields each event's `data` field. */
async function* sseData(response: Response): AsyncGenerator<string> {
  if (!response.ok || !response.body) throw new Error(`model request failed: ${response.status} ${await response.text()}`);
  const decoder = new TextDecoder();
  let buffer = "";
  for await (const bytes of response.body) {
    buffer += decoder.decode(bytes, { stream: true });
    let end: RegExpExecArray | null;
    while ((end = /\r?\n\r?\n/.exec(buffer))) {
      const event = buffer.slice(0, end.index);
      buffer = buffer.slice(end.index + end[0].length);
      const data = event.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trimStart()).join("\n");
      if (data) yield data;
    }
  }
}

/** Any endpoint that speaks the OpenAI chat completions API with `stream: true`. */
export function openAiCompatible(options: { apiKey: string; model: string; baseUrl?: string }): ModelSource {
  const baseUrl = (options.baseUrl ?? "https://api.openai.com/v1").replace(/\/$/, "");
  return async function* ({ system, prompt }) {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${options.apiKey}` },
      body: JSON.stringify({
        model: options.model,
        stream: true,
        messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
      }),
    });
    for await (const data of sseData(response)) {
      if (data === "[DONE]") return;
      const text = JSON.parse(data).choices?.[0]?.delta?.content;
      if (typeof text === "string" && text) yield text;
    }
  };
}

/** Anthropic's Messages API with `stream: true`. */
export function anthropic(options: { apiKey: string; model: string; baseUrl?: string; maxTokens?: number }): ModelSource {
  const baseUrl = (options.baseUrl ?? "https://api.anthropic.com").replace(/\/$/, "");
  return async function* ({ system, prompt }) {
    const response = await fetch(`${baseUrl}/v1/messages`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": options.apiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: options.model,
        max_tokens: options.maxTokens ?? 8192,
        stream: true,
        system,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    for await (const data of sseData(response)) {
      const event = JSON.parse(data);
      if (event.type === "content_block_delta" && event.delta?.type === "text_delta") yield event.delta.text as string;
      if (event.type === "error") throw new Error(`model error: ${event.error?.message ?? data}`);
      if (event.type === "message_stop") return;
    }
  };
}

/** The model from the environment: `ANTHROPIC_API_KEY`, else `OPENAI_API_KEY` (with `OPENAI_BASE_URL` for any other
 * OpenAI-compatible server). `A2UI_MODEL` names the model. Undefined when no key is set. */
export function modelFromEnv(env: NodeJS.ProcessEnv = process.env): { name: string; source: ModelSource } | undefined {
  const model = env.A2UI_MODEL;
  if (env.ANTHROPIC_API_KEY) {
    if (!model) throw new Error("Set A2UI_MODEL to the Anthropic model to use.");
    return { name: `anthropic:${model}`, source: anthropic({ apiKey: env.ANTHROPIC_API_KEY, model, baseUrl: env.ANTHROPIC_BASE_URL }) };
  }
  if (env.OPENAI_API_KEY) {
    if (!model) throw new Error("Set A2UI_MODEL to the model to use.");
    return { name: `openai-compatible:${model}`, source: openAiCompatible({ apiKey: env.OPENAI_API_KEY, model, baseUrl: env.OPENAI_BASE_URL }) };
  }
  return undefined;
}

/* ---------------------------------------------------------------- recorded answers */

export const TRANSCRIPTS_DIR = fileURLToPath(new URL("../transcripts/", import.meta.url));

/** A recorded turn: the user's prompt and the model's whole answer, A2UI Express in `<a2ui>` tags. */
export interface Transcript {
  prompt: string;
  response: string;
}

export const transcriptNames = (): string[] =>
  readdirSync(TRANSCRIPTS_DIR).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();

export function readTranscript(name: string): Transcript {
  return JSON.parse(readFileSync(`${TRANSCRIPTS_DIR}${name}.json`, "utf8")) as Transcript;
}

/** Replays a recorded answer the way a model streams it: in small uneven chunks, `delayMs` apart. */
export function replay(transcript: Transcript, delayMs = 0): ModelSource {
  return async function* () {
    const text = transcript.response;
    for (let at = 0, i = 0; at < text.length; i++) {
      const size = 8 + ((i * 7) % 23);
      yield text.slice(at, at + size);
      at += size;
      if (delayMs) await sleep(delayMs);
    }
  };
}
