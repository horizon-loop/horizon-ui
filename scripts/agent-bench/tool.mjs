// The one command an agent runs: node tool.mjs <port> <tool> [args...]
// (as in UI SDK's harness, vercel-labs/ui benchmarks/agent/harness/tool.mjs, Apache-2.0).
const [port, tool, ...args] = process.argv.slice(2);
const response = await fetch(`http://127.0.0.1:${port}`, {
  method: "POST",
  headers: { authorization: `Bearer ${process.env.AGENT_BENCHMARK_TOKEN}` },
  body: JSON.stringify({ tool, args }),
});
console.log(await response.text());
