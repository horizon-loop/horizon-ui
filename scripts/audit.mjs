// Fails on any high or critical npm advisory that audit-allow.json doesn't list, and on any listed one past its
// review date. Run by `npm run audit`, the release script and the Audit workflow.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const BLOCKING = new Set(["high", "critical"]);

let report;
try {
  report = execFileSync("npm", ["audit", "--json"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
} catch (error) {
  // npm audit exits 1 whenever it finds anything; the JSON is still on stdout.
  report = error.stdout;
}
const { vulnerabilities = {} } = JSON.parse(report);

const allow = JSON.parse(readFileSync(new URL("../audit-allow.json", import.meta.url), "utf8"));
const allowed = new Map(allow.map((entry) => [entry.advisory, entry]));
const today = new Date().toISOString().slice(0, 10);

const advisories = new Map();
for (const [name, vulnerability] of Object.entries(vulnerabilities)) {
  for (const via of vulnerability.via) {
    if (typeof via === "string" || !BLOCKING.has(via.severity)) continue;
    const id = via.url.split("/").pop();
    advisories.set(id, { id, package: via.name ?? name, severity: via.severity, title: via.title, url: via.url });
  }
}

const failures = [];
for (const advisory of advisories.values()) {
  const entry = allowed.get(advisory.id);
  if (!entry) {
    failures.push(`${advisory.severity} ${advisory.package}: ${advisory.title} (${advisory.url})`);
  } else if (entry.review < today) {
    failures.push(`${advisory.id} (${advisory.package}) was allowed until ${entry.review}: review it again`);
  } else {
    console.log(`allowed until ${entry.review}: ${advisory.id} ${advisory.package}: ${entry.reason}`);
  }
}
for (const entry of allow) {
  if (!advisories.has(entry.advisory)) console.log(`no longer reported, remove from audit-allow.json: ${entry.advisory}`);
}

if (failures.length > 0) {
  console.error(`\n${failures.length} blocking advisory(ies):\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log(`no blocking advisories (${advisories.size} high or critical, all allowed)`);
