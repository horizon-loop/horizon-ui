/* The agent: the HorizonUI catalog loaded once, a system prompt built from it in the A2UI Express format, and each
 * model answer read as it streams, every A2UI message checked against the catalog before it is sent on. */
import { fileURLToPath } from "node:url";
import {
  A2uiGenerator, CatalogConfig, ExpressFormatFactory,
  type A2uiRequestProcessor, type AgentToRendererMessage, type RendererCapabilities, type StreamPart,
} from "@a2ui/agent";

export const HORIZON_CATALOG_ID = "https://horizonui.dev/a2ui/v1/catalog.json";
/** The catalog in this checkout; an app outside it loads `@horizonloop/a2ui/catalog.json` or the published URL. */
export const CATALOG_PATH = fileURLToPath(new URL("../../../a2ui/catalog.json", import.meta.url));

/** What a HorizonUI renderer (@horizonloop/a2ui, HorizonA2UI, horizon-compose-a2ui, horizon-a2ui) tells the agent it
 * draws. A real renderer sends this with its request (`readRendererCapabilities(metadata)`); the example fixes it. */
export const HORIZON_RENDERER: Record<string, RendererCapabilities> = { "1.0": { supportedCatalogIds: [HORIZON_CATALOG_ID] } };

const ROLE = [
  "You are the assistant inside a developer tool. Answer in one or two short sentences, then show the answer as one",
  "HorizonUI surface: approvals, run summaries, settings forms, diffs, plans, tables. Prefer the specific HorizonUI",
  "component to an assembly of generic ones, and keep the surface to what the user asked for.",
].join(" ");

/** The parts of an answer, in the order the model wrote them. */
export type AnswerPart =
  | { type: "text"; text: string }
  | { type: "a2ui"; messages: AgentToRendererMessage[] }
  | { type: "error"; error: Error };

/** Loads the catalog once and serves one request processor per conversation turn. */
export class HorizonAgent {
  private readonly generator: A2uiGenerator;

  constructor(catalogPath = CATALOG_PATH) {
    this.generator = new A2uiGenerator([CatalogConfig.fromPath(catalogPath)], undefined, new ExpressFormatFactory());
  }

  /** A processor for one renderer: its prompt snippet covers the Express rules and the negotiated catalog. */
  processor(capabilities: Record<string, RendererCapabilities> = HORIZON_RENDERER): A2uiRequestProcessor {
    return this.generator.createProcessor(capabilities);
  }

  /** The system prompt: the agent's role, then the format and catalog snippet. */
  systemPrompt(processor = this.processor()): string {
    return `${ROLE}\n\n${processor.promptSnippet}`;
  }

  /** Reads a streamed answer. Text passes through; each A2UI message is yielded once it has been checked against the
   * catalog. A rejected block yields an error part and the rest of the answer still comes through. */
  async *answer(chunks: AsyncIterable<string>, processor = this.processor()): AsyncGenerator<AnswerPart> {
    const stream = processor.openStream({ afterRejectedBlock: "continue" });
    for await (const chunk of chunks) yield* parts(stream.feed(chunk));
    yield* parts(stream.close());
  }
}

function* parts(stream: StreamPart[]): Generator<AnswerPart> {
  for (const part of stream) {
    if (part.type === "text") yield { type: "text", text: part.text };
    else if (part.type === "a2ui") yield { type: "a2ui", messages: part.a2ui };
    else yield { type: "error", error: part.error };
  }
}
