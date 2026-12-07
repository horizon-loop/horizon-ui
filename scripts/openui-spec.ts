/* HorizonUI's OpenUI library spec, the contract every OpenUI client of HorizonUI matches: `horizonOpenUILibrary.toSpec()`
 * (a lang-core LibrarySpec) written to openui/library.json. The backend builds the model's system prompt from it; the
 * SwiftUI library must export exactly it, and the Kotlin, Rust and Luau ports load it as their parser's library.
 *
 *   npm run openui:spec              write openui/library.json
 *   npm run openui:spec -- --check   fail while it is stale (tests/openui runs the same check) */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { horizonOpenUILibrary } from "../packages/a2ui/src/openui";

export const SPEC_PATH = "openui/library.json";

/** The spec as the file holds it. */
export const renderSpec = (): string => `${JSON.stringify(horizonOpenUILibrary.toSpec(), null, 2)}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const spec = renderSpec();
  if (process.argv.includes("--check")) {
    let current = "";
    try {
      current = readFileSync(SPEC_PATH, "utf8");
    } catch {
      // A missing file is stale too.
    }
    if (current !== spec) {
      console.error(`✗ ${SPEC_PATH} is stale: run npm run openui:spec`);
      process.exit(1);
    }
    console.log(`✓ ${SPEC_PATH} matches horizonOpenUILibrary.toSpec()`);
  } else {
    writeFileSync(SPEC_PATH, spec);
    console.log(`${SPEC_PATH}: ${Object.keys(horizonOpenUILibrary.toSpec().components).length} components`);
  }
}
