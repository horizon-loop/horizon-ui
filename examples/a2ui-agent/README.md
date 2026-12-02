# A HorizonUI agent with A2UI

A minimal TypeScript agent that answers with HorizonUI surfaces. It loads the HorizonUI A2UI catalog
(`a2ui/catalog.json`, published as `https://horizonui.dev/a2ui/v1/catalog.json`) into `@a2ui/agent`, builds the system
prompt in the A2UI Express format, streams the model's answer and prints each A2UI message once the SDK has checked it
against the catalog.

```text
src/agent.ts    HorizonAgent: the catalog, the prompt, a streamed answer read part by part
src/models.ts   the model over fetch (any OpenAI-compatible server, or Anthropic), and recorded answers
src/cli.ts      npm start / npm run dry-run
src/record.ts   npm run transcripts: writes transcripts/ from the shared fixtures
transcripts/    one recorded answer per fixture (a2ui/fixtures), in Express
test/           the dry run rebuilds each fixture; both model clients against a local server
```

## Run it

In this checkout, `npm install` at the repository root is enough: the example resolves `@a2ui/agent` and `tsx` from
there. Outside it, copy the folder, `npm install`, and point `CATALOG_PATH` in `src/agent.ts` at
`node_modules/@horizonloop/a2ui/dist/catalog.json`.

```sh
# Without a key: replay a recorded answer (approval-card, run-summary, settings-form, diff-review)
npm run dry-run -- run-summary

# With a model: Anthropic, or any OpenAI-compatible server (OpenAI, a local server, a gateway)
ANTHROPIC_API_KEY=... A2UI_MODEL=<model> npm start -- "Summarize the last run of the invoice task"
OPENAI_API_KEY=... OPENAI_BASE_URL=http://localhost:11434/v1 A2UI_MODEL=<model> npm start -- "Ask me to approve the migration"

# The system prompt the model gets
npm start -- --print-prompt
```

A2UI messages go to stdout as JSON Lines; the answer's text and any rejected block go to stderr. Pipe stdout to
whatever renders the surface, for example `processor.processMessages(lines.map(JSON.parse))` with `@horizonloop/a2ui`,
or paste it into the playground at https://horizonui.dev/a2ui/#playground.

## How it works

```ts
const agent = new HorizonAgent();                       // loads the catalog once
const processor = agent.processor(rendererCapabilities); // per request: negotiates the catalogs with the renderer
const system = agent.systemPrompt(processor);            // the role, then the Express rules and the catalog
for await (const part of agent.answer(model({ system, prompt }), processor)) {
  // { type: "text" } | { type: "a2ui", messages } | { type: "error", error }
}
```

`answer` opens the processor's stream with `afterRejectedBlock: "continue"`: a block the catalog rejects becomes an
error part and the rest of the answer still arrives. A real renderer sends its capabilities with each request
(`readRendererCapabilities(metadata)`); the example uses what every HorizonUI renderer accepts,
`{"1.0": {"supportedCatalogIds": ["https://horizonui.dev/a2ui/v1/catalog.json"]}}`.

## Test

```sh
npm test
```

The dry run streams each transcript in small chunks and checks that the messages are valid and rebuild the fixture's
surface exactly; the CLI is run end to end; the OpenAI-compatible and Anthropic clients are run against a local server
that streams a recorded answer in each API's event format. `npm run transcripts` rewrites the transcripts after a
fixture changes.
