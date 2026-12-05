/* Sets the release line's version everywhere it is written: @horizonloop/ui, @horizonloop/a2ui (and its peer range on
 * @horizonloop/ui), the lockfile's entries for both, and the Claude Code plugin with its marketplace entry.
 *
 *   npm run set-version -- 0.4.2
 *
 * scripts/publish-npm.sh refuses to publish while any of them differ. The agent packages (@horizonloop/a2ui-agent,
 * @horizonloop/mcp) version on their own and are left alone. */
import { readFileSync, writeFileSync } from "node:fs";

const version = process.argv[2];
if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version ?? "")) {
  console.error("usage: npm run set-version -- <major.minor.patch>");
  process.exit(2);
}

/* Text replacements keep each file's own layout (one-line arrays and objects); each must match exactly `count` times. */
const replace = (file, pattern, value, count = 1) => {
  const text = readFileSync(file, "utf8");
  const found = text.match(new RegExp(pattern.source, "g"))?.length ?? 0;
  if (found !== count) throw new Error(`${file}: expected ${count} match(es) of ${pattern}, found ${found}`);
  writeFileSync(file, text.replace(new RegExp(pattern.source, "g"), value));
};
const VERSION = /^(\s*)"version": "[^"]+"/m;
const setVersion = (file, count = 1) => {
  const text = readFileSync(file, "utf8");
  // Only top-level "version" keys at the file's own indentation: two spaces in package.json, more in the marketplace list.
  const lines = text.split("\n");
  let changed = 0;
  for (let i = 0; i < lines.length && changed < count; i++) {
    if (VERSION.test(lines[i])) {
      lines[i] = lines[i].replace(/"version": "[^"]+"/, `"version": "${version}"`);
      changed++;
    }
  }
  if (changed !== count) throw new Error(`${file}: expected ${count} "version" key(s), found ${changed}`);
  writeFileSync(file, lines.join("\n"));
  console.log(`${file}: ${version}`);
};

setVersion("package.json");
setVersion("packages/a2ui/package.json");
replace("packages/a2ui/package.json", /"@horizonloop\/ui": "\^[^"]+"/, `"@horizonloop/ui": "^${version}"`);
setVersion("plugins/horizonui/.claude-plugin/plugin.json");
setVersion(".claude-plugin/marketplace.json");

// npm writes the lockfile as 2-space JSON: rewriting it whole is what npm itself would do.
const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
lock.version = version;
lock.packages[""].version = version;
lock.packages["packages/a2ui"].version = version;
lock.packages["packages/a2ui"].peerDependencies["@horizonloop/ui"] = `^${version}`;
writeFileSync("package-lock.json", `${JSON.stringify(lock, null, 2)}\n`);
console.log(`package-lock.json: ${version}`);
