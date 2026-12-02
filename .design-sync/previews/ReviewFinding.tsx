import { HorizonProvider, ReviewFinding } from "@horizonloop/ui";
import type { Finding } from "@horizonloop/ui";

const box = { padding: 16, maxWidth: 752 } as const;
const phone = { padding: 16, width: 390 } as const;
const noop = () => {};

const SQL: Finding[] = [
  {
    id: "inject", severity: "major", title: "Search builds SQL from user input", file: "src/search/query.ts", line: 12,
    reviewer: "Reviewer", category: "security", codeStart: 11,
    code: "export function find(term: string) {\n  return db.query(`SELECT * FROM docs WHERE title LIKE '%${term}%'`);\n}",
    reasoning: "`term` goes into the SQL text as is. Pass it as a parameter.",
    fix: [
      " export function find(term: string) {",
      "-  return db.query(`SELECT * FROM docs WHERE title LIKE '%${term}%'`);",
      "+  return db.query(\"SELECT * FROM docs WHERE title LIKE $1\", [`%${term}%`]);",
      " }",
    ],
    status: "applying",
  },
  { id: "limit", severity: "nit", title: "No LIMIT on the search query", file: "src/search/query.ts", line: 12, status: "dismissed" },
];

export const Blocker = () => (
  <HorizonProvider><div style={box}><ReviewFinding onApplyFix={noop} onReply={noop} onDismiss={noop} onReopen={noop} /></div></HorizonProvider>
);

export const ApplyingFix = () => (
  <HorizonProvider reducedMotion><div style={box}><ReviewFinding findings={SQL} applyHint="Apply commits the fix to this branch" /></div></HorizonProvider>
);

export const Phone = () => (
  <HorizonProvider><div style={phone}><ReviewFinding /></div></HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...box, maxWidth: "none", background: "var(--color-hz-canvas)" }}><div style={{ maxWidth: 720 }}><ReviewFinding /></div></div>
  </HorizonProvider>
);
