/* Every A2UI fixture passes both validators agents use: @horizonloop/a2ui-agent's validate() and the MCP server's
 * validate_a2ui (validateMessages), strict. A fault either reports on a surface the renderer draws is a false positive. */
import { readFileSync, readdirSync } from "node:fs";
import { validate } from "../../packages/a2ui-agent/src/validate";
import { validateMessages } from "../../packages/mcp/src/validate";

const FIXTURES = readdirSync("a2ui/fixtures").filter((f) => f.endsWith(".json")).sort();

test.each(FIXTURES)("%s passes a2ui-agent validate() and validate_a2ui", (file) => {
  const messages = JSON.parse(readFileSync(`a2ui/fixtures/${file}`, "utf8"));
  expect(validate(messages).errors).toEqual([]);
  expect(validateMessages(messages, true).problems).toEqual([]);
});
