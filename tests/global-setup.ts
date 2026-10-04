import { execSync } from "node:child_process";

/* Builds dist once for every test file that reads it (css, build). Does not run
 * `npm run tokens`, so committed generated files are never rewritten by tests;
 * tests/tokens asserts they match the generator. */
export default function setup() {
  try {
    execSync("npm run fonts && npm run css && npm run js && npm run types && npm run check", { stdio: "pipe" });
  } catch (e) {
    const err = e as { stdout?: Buffer; stderr?: Buffer };
    throw new Error(`dist build failed:\n${err.stdout?.toString() ?? ""}\n${err.stderr?.toString() ?? ""}`);
  }
}
