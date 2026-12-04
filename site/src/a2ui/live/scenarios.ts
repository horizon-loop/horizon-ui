import type { DataPatch, Scenario } from "./scenario";

/* The scripted agent's repertoire: what developers and ops people ask Apollo, and the A2UI surface it answers with.
 * Every surface is sized for a ~420 px chat panel. Live scenarios settle within 7 ticks. */

/** An action that sends `name` with `context`. */
const ev = (name: string, context?: Record<string, unknown>) => ({ event: context ? { name, context } : { name } });
/** A bound value. */
const at = (path: string) => ({ "@path": path });

const OG_IMAGE = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b1640"/><stop offset="1" stop-color="#3b2a8c"/></linearGradient>
<radialGradient id="r" cx="0.85" cy="0.15" r="0.6"><stop offset="0" stop-color="#9b7bff" stop-opacity="0.55"/><stop offset="1" stop-color="#9b7bff" stop-opacity="0"/></radialGradient></defs>
<rect width="1200" height="630" fill="url(#g)"/><rect width="1200" height="630" fill="url(#r)"/>
<g fill="none" stroke="#ffffff" stroke-opacity="0.08">${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 100} 0V630"/>`).join("")}${Array.from({ length: 7 }, (_, i) => `<path d="M0 ${i * 100}H1200"/>`).join("")}</g>
<rect x="80" y="86" width="152" height="44" rx="22" fill="#ffffff" fill-opacity="0.12"/><text x="156" y="115" text-anchor="middle" font-family="Inter,Helvetica,Arial,sans-serif" font-size="20" font-weight="600" fill="#d9ccff">Release 3.8</text>
<text x="80" y="290" font-family="Inter,Helvetica,Arial,sans-serif" font-size="76" font-weight="700" fill="#ffffff">Faster builds,</text>
<text x="80" y="380" font-family="Inter,Helvetica,Arial,sans-serif" font-size="76" font-weight="700" fill="#ffffff">calmer deploys.</text>
<text x="80" y="460" font-family="Inter,Helvetica,Arial,sans-serif" font-size="28" fill="#cfc6ef">Incremental caching, canary rollouts and a new CLI.</text>
<g transform="translate(80 530)"><rect width="36" height="36" rx="9" fill="#9b7bff"/><text x="52" y="26" font-family="Inter,Helvetica,Arial,sans-serif" font-size="24" font-weight="600" fill="#ffffff">horizon</text></g>
<g transform="translate(860 200)" fill="none" stroke-width="6" stroke-linecap="round"><path d="M0 220 L70 150 L130 180 L200 90 L260 120" stroke="#9b7bff"/><circle cx="260" cy="120" r="10" fill="#9b7bff"/></g>
</svg>`)}`;

const SPARK = [212, 220, 208, 231, 244, 226, 251, 239, 262, 255, 271, 268];

export const SCENARIOS: Scenario[] = [
  {
    id: "prod-deploy-approval",
    kind: "Decision",
    title: "Production deploy approval",
    prompt: "Ship the checkout fix to production.",
    reply: "Staging is green. I need your go-ahead before I deploy.",
    data: {
      run: {
        elapsedMs: 42000,
        check: { id: "t1", tool: "bash", title: "Smoke tests on staging", status: "success", durationMs: 48200, result: "38 passed, 0 failed", resultKind: "text" },
      },
      approval: {
        action: {
          tool: "deploy",
          summary: "Roll out checkout-api v2.14.1 to production, canary first",
          command: "hz deploy checkout-api@2.14.1 --canary 5",
          risk: "high",
        },
        decision: "",
        note: "",
      },
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["status", "check", "context", "prompt"] },
      { id: "status", component: "AgentStatus", state: "waiting", name: "Apollo", model: "apollo-deep", detail: "Waiting for approval to deploy", elapsedMs: at("/run/elapsedMs") },
      { id: "check", component: "ToolRun", call: at("/run/check") },
      { id: "context", component: "InlineAlert", tone: "info", title: "Canary first", text: "5% of traffic for 10 minutes, then everyone. It rolls back on its own if errors pass 1%." },
      {
        id: "prompt", component: "PermissionPrompt", title: "Deploy checkout-api v2.14.1?", assistantName: "Apollo",
        action: at("/approval/action"), decided: at("/approval/decision"), decidedNote: at("/approval/note"),
        onDecision: ev("deploy.decided", { release: "checkout-api@2.14.1", decision: at("/approval/decision") }),
      },
    ],
    live: (tick) => [{ path: "/run/elapsedMs", value: 42000 + (tick + 1) * 1000 }],
  },
  {
    id: "api-health",
    kind: "Ops",
    title: "Public API health",
    prompt: "How is the public API doing today?",
    reply: "Healthy. Latency dropped after this morning's deploy.",
    data: {
      m: { requests: "1.28M", requestsDelta: 6.2, p95: "184 ms", p95Delta: -12.4, errors: "0.04%", errorsDelta: -31, uptime: "99.99%", trend: SPARK },
      insights: [
        { id: "i1", title: "Latency down after deploy", value: "-12%", delta: -12.4, body: "p95 fell from 210 to 184 ms when the connection pool fix went out at 09:40.", series: [210, 214, 209, 198, 190, 186, 184], tone: "success" },
        { id: "i2", title: "Search is the busiest route", value: "38%", delta: 4.1, body: "/v2/search took 38% of requests, up from 34% last week.", series: [31, 33, 34, 35, 36, 37, 38], tone: "accent" },
        { id: "i3", title: "One noisy client", value: "4.1k", delta: 22, body: "Key ak_7f2 hits the rate limit 4,100 times an hour. Worth an email.", series: [1.2, 1.9, 2.4, 3.1, 3.6, 3.9, 4.1], tone: "warning" },
      ],
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["row1", "row2", "trend", "insights"] },
      { id: "row1", component: "Row", gap: 3, children: ["requests", "p95"] },
      { id: "row2", component: "Row", gap: 3, children: ["errors", "uptime"] },
      { id: "requests", component: "Stat", weight: 1, label: "Requests today", value: at("/m/requests"), delta: at("/m/requestsDelta"), tone: "accent", icon: "Api" },
      { id: "p95", component: "Stat", weight: 1, label: "p95 latency", value: at("/m/p95"), delta: at("/m/p95Delta"), tone: "success", icon: "Clock" },
      { id: "errors", component: "Stat", weight: 1, label: "Error rate", value: at("/m/errors"), delta: at("/m/errorsDelta"), tone: "success", icon: "Shield" },
      { id: "uptime", component: "Stat", weight: 1, label: "Uptime, 30 days", value: at("/m/uptime"), icon: "Synced" },
      { id: "trend", component: "Card", title: "Requests per minute", description: "Last hour", actions: "rpm", child: "spark", padding: "md" },
      { id: "rpm", component: "DeltaPill", value: "271/s", delta: 8.3, tone: "accent" },
      { id: "spark", component: "Sparkline", data: at("/m/trend"), height: 56, tone: "accent", area: true, animate: true },
      { id: "insights", component: "InsightCarousel", insights: at("/insights"), pageSize: 1 },
    ],
    live: (tick) => {
      const trend = [...SPARK.slice(tick + 1), ...[259, 274, 281, 270, 286, 279, 292].slice(0, tick + 1)];
      return [
        { path: "/m/requests", value: `${(1.28 + (tick + 1) * 0.01).toFixed(2)}M` },
        { path: "/m/p95", value: `${[182, 185, 181, 179, 183, 180, 178][tick]} ms` },
        { path: "/m/trend", value: trend },
      ];
    },
  },
  {
    id: "react-upgrade-plan",
    kind: "Agent run",
    title: "React 19 upgrade plan",
    prompt: "Upgrade the web app to React 19.",
    reply: "Here is the plan. I'm working through it now.",
    data: {
      run: { state: "acting", detail: "Updating dependencies", progress: 20, elapsedMs: 61000 },
      plan: [
        { id: "p1", label: "Bump react and react-dom to 19.3", status: "done" },
        { id: "p2", label: "Run the codemods", status: "active", detail: "forwardRef, defaultProps", children: [
          { id: "p2a", label: "Remove forwardRef wrappers (41)", status: "active" },
          { id: "p2b", label: "Move defaultProps to defaults (12)", status: "pending" },
        ] },
        { id: "p3", label: "Fix type errors", status: "pending" },
        { id: "p4", label: "Run the test suite", status: "pending" },
        { id: "p5", label: "Open a pull request", status: "pending" },
      ],
      tool: { id: "c1", tool: "bash", title: "npx codemod react/19/remove-forward-ref", status: "running", args: { path: "src/" } },
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["status", "progress", "plan", "tool"] },
      { id: "status", component: "AgentStatus", state: at("/run/state"), name: "Apollo", model: "apollo-deep", detail: at("/run/detail"), elapsedMs: at("/run/elapsedMs") },
      { id: "progress", component: "ProgressBar", value: at("/run/progress"), max: 100, label: "Upgrade", showValue: true, tone: "ai" },
      { id: "plan", component: "PlanChecklist", title: "Plan", items: at("/plan") },
      { id: "tool", component: "ToolRun", call: at("/tool") },
    ],
    live: (t) => {
      const p: DataPatch[] = [{ path: "/run/elapsedMs", value: 61000 + (Math.min(t, 5) + 1) * 9000 }];
      if (t === 0) p.push({ path: "/plan/1/children/0/status", value: "done" }, { path: "/plan/1/children/1/status", value: "active" }, { path: "/run/progress", value: 32 });
      if (t === 1) p.push(
        { path: "/plan/1/children/1/status", value: "done" }, { path: "/plan/1/status", value: "done" }, { path: "/plan/2/status", value: "active" },
        { path: "/run/detail", value: "Fixing 7 type errors" }, { path: "/run/progress", value: 45 },
        { path: "/tool", value: { id: "c2", tool: "bash", title: "npx tsc --noEmit", status: "running" } },
      );
      if (t === 2) p.push({ path: "/run/progress", value: 58 }, { path: "/run/detail", value: "Fixing 2 type errors" });
      if (t === 3) p.push(
        { path: "/plan/2/status", value: "done" }, { path: "/plan/3/status", value: "active" }, { path: "/run/progress", value: 74 },
        { path: "/run/detail", value: "Running 1,204 tests" },
        { path: "/tool", value: { id: "c3", tool: "bash", title: "npm test", status: "running" } },
      );
      if (t === 4) p.push(
        { path: "/plan/3/status", value: "done" }, { path: "/plan/3/detail", value: "1,204 passing" }, { path: "/plan/4/status", value: "active" },
        { path: "/run/progress", value: 90 }, { path: "/run/detail", value: "Opening a pull request" },
        { path: "/tool", value: { id: "c3", tool: "bash", title: "npm test", status: "success", durationMs: 48200, result: "1,204 passed", resultKind: "text" } },
      );
      if (t === 5) p.push(
        { path: "/plan/4/status", value: "done" }, { path: "/plan/4/detail", value: "#1842" }, { path: "/run/progress", value: 100 },
        { path: "/run/state", value: "done" }, { path: "/run/detail", value: "Pull request #1842 is ready for review" },
        { path: "/tool", value: { id: "c4", tool: "github", title: "Open pull request #1842", status: "success", durationMs: 1400 } },
      );
      return p;
    },
  },
  {
    id: "rename-diff",
    kind: "Code",
    title: "Rename userId to accountId",
    prompt: "Rename userId to accountId in the billing module.",
    reply: "Done in two files. Review the hunks before I apply them.",
    data: {
      review: {
        files: [
          { path: "billing/invoice.ts", added: 3, removed: 3, hunks: [
            { id: "h1", header: "@@ -12,7 +12,7 @@ export interface Invoice", lines: [
              "   id: string;",
              "-  userId: string;",
              "+  accountId: string;",
              "   total: Money;",
            ] },
            { id: "h2", header: "@@ -40,6 +40,6 @@ export function draft(", lines: [
              "-export function draft(userId: Id) {",
              "-  return { id: uid(), userId };",
              "+export function draft(accountId: Id) {",
              "+  return { id: uid(), accountId };",
              " }",
            ] },
          ] },
          { path: "billing/charge.ts", added: 2, removed: 2, hunks: [
            { id: "h3", header: "@@ -8,8 +8,8 @@ async function charge(", lines: [
              "-  const card = cards.of(inv.userId);",
              "+  const card = cards.of(inv.accountId);",
              "-  log.info({ user: inv.userId });",
              "+  log.info({ account: inv.accountId });",
            ] },
          ] },
        ],
      },
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["header", "summary", "diff", "actions"] },
      { id: "header", component: "Row", justify: "spaceBetween", align: "center", children: ["title", "badges"] },
      { id: "title", component: "Text", text: "**Rename userId → accountId**" },
      { id: "badges", component: "Row", gap: 2, wrap: true, children: ["files", "ai"] },
      { id: "files", component: "Badge", tone: "neutral", label: "2 files" },
      { id: "ai", component: "Badge", tone: "ai", icon: "Sparkles", label: "Apollo" },
      { id: "summary", component: "Markdown", source: "Type, constructor and the one call site. The database column stays `user_id`; the mapper renames it." },
      {
        id: "diff", component: "DiffReview", files: at("/review/files"), view: "unified",
        onHunkDecision: ev("diff.hunk", { change: "rename-account-id" }), onAcceptAll: ev("diff.acceptAll"),
      },
      { id: "actions", component: "Row", justify: "end", gap: 2, children: ["discard", "apply"] },
      { id: "discard", component: "Button", variant: "ghost", label: "Discard", action: ev("diff.discard") },
      { id: "apply", component: "Button", variant: "primary", label: "Apply accepted", leading: "Check", action: ev("diff.apply", { files: at("/review/files") }) },
    ],
  },
  {
    id: "checkout-incident",
    kind: "Ops",
    title: "Checkout failures",
    prompt: "Why are checkouts failing?",
    reply: "Payments time out since a config push at 14:02. I'm rolling it back.",
    data: {
      incident: {
        status: "error", statusLabel: "Degraded", detail: "4.2% errors",
        bannerTitle: "INC-1142 · Checkout failing for 4% of orders",
        bannerText: "Payment calls time out after the 14:02 config push.",
        timeline: [
          { id: "e1", title: "Config push: payments-gateway timeout 30s → 3s", time: "14:02", status: "done", icon: "Settings" },
          { id: "e2", title: "Error rate alert fired", time: "14:06", status: "error", description: "checkout-api 5xx above 2% for 3 minutes" },
          { id: "e3", title: "Apollo traced the timeouts to the push", time: "14:09", status: "done", icon: "Sparkles" },
        ],
      },
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["banner", "pills", "error", "timeline", "actions"] },
      { id: "banner", component: "Banner", tone: "warning", title: at("/incident/bannerTitle"), text: at("/incident/bannerText") },
      { id: "pills", component: "Row", gap: 2, align: "center", wrap: true, children: ["pill", "svc"] },
      { id: "pill", component: "StatusPill", status: at("/incident/status"), label: at("/incident/statusLabel"), detail: at("/incident/detail") },
      { id: "svc", component: "ResourceChip", name: "checkout-api", color: "cat-3" },
      {
        id: "error", component: "ErrorCard", title: "GatewayTimeout: POST /v1/charges",
        message: "The payment gateway did not answer within 3000 ms.",
        stack: "GatewayTimeout: no response in 3000 ms\n    at charge (src/payments/gateway.ts:88:11)\n    at placeOrder (src/checkout/order.ts:142:5)\n    at handler (src/routes/checkout.ts:31:9)",
        onRetry: ev("incident.retry"), onReport: ev("incident.report"),
      },
      { id: "timeline", component: "Timeline", items: at("/incident/timeline") },
      { id: "actions", component: "ButtonGroup", children: ["rollback", "page"] },
      { id: "rollback", component: "Button", variant: "danger", label: "Roll back now", leading: "Undo", action: ev("incident.rollback", { push: "cfg-9921" }) },
      { id: "page", component: "Button", variant: "secondary", label: "Page on-call", leading: "Bell", action: ev("incident.page") },
    ],
    live: (tick) => {
      const add = (item: Record<string, unknown>, i: number): DataPatch => ({ path: `/incident/timeline/${i}`, value: item });
      switch (tick) {
        case 0: return [add({ id: "e4", title: "Rollback started", time: "14:11", status: "active", icon: "Undo" }, 3)];
        case 2: return [
          { path: "/incident/timeline/3/status", value: "done" },
          { path: "/incident/status", value: "syncing" }, { path: "/incident/statusLabel", value: "Recovering" }, { path: "/incident/detail", value: "0.9% errors" },
          { path: "/incident/bannerTitle", value: "INC-1142 · Rolled back, errors falling" },
          add({ id: "e5", title: "Error rate falling", time: "14:13", status: "active", description: "0.9% and dropping" }, 4),
        ];
        case 4: return [
          { path: "/incident/timeline/4/status", value: "done" }, { path: "/incident/timeline/4/description", value: "Back under 0.1%" },
          { path: "/incident/status", value: "ok" }, { path: "/incident/statusLabel", value: "Resolved" }, { path: "/incident/detail", value: "0.03% errors" },
          { path: "/incident/bannerTitle", value: "INC-1142 · Resolved" },
          { path: "/incident/bannerText", value: "Errors are back to normal. The postmortem draft is in #inc-1142." },
        ];
        default: return [];
      }
    },
  },
  {
    id: "preview-env-form",
    kind: "Form",
    title: "Preview environment",
    prompt: "Set up a preview environment for the search-rewrite branch.",
    reply: "Here's the config. I filled in what I could read from the repo.",
    data: {
      env: { branch: "feat/search-rewrite", region: "eu-west-2", size: "m", replicas: 2, seed: true, flags: ["new-search", "fuzzy-match"], ttl: 7 },
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["header", "card", "actions"] },
      { id: "header", component: "Row", gap: 2, align: "center", wrap: true, children: ["repo", "branchTag"] },
      { id: "repo", component: "ResourceChip", name: "storefront", color: "cat-2" },
      { id: "branchTag", component: "Tag", label: "feat/search-rewrite", icon: "GitBranch" },
      { id: "card", component: "Card", title: "Preview environment", description: "Builds from the branch on every push.", child: "form" },
      { id: "form", component: "Column", gap: 4, children: ["branchField", "regionField", "sizeField", "replicasField", "flagsField", "seed", "ttl"] },
      { id: "branchField", component: "FormField", label: "Branch", required: true, child: "branch" },
      {
        id: "branch", component: "TextField", value: at("/env/branch"), mono: true, leading: "GitBranch",
        "@checks": [{ condition: { "@call": "required", args: { value: at("/env/branch") } }, message: "Pick a branch." }],
      },
      { id: "regionField", component: "FormField", label: "Region", hint: "Closest to the search index.", child: "region" },
      { id: "region", component: "Select", value: at("/env/region"), options: [
        { value: "eu-west-2", label: "eu-west-2 · London" },
        { value: "us-east-1", label: "us-east-1 · Virginia" },
        { value: "ap-south-1", label: "ap-south-1 · Mumbai" },
      ] },
      { id: "sizeField", component: "FormField", label: "Instance size", child: "size" },
      { id: "size", component: "SegmentedControl", value: at("/env/size"), options: [
        { value: "s", label: "Small" }, { value: "m", label: "Medium" }, { value: "l", label: "Large" },
      ] },
      { id: "replicasField", component: "FormField", label: "Replicas", child: "replicas" },
      { id: "replicas", component: "NumberField", value: at("/env/replicas"), min: 1, max: 6, step: 1 },
      { id: "flagsField", component: "FormField", label: "Feature flags", child: "flags" },
      { id: "flags", component: "TagInput", value: at("/env/flags"), suggestions: ["new-search", "fuzzy-match", "semantic-rank", "dark-checkout"], placeholder: "Add flag" },
      { id: "seed", component: "Switch", checked: at("/env/seed"), label: "Seed with anonymised production data" },
      { id: "ttl", component: "Slider", label: "Delete after (days)", value: at("/env/ttl"), min: 1, max: 14, steps: 13, showValue: true, marks: [1, 7, 14] },
      { id: "actions", component: "Tray", padding: "sm", children: ["cancel", "create"] },
      { id: "cancel", component: "Button", variant: "ghost", label: "Cancel", action: ev("env.cancel") },
      { id: "create", component: "Button", variant: "primary", label: "Create environment", leading: "Rocket", action: ev("env.create", { env: at("/env") }) },
    ],
  },
  {
    id: "release-pipeline",
    kind: "Agent run",
    title: "Release 3.8 pipeline",
    prompt: "Cut release 3.8 and walk it through the pipeline.",
    reply: "Release 3.8 is building. I'll stop if a gate fails.",
    data: {
      steps: [
        { id: "build", label: "Build", status: "active", description: "4 targets" },
        { id: "test", label: "Test", status: "pending" },
        { id: "stage", label: "Staging", status: "pending" },
        { id: "ship", label: "Ship", status: "pending" },
      ],
      nodes: [
        { id: "tag", label: "Tag v3.8.0", kind: "trigger", status: "done" },
        { id: "ci", label: "Build & test", kind: "tool", status: "running", detail: "GitHub Actions" },
        { id: "gate", label: "Error budget ok?", kind: "condition", status: "idle" },
        { id: "ship", label: "Publish", kind: "output", status: "idle", detail: "npm, Homebrew" },
      ],
      edges: [
        { from: "tag", to: "ci" }, { from: "ci", to: "gate" }, { from: "gate", to: "ship", label: "yes" },
      ],
      build: 18,
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["header", "steps", "progress", "graph"] },
      { id: "header", component: "Row", justify: "spaceBetween", align: "center", children: ["title", "version"] },
      { id: "title", component: "Text", text: "**Release 3.8**" },
      { id: "version", component: "Badge", tone: "accent", variant: "soft", icon: "GitCommit", label: "v3.8.0 · 9f2c1ab" },
      { id: "steps", component: "ProgressSteps", steps: at("/steps"), orientation: "horizontal" },
      { id: "progress", component: "ProgressBar", value: at("/build"), max: 100, size: "sm", tone: "accent" },
      { id: "graph", component: "WorkflowGraph", nodes: at("/nodes"), edges: at("/edges"), direction: "vertical", onNodeClick: ev("release.nodeOpened") },
    ],
    live: (tick) => {
      const s = (i: number, status: string, description?: string): DataPatch[] => [
        { path: `/steps/${i}/status`, value: status }, ...(description ? [{ path: `/steps/${i}/description`, value: description }] : []),
      ];
      const n = (i: number, status: string): DataPatch => ({ path: `/nodes/${i}/status`, value: status });
      switch (tick) {
        case 0: return [{ path: "/build", value: 36 }];
        case 1: return [...s(0, "done", "2m 14s"), ...s(1, "active", "1,204 tests"), { path: "/build", value: 52 }];
        case 2: return [...s(1, "done", "all passing"), ...s(2, "active", "canary 5%"), n(1, "done"), n(2, "running"), { path: "/build", value: 70 }];
        case 3: return [{ path: "/build", value: 82 }];
        case 4: return [...s(2, "done", "0.02% errors"), ...s(3, "active"), n(2, "done"), n(3, "running"), { path: "/build", value: 94 }];
        case 5: return [...s(3, "done", "published"), n(3, "done"), { path: "/build", value: 100 }];
        default: return [];
      }
    },
  },
  {
    id: "audit-log-question",
    kind: "Decision",
    title: "Where to keep the audit log",
    prompt: "Where should we store the new audit log?",
    reply: "It depends on how long you keep it. I'd start in Postgres.",
    data: {
      question: {
        options: [
          { id: "postgres", label: "Postgres, partitioned by month", recommended: true, effort: "low", detail: "1 migration",
            description: "Same database, monthly partitions, old ones dropped after a year.",
            pros: ["No new infrastructure", "Joins with users and orgs"], cons: ["Storage grows with the main DB"] },
          { id: "clickhouse", label: "ClickHouse", effort: "medium", detail: "new service",
            description: "Fast scans over years of events; another system to run.",
            pros: ["Cheap long retention", "Fast filters on any column"], cons: ["One more thing on call"] },
          { id: "s3", label: "S3 + Athena", effort: "medium",
            description: "Write JSON lines to S3 and query on demand. Cheapest, slowest to search." },
        ],
        thread: [{ id: "m1", author: "Apollo", agent: true, text: "Compliance asks for 12 months. At 40k events a day that's about 9 GB a year.", meta: "just now" }],
      },
      answer: { value: [], other: "", status: "open" },
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["intro", "question"] },
      { id: "intro", component: "Text", text: "Three places it could live. Retention decides it." },
      {
        id: "question", component: "Question", title: "Where should the audit log live?",
        description: "I'd use Postgres: 9 GB a year fits, and you keep the joins.",
        options: at("/question/options"), allowOther: true, allowMore: true, value: at("/answer/value"), otherText: at("/answer/other"),
        status: at("/answer/status"), thread: at("/question/thread"),
        onSubmit: ev("audit.answered", { value: at("/answer/value"), other: at("/answer/other") }), onReply: ev("audit.replied"),
      },
    ],
  },
  {
    id: "spend-report",
    kind: "Ops",
    title: "Agent spend this month",
    prompt: "What did the agents cost us this month?",
    reply: "$412 of the $600 budget, mostly from long refactors.",
    data: {
      usage: { input: 18400000, output: 2950000, cached: 9100000, cost: 412.4, history: [9, 14, 11, 18, 22, 16, 25, 19, 28, 24, 31, 27] },
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["usage", "byAgent", "agents", "note"] },
      {
        id: "usage", component: "TokenUsage", period: "December", input: at("/usage/input"), output: at("/usage/output"), cached: at("/usage/cached"),
        cost: at("/usage/cost"), currency: "USD", budget: 600, history: at("/usage/history"),
      },
      { id: "byAgent", component: "Divider", label: "By agent" },
      { id: "agents", component: "List", direction: "vertical", children: ["a1", "a2", "a3"] },
      { id: "a1", component: "Row", align: "center", gap: 2, children: ["a1av", "a1name", "a1cost"] },
      { id: "a1av", component: "Avatar", name: "Apollo", bot: true, size: 24 },
      { id: "a1name", component: "Text", weight: 1, text: "Apollo · refactors" },
      { id: "a1cost", component: "DeltaPill", value: "$268", delta: 14.2, tone: "warning" },
      { id: "a2", component: "Row", align: "center", gap: 2, children: ["a2av", "a2name", "a2cost"] },
      { id: "a2av", component: "Avatar", name: "Reviewer", bot: true, size: 24 },
      { id: "a2name", component: "Text", weight: 1, text: "Reviewer · pull requests" },
      { id: "a2cost", component: "DeltaPill", value: "$97", delta: -3.1, tone: "success" },
      { id: "a3", component: "Row", align: "center", gap: 2, children: ["a3av", "a3name", "a3cost"] },
      { id: "a3av", component: "Avatar", name: "Triage", bot: true, size: 24 },
      { id: "a3name", component: "Text", weight: 1, text: "Triage · issues" },
      { id: "a3cost", component: "DeltaPill", value: "$47", delta: 0.8, tone: "neutral" },
      { id: "note", component: "InlineAlert", tone: "ai", icon: "Lightbulb", title: "Cut it by a third", text: "68% of Apollo's tokens re-read the same files. Turning on prompt caching for refactors would save about $90." },
    ],
    live: (tick) => [
      { path: "/usage/cost", value: Math.round((412.4 + (tick + 1) * 0.37) * 100) / 100 },
      { path: "/usage/input", value: 18400000 + (tick + 1) * 21000 },
      { path: "/usage/output", value: 2950000 + (tick + 1) * 3400 },
    ],
  },
  {
    id: "slow-queries",
    kind: "Data",
    title: "Slow queries after the migration",
    prompt: "Which queries got slower after Tuesday's migration?",
    reply: "Four regressed; two of them account for most of the time.",
    data: {
      rows: [
        { id: "q1", query: "orders by customer", p95: "412 ms", change: "+380%" },
        { id: "q2", query: "invoice lines", p95: "236 ms", change: "+210%" },
        { id: "q3", query: "search products", p95: "88 ms", change: "+24%" },
        { id: "q4", query: "cart totals", p95: "41 ms", change: "+12%" },
      ],
      selected: ["q1"],
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["badges", "grid", "fix", "actions"] },
      { id: "badges", component: "Row", gap: 2, wrap: true, children: ["b1", "b2"] },
      { id: "b1", component: "Badge", tone: "danger", variant: "soft", label: "2 over 2× slower" },
      { id: "b2", component: "Badge", tone: "neutral", label: "since migration 0087" },
      {
        id: "grid", component: "DataGrid", density: "compact", selectable: true, selected: at("/selected"), sort: { key: "p95", dir: "desc" },
        columns: [
          { key: "query", header: "Query", minWidth: 140 },
          { key: "p95", header: "p95", width: 80, align: "right", mono: true, sortable: true },
          { key: "change", header: "Change", width: 96, align: "right", mono: true, sortable: true },
        ],
        rows: at("/rows"), onRowActivate: ev("queries.open"),
      },
      {
        id: "fix", component: "CodeBlock", language: "plain", filename: "0088_index.sql",
        code: "-- 0087 dropped this with the old FK\nCREATE INDEX CONCURRENTLY orders_customer_idx\n  ON orders (customer_id, created_at DESC);",
        onApply: ev("queries.applyIndex"),
      },
      { id: "actions", component: "Row", gap: 2, justify: "end", children: ["plan", "migrate"] },
      { id: "plan", component: "Modal", trigger: "planBtn", content: "planCode" },
      { id: "planBtn", component: "Button", variant: "ghost", label: "Query plan", leading: "Search", action: ev("queries.plan") },
      {
        id: "planCode", component: "CodeBlock", language: "plain", label: "Query plan",
        code: "Seq Scan on orders  (cost=0.00..48211.40)\n  Filter: (customer_id = $1)\n  Rows Removed by Filter: 1204331",
      },
      { id: "migrate", component: "Button", variant: "primary", label: "Add migration 0088", action: ev("queries.migrate") },
    ],
  },
  {
    id: "failover-status",
    kind: "Ops",
    title: "Services after failover",
    prompt: "Is everything back up after the region failover?",
    reply: "Everything is serving from eu-west-2; two services are still syncing.",
    data: {
      banner: { title: "Failover to eu-west-2", text: "2 of 6 services are still catching up." },
      overall: { status: "syncing", label: "Syncing", detail: "4 / 6" },
      services: [
        { id: "s1", name: "api-gateway", type: "service", status: "ok", updated: "2m ago" },
        { id: "s2", name: "checkout-api", type: "service", status: "ok", updated: "2m ago" },
        { id: "s3", name: "orders-db", type: "postgres", status: "syncing", updated: "now", size: "212 GB" },
        { id: "s4", name: "search-index", type: "opensearch", status: "syncing", updated: "now", size: "48 GB" },
        { id: "s5", name: "media", type: "bucket", status: "ok", updated: "4m ago", size: "1.4 TB" },
        { id: "s6", name: "mailer", type: "worker", status: "ok", updated: "3m ago" },
      ],
      lag: 64,
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["banner", "summary", "table", "lag"] },
      { id: "banner", component: "Banner", tone: "info", title: at("/banner/title"), text: at("/banner/text") },
      { id: "summary", component: "Row", justify: "spaceBetween", align: "center", wrap: true, children: ["region", "overall"] },
      { id: "region", component: "Tag", label: "eu-west-2", color: "cat-4", icon: "Globe" },
      { id: "overall", component: "StatusPill", status: at("/overall/status"), label: at("/overall/label"), detail: at("/overall/detail") },
      { id: "table", component: "ResourceTable", rows: at("/services") },
      { id: "lag", component: "ProgressBar", label: "Replication caught up", value: at("/lag"), max: 100, showValue: true, size: "sm", tone: "accent" },
    ],
    live: (tick) => {
      switch (tick) {
        case 0: return [{ path: "/lag", value: 76 }];
        case 1: return [{ path: "/lag", value: 88 }, { path: "/services/3/status", value: "ok" }, { path: "/services/3/updated", value: "now" },
          { path: "/overall/detail", value: "5 / 6" }, { path: "/banner/text", value: "1 of 6 services is still catching up." }];
        case 3: return [{ path: "/lag", value: 100 }, { path: "/services/2/status", value: "ok" },
          { path: "/overall/status", value: "ok" }, { path: "/overall/label", value: "Healthy" }, { path: "/overall/detail", value: "6 / 6" },
          { path: "/banner/title", value: "Failover complete" }, { path: "/banner/text", value: "All 6 services are serving from eu-west-2." }];
        default: return [];
      }
    },
  },
  {
    id: "pr-review",
    kind: "Code",
    title: "Review of PR #482",
    prompt: "Review PR #482 before I merge it.",
    reply: "One blocker: the webhook handler trusts an unsigned payload.",
    data: {
      review: {
        active: "sig",
        findings: [
          {
            id: "sig", severity: "blocker", title: "Webhook payload is not verified", file: "src/webhooks/stripe.ts", line: 14, endLine: 16,
            reviewer: "Apollo", category: "security", codeStart: 12,
            code: "export async function handle(req: Request) {\n  const body = await req.json();\n  const event = body as Stripe.Event;\n  await apply(event);",
            reasoning: "Anyone who finds the URL can post a fake `invoice.paid`. Verify the signature header with the endpoint secret before parsing.",
            fixStart: 12,
            fix: [
              " export async function handle(req: Request) {",
              "-  const body = await req.json();",
              "-  const event = body as Stripe.Event;",
              "+  const raw = await req.text();",
              "+  const sig = req.headers.get(SIG_HEADER);",
              "+  const event = verify(raw, sig, SECRET);",
              "   await apply(event);",
            ],
            status: "open",
          },
          { id: "idem", severity: "major", title: "Events can be applied twice", file: "src/webhooks/stripe.ts", line: 22, category: "correctness",
            reasoning: "Stripe retries on timeouts. Store `event.id` and skip ones you have seen.", status: "open" },
          { id: "log", severity: "minor", title: "Logs the full customer object", file: "src/webhooks/stripe.ts", line: 31, category: "privacy", status: "open" },
          { id: "name", severity: "nit", title: "`apply` is vague; `applyStripeEvent`?", file: "src/webhooks/stripe.ts", line: 40, status: "open" },
        ],
      },
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["header", "findings"] },
      { id: "header", component: "Row", justify: "spaceBetween", align: "center", children: ["title", "people"] },
      { id: "title", component: "Text", text: "**#482 Handle Stripe webhooks** · 4 findings" },
      { id: "people", component: "AvatarStack", size: 24, max: 3, people: [{ name: "Mara Ito" }, { name: "Devon Park" }, { name: "Li Wei" }, { name: "Sam Ortiz" }] },
      {
        id: "findings", component: "ReviewFinding", findings: at("/review/findings"), active: at("/review/active"), applyHint: "Apply commits the fix to this branch",
        onApplyFix: ev("review.applyFix", { pr: 482 }), onReply: ev("review.replied", { pr: 482 }), onDismiss: ev("review.dismissed", { pr: 482 }), onReopen: ev("review.reopened", { pr: 482 }),
      },
    ],
  },
  {
    id: "flaky-test-run",
    kind: "Agent run",
    title: "Fixing a flaky test",
    prompt: "Fix the flaky test in OrderSyncTest.",
    reply: "Found a race on the clock mock. Fixing it and re-running the suite.",
    data: {
      run: { state: "acting", detail: "Re-running OrderSyncTest 50 times", elapsedMs: 94000, runs: 12 },
      plan: [
        { id: "p1", label: "Reproduce", status: "done" },
        { id: "p2", label: "Find the race", status: "done" },
        { id: "p3", label: "Fix", status: "done" },
        { id: "p4", label: "Verify ×50", status: "active" },
      ],
      tools: [
        { call: { id: "t1", tool: "grep", title: "Clock.now in tests", status: "success", durationMs: 210, result: "7 matches in 3 files", resultKind: "text" } },
        { call: { id: "t2", tool: "edit_file", title: "OrderSyncTest.kt", status: "success", durationMs: 640, resultKind: "diff",
          result: "-  every { clock.now() } returns t0\n+  val clock = FixedClock(t0)" } },
        { call: { id: "t3", tool: "bash", title: "./build test --only OrderSyncTest ×50", status: "running" } },
      ],
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["status", "plan", "tools", "runs"] },
      { id: "status", component: "AgentStatus", state: at("/run/state"), name: "Apollo", model: "apollo-fast", detail: at("/run/detail"), elapsedMs: at("/run/elapsedMs") },
      { id: "plan", component: "PlanChecklist", title: "Plan", variant: "capsules", items: at("/plan") },
      { id: "tools", component: "Column", gap: 2, children: { componentId: "tool", path: "/tools" } },
      { id: "tool", component: "ToolRun", call: at("call") },
      { id: "runs", component: "ProgressBar", label: "Green runs", value: at("/run/runs"), max: 50, showValue: true, tone: "success", size: "sm" },
    ],
    live: (tick) => {
      const runs = Math.min(50, 12 + (tick + 1) * 8);
      const p: DataPatch[] = [{ path: "/run/runs", value: runs }, { path: "/run/elapsedMs", value: 94000 + (tick + 1) * 4000 }];
      if (runs === 50 && tick === 4) p.push(
        { path: "/plan/3/status", value: "done" }, { path: "/run/state", value: "done" }, { path: "/run/detail", value: "50 of 50 green. Pushed to fix/order-sync-race" },
        { path: "/tools/2/call/status", value: "success" }, { path: "/tools/2/call/durationMs", value: 41800 },
        { path: "/tools/2/call/result", value: "50 runs, 0 failures" }, { path: "/tools/2/call/resultKind", value: "text" },
      );
      return p;
    },
  },
  {
    id: "signin-blueprint",
    kind: "Explain",
    title: "How sign-in works",
    prompt: "Explain how sign-in works in this repo.",
    reply: "Here's the path a sign-in takes, from the form to the session cookie.",
    data: {
      diagram: {
        groups: [{ id: "web", label: "Web app" }, { id: "auth", label: "auth-service" }],
        nodes: [
          { id: "form", label: "SignInForm", detail: "React", kind: "function", group: "web" },
          { id: "route", label: "/api/session", detail: "Next route", kind: "function", group: "web" },
          { id: "verify", label: "verifyPassword", detail: "argon2id", kind: "library", group: "auth" },
          { id: "sessions", label: "Sessions", detail: "Redis", kind: "store", group: "auth" },
          { id: "users", label: "Users", detail: "Postgres", kind: "store", group: "auth" },
          { id: "idp", label: "Google", detail: "OIDC", kind: "external" },
        ],
        edges: [
          { from: "form", to: "route", label: "POST", kind: "data" },
          { from: "route", to: "verify", kind: "data" },
          { from: "verify", to: "users", label: "hash", kind: "data" },
          { from: "route", to: "sessions", label: "create", kind: "data" },
          { from: "route", to: "idp", label: "SSO", kind: "async" },
        ],
        flows: [
          { id: "password", label: "Password sign-in", steps: [
            { from: "form", to: "route", text: "The form posts email and password to /api/session." },
            { from: "route", to: "verify", text: "The route asks auth-service to check the password." },
            { from: "verify", to: "users", text: "verifyPassword loads the argon2id hash and compares." },
            { from: "route", to: "sessions", text: "On success a session is written to Redis for 30 days." },
          ] },
        ],
      },
      view: { flow: "password", step: 0, level: "" },
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["intro", "diagram", "files"] },
      { id: "intro", component: "Text", text: "Two services, one cookie. Step through the password flow below." },
      {
        id: "diagram", component: "Blueprint", title: "Sign-in", height: 340,
        nodes: at("/diagram/nodes"), groups: at("/diagram/groups"), edges: at("/diagram/edges"), flows: at("/diagram/flows"),
        flow: at("/view/flow"), step: at("/view/step"), level: at("/view/level"), onNodeClick: ev("blueprint.nodeOpened"),
      },
      { id: "files", component: "Row", gap: 2, wrap: true, children: ["f1", "f2", "f3"] },
      { id: "f1", component: "Tag", label: "app/api/session/route.ts", icon: "FileCode" },
      { id: "f2", component: "Tag", label: "auth/verify.go", icon: "FileCode" },
      { id: "f3", component: "Tag", label: "auth/sessions.go", icon: "FileCode" },
    ],
    live: (tick) => (tick >= 1 && tick <= 3 ? [{ path: "/view/step", value: tick }] : []),
  },
  {
    id: "billing-owners",
    kind: "Data",
    title: "Who owns billing",
    prompt: "Who owns the billing service, and who can review changes?",
    reply: "Billing is Mara's team. Devon and Li are on call this week.",
    data: {
      props: [
        { key: "Team", value: "Payments" },
        { key: "Slack", value: "#team-payments" },
        { key: "On call", value: "Devon Park, Li Wei" },
        { key: "Tier", value: "1 · 99.95% SLO" },
        { key: "Repo", value: "acme/billing", mono: true },
        { key: "Language", value: "Kotlin, Postgres", group: "Stack" },
        { key: "Deploys", value: "~6 a week", group: "Stack" },
      ],
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["owner", "tags", "facts", "reviewers", "services"] },
      { id: "owner", component: "Card", padding: "md", child: "ownerRow" },
      { id: "ownerRow", component: "Row", gap: 3, align: "center", children: ["avatar", "who", "dm"] },
      { id: "avatar", component: "Avatar", name: "Mara Ito", size: 40, status: "online" },
      { id: "who", component: "Column", weight: 1, gap: 0, children: ["name", "role"] },
      { id: "name", component: "Text", text: "**Mara Ito**" },
      { id: "role", component: "Text", variant: "caption", text: "Engineering lead, Payments" },
      { id: "dm", component: "IconButton", icon: "Chat", label: "Message Mara", variant: "ghost", onClick: ev("people.message", { user: "mara" }) },
      { id: "tags", component: "Row", gap: 2, wrap: true, children: ["t1", "t2", "t3"] },
      { id: "t1", component: "Tag", label: "billing", color: "cat-1" },
      { id: "t2", component: "Tag", label: "invoices", color: "cat-5" },
      { id: "t3", component: "Tag", label: "stripe", color: "cat-7" },
      { id: "facts", component: "PropertyGrid", rows: at("/props"), collapsibleGroups: true },
      { id: "reviewers", component: "Row", justify: "spaceBetween", align: "center", children: ["revLabel", "revStack"] },
      { id: "revLabel", component: "Text", text: "Can approve changes" },
      { id: "revStack", component: "AvatarStack", size: 24, max: 4, people: [{ name: "Mara Ito" }, { name: "Devon Park" }, { name: "Li Wei" }, { name: "Sam Ortiz" }, { name: "Ana Ruiz" }] },
      { id: "services", component: "Row", gap: 2, wrap: true, align: "center", children: ["s1", "s2", "runbook"] },
      { id: "s1", component: "ResourceChip", name: "billing-api", color: "cat-1" },
      { id: "s2", component: "ResourceChip", name: "invoice-worker", color: "cat-5" },
      { id: "runbook", component: "Link", label: "Runbook", href: "https://wiki.example.com/payments/runbook", external: true },
    ],
  },
  {
    id: "fetch-retry-code",
    kind: "Code",
    title: "Fetch with retries",
    prompt: "Give me a fetch wrapper with retries and a timeout.",
    reply: "Here it is in TypeScript and Python. Both back off exponentially.",
    components: [
      { id: "root", component: "Column", gap: 3, children: ["intro", "tabs", "tip"] },
      { id: "intro", component: "Markdown", source: "Retries **only** on network errors and `5xx`, waits `250 ms × 2ⁿ` with jitter, and aborts each try after `timeout`." },
      { id: "tabs", component: "Tabs", variant: "underline", size: "sm", tabs: [{ title: "TypeScript", child: "ts" }, { title: "Python", child: "py" }] },
      {
        id: "ts", component: "CodeBlock", language: "typescript", filename: "fetchRetry.ts", showLineNumbers: true,
        onApply: ev("code.apply", { file: "src/lib/fetchRetry.ts" }),
        code: [
          "export async function fetchRetry(",
          "  url: string, tries = 3, timeout = 5000,",
          "): Promise<Response> {",
          "  for (let n = 0; ; n++) {",
          "    const last = n >= tries;",
          "    try {",
          "      const res = await fetch(url, {",
          "        signal: AbortSignal.timeout(timeout),",
          "      });",
          "      if (res.status < 500 || last) {",
          "        return res;",
          "      }",
          "    } catch (e) {",
          "      if (last) throw e;",
          "    }",
          "    const jitter = 0.5 + Math.random();",
          "    await sleep(250 * 2 ** n * jitter);",
          "  }",
          "}",
          "",
          "const sleep = (ms: number) =>",
          "  new Promise((r) => setTimeout(r, ms));",
        ].join("\n"),
      },
      {
        id: "py", component: "CodeBlock", language: "python", filename: "fetch_retry.py", showLineNumbers: true,
        onInsert: ev("code.insert"),
        code: [
          "import random, time, httpx",
          "",
          "def fetch_retry(url, tries=3, t=5.0):",
          "    for n in range(tries + 1):",
          "        last = n == tries",
          "        try:",
          "            r = httpx.get(url, timeout=t)",
          "            if r.status_code < 500 or last:",
          "                return r",
          "        except httpx.TransportError:",
          "            if last:",
          "                raise",
          "        jitter = 0.5 + random.random()",
          "        time.sleep(0.25 * 2**n * jitter)",
        ].join("\n"),
      },
      { id: "tip", component: "InlineAlert", tone: "warning", title: "Not for POST", text: "Retrying a non-idempotent request can repeat it. Add an idempotency key first." },
    ],
  },
  {
    id: "queue-runbook",
    kind: "Explain",
    title: "Queue backlog runbook",
    prompt: "What do I do when the jobs queue backs up?",
    reply: "Here's the runbook, in the order to try things.",
    components: [
      { id: "root", component: "Column", gap: 3, children: ["intro", "steps", "divider", "links"] },
      { id: "intro", component: "Markdown", source: "Alert fires when `jobs.ready` stays above **5,000** for 10 minutes. Most backlogs are one stuck worker." },
      {
        id: "steps", component: "Accordion", type: "single", variant: "card", value: ["check"],
        items: [
          { value: "check", title: "1. Find the stuck worker", icon: "Search", meta: "2 min", content: "checkBody" },
          { value: "scale", title: "2. Scale the workers", icon: "Layers", meta: "5 min", content: "scaleBody" },
          { value: "drain", title: "3. Drain poison jobs", icon: "Trash", meta: "10 min", content: "drainBody" },
        ],
      },
      { id: "checkBody", component: "CodeBlock", language: "bash", code: "kubectl -n jobs top pods --sort-by=cpu\nkubectl -n jobs logs deploy/worker \\\n  --since=15m | grep -c TIMEOUT" },
      { id: "scaleBody", component: "Markdown", source: "Raise `worker.replicas` from 8 to 16 in **values-prod.yaml**. The queue drains at about 900 jobs a minute per 8 workers." },
      { id: "drainBody", component: "Markdown", source: "Jobs that failed 5 times move to `jobs.dead`. Inspect a sample, then purge:\n\n`hz jobs purge --queue dead --older-than 1h`" },
      { id: "divider", component: "Divider", variant: "dashed" },
      { id: "links", component: "Row", gap: 4, children: ["l1", "l2"] },
      { id: "l1", component: "Link", label: "Queue dashboard", href: "https://grafana.example.com/d/jobs", external: true },
      { id: "l2", component: "Link", label: "Past incidents", href: "https://wiki.example.com/incidents?tag=queue", muted: true },
    ],
  },
  {
    id: "flaky-tests-empty",
    kind: "Explain",
    title: "No flaky tests",
    prompt: "Show me the tests that flaked this week.",
    reply: "None did. The last 412 CI runs had no flaky failures.",
    components: [
      { id: "root", component: "Column", gap: 3, children: ["empty", "footer"] },
      { id: "empty", component: "EmptyState", icon: "Test", title: "No flaky tests this week", description: "412 CI runs since Monday, and every failure reproduced on retry.", actions: "watch" },
      { id: "watch", component: "Button", variant: "secondary", label: "Tell me when one flakes", leading: "Bell", action: ev("tests.watchFlaky") },
      { id: "footer", component: "Row", gap: 2, justify: "center", align: "center", children: ["icon", "caption"] },
      { id: "icon", component: "Icon", name: "check" },
      { id: "caption", component: "Text", variant: "caption", text: "Last flaky test: CartTest.applyCoupon, 18 days ago" },
    ],
  },
  {
    id: "customer-import",
    kind: "Form",
    title: "Import a customer list",
    prompt: "Import last quarter's customer list.",
    reply: "Drop the CSV. I'll check the columns before anything is imported.",
    data: {
      upload: { status: "idle", progress: 0 },
      result: { title: "Waiting for a file", text: "CSV or XLSX, up to 50 MB. The first row should be headers." },
      columns: [
        { key: "email", value: "→ customers.email", mono: true },
        { key: "company", value: "→ customers.company", mono: true },
        { key: "plan", value: "→ customers.plan", mono: true },
        { key: "signed_up", value: "→ customers.created_at", mono: true },
      ],
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["drop", "result", "mapping", "actions"] },
      {
        id: "drop", component: "FileDrop", title: "Drop customers.csv", hint: "CSV or XLSX, up to 50 MB", accept: ".csv,.xlsx",
        status: at("/upload/status"), progress: at("/upload/progress"), onFiles: ev("import.files"),
      },
      { id: "result", component: "InlineAlert", tone: "info", title: at("/result/title"), text: at("/result/text") },
      { id: "mapping", component: "Card", title: "Column mapping", description: "Matched by name; change any before importing.", child: "grid" },
      { id: "grid", component: "PropertyGrid", rows: at("/columns") },
      { id: "actions", component: "Row", justify: "end", children: ["import"] },
      { id: "import", component: "Button", variant: "primary", label: "Import 2,418 customers", leading: "Upload", action: ev("import.start") },
    ],
    live: (tick) => {
      if (tick === 0) return [{ path: "/upload/status", value: "uploading" }, { path: "/upload/progress", value: 18 }, { path: "/result/title", value: "Uploading customers-q3.csv" }];
      if (tick < 4) return [{ path: "/upload/progress", value: [18, 46, 71, 93][tick] }];
      if (tick === 4) return [
        { path: "/upload/progress", value: 100 }, { path: "/upload/status", value: "done" },
        { path: "/result/title", value: "2,418 rows, 4 columns matched" },
        { path: "/result/text", value: "31 rows have no email and will be skipped. 12 emails already exist and will be updated." },
      ];
      return [];
    },
  },
  {
    id: "maintenance-window",
    kind: "Form",
    title: "Postgres upgrade window",
    prompt: "Schedule a maintenance window for the Postgres upgrade next week.",
    reply: "I picked the quietest slot from last month's traffic. Adjust and confirm.",
    data: {
      w: { start: "2026-12-09T02:00", duration: "60", notify: ["status", "slack"], message: "Checkout and orders may be slow for up to an hour while we upgrade the database.", maintenanceMode: true },
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["why", "card", "actions"] },
      { id: "why", component: "InlineAlert", tone: "ai", icon: "Sparkles", title: "Wednesday 02:00 UTC", text: "Lowest traffic of the week: 3% of peak, no batch jobs running." },
      { id: "card", component: "Card", title: "Maintenance window", description: "orders-db · Postgres 15 → 17", child: "form" },
      { id: "form", component: "Column", gap: 4, children: ["startField", "durationField", "notify", "msgField", "mode"] },
      { id: "startField", component: "FormField", label: "Starts", child: "start" },
      { id: "start", component: "DateTimeInput", value: at("/w/start"), enableDate: true, enableTime: true, min: "2026-12-04T00:00" },
      { id: "durationField", component: "FormField", label: "Length", child: "duration" },
      { id: "duration", component: "RadioGroup", value: at("/w/duration"), orientation: "horizontal", options: [
        { value: "30", label: "30 min" }, { value: "60", label: "1 hour" }, { value: "120", label: "2 hours" },
      ] },
      { id: "notify", component: "ChoicePicker", label: "Tell people via", variant: "multipleSelection", displayStyle: "chips", value: at("/w/notify"), options: [
        { value: "status", label: "Status page" }, { value: "slack", label: "Slack" }, { value: "email", label: "Email" }, { value: "banner", label: "In-app banner" },
      ] },
      { id: "msgField", component: "FormField", label: "Message", hint: "Shown on the status page.", child: "msg" },
      { id: "msg", component: "TextArea", value: at("/w/message"), minRows: 2, maxRows: 4, autoGrow: true },
      { id: "mode", component: "CheckBox", value: at("/w/maintenanceMode"), label: "Put the API in read-only mode", description: "Writes return 503 with a Retry-After header." },
      { id: "actions", component: "Row", justify: "end", gap: 2, children: ["later", "book"] },
      { id: "later", component: "Button", variant: "ghost", label: "Not now", action: ev("window.dismiss") },
      { id: "book", component: "Button", variant: "primary", label: "Book window", leading: "Calendar", action: ev("window.book", { window: at("/w") }) },
    ],
  },
  {
    id: "mobile-setup-wizard",
    kind: "Form",
    title: "Set up Apollo for a repo",
    prompt: "Set up Apollo for the mobile repo.",
    reply: "Three steps. I've pre-filled what I found in the repo.",
    data: {
      wizard: { current: 0, languages: ["kotlin", "swift"], access: "pr", checks: ["test", "lint"] },
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["repo", "wizard"] },
      { id: "repo", component: "Row", gap: 2, align: "center", wrap: true, children: ["chip", "found"] },
      { id: "chip", component: "ResourceChip", name: "acme/mobile", color: "cat-6" },
      { id: "found", component: "Badge", tone: "success", variant: "soft", icon: "Check", label: "Android + iOS projects found" },
      {
        id: "wizard", component: "Stepper", current: at("/wizard/current"), onFinish: ev("setup.finish", { setup: at("/wizard") }),
        steps: [
          { id: "lang", label: "Languages", description: "What Apollo edits" },
          { id: "access", label: "Access", description: "What it may do" },
          { id: "checks", label: "Checks", description: "What must pass" },
        ],
        children: ["stepLang", "stepAccess", "stepChecks"],
      },
      { id: "stepLang", component: "ChoicePicker", label: "Languages", variant: "multipleSelection", displayStyle: "chips", value: at("/wizard/languages"), options: [
        { value: "kotlin", label: "Kotlin" }, { value: "swift", label: "Swift" }, { value: "ts", label: "TypeScript" }, { value: "cpp", label: "C++" },
      ] },
      { id: "stepAccess", component: "RadioGroup", value: at("/wizard/access"), options: [
        { value: "read", label: "Read only", description: "Answers questions, never writes" },
        { value: "pr", label: "Open pull requests", description: "Writes to its own branches" },
        { value: "push", label: "Push to main", description: "Not recommended" },
      ] },
      { id: "stepChecks", component: "ChoicePicker", label: "Required checks", variant: "multipleSelection", displayStyle: "checkbox", value: at("/wizard/checks"), options: [
        { value: "test", label: "Unit tests" }, { value: "lint", label: "Lint" }, { value: "ui", label: "UI tests on emulator" },
      ] },
    ],
    live: (tick) => (tick === 2 ? [{ path: "/wizard/current", value: 1 }] : tick === 5 ? [{ path: "/wizard/current", value: 2 }] : []),
  },
  {
    id: "auth-refactor-files",
    kind: "Data",
    title: "Files in the auth refactor",
    prompt: "Which files does the auth refactor touch?",
    reply: "Eleven files in three packages. The risky ones are marked.",
    data: {
      tree: [
        { id: "auth", label: "auth", kind: "module", children: [
          { id: "auth/session.ts", label: "session.ts", kind: "ts", status: "modified", badge: "risky" },
          { id: "auth/tokens.ts", label: "tokens.ts", kind: "ts", status: "added" },
          { id: "auth/legacy.ts", label: "legacy.ts", kind: "ts", status: "deleted" },
          { id: "auth/__tests__", label: "__tests__", kind: "test-folder", children: [
            { id: "auth/__tests__/session.test.ts", label: "session.test.ts", kind: "ts", status: "modified" },
            { id: "auth/__tests__/tokens.test.ts", label: "tokens.test.ts", kind: "ts", status: "added" },
          ] },
        ] },
        { id: "web", label: "web", kind: "module", children: [
          { id: "web/SignIn.tsx", label: "SignIn.tsx", kind: "tsx", status: "modified" },
          { id: "web/useSession.ts", label: "useSession.ts", kind: "ts", status: "modified", meta: "+12 −30" },
        ] },
        { id: "infra", label: "infra", kind: "folder", children: [
          { id: "infra/redis.yaml", label: "redis.yaml", kind: "yaml", status: "modified", badge: "risky" },
          { id: "infra/.env.example", label: ".env.example", kind: "env", status: "modified" },
        ] },
        { id: "package.json", label: "package.json", kind: "json", status: "modified" },
        { id: "CHANGELOG.md", label: "CHANGELOG.md", kind: "md", status: "modified" },
      ],
      selected: "auth/session.ts",
      view: "tree",
    },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["toolbar", "tree", "counts"] },
      { id: "toolbar", component: "Tray", padding: "sm", radius: "tray", children: ["view", "spacer", "collapse", "copy"] },
      { id: "view", component: "SegmentedControl", size: "sm", value: at("/view"), options: [{ value: "tree", label: "Tree", icon: "FolderTree" }, { value: "list", label: "List", icon: "List" }] },
      { id: "spacer", component: "Text", weight: 1, text: " " },
      { id: "collapse", component: "IconButton", icon: "Collapse", label: "Collapse folders", variant: "ghost", size: "sm", onClick: ev("files.collapse") },
      { id: "copy", component: "IconButton", icon: "Copy", label: "Copy paths", variant: "ghost", size: "sm", onClick: ev("files.copy") },
      {
        id: "tree", component: "Tree", nodes: at("/tree"), selected: at("/selected"), indentGuides: true,
        expanded: ["auth", "auth/__tests__", "web", "infra"], onActivate: ev("files.open"),
      },
      { id: "counts", component: "Row", gap: 2, wrap: true, children: ["c1", "c2", "c3", "c4"] },
      { id: "c1", component: "Badge", tone: "info", variant: "soft", label: "7 modified" },
      { id: "c2", component: "Badge", tone: "success", variant: "soft", label: "2 added" },
      { id: "c3", component: "Badge", tone: "danger", variant: "soft", label: "1 deleted" },
      { id: "c4", component: "Badge", tone: "warning", variant: "outline", icon: "Warning", label: "2 risky" },
    ],
  },
  {
    id: "release-social-card",
    kind: "Explain",
    title: "Release social card",
    prompt: "Make a social card for the 3.8 release post.",
    reply: "Here's a draft. It's an SVG, so the text stays sharp at any size.",
    data: { card: { headline: "Faster builds, calmer deploys." } },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["image", "meta", "headlineField", "actions"] },
      { id: "image", component: "Image", url: OG_IMAGE, description: "Release 3.8 social card: Faster builds, calmer deploys.", fit: "cover", variant: "largeFeature" },
      { id: "meta", component: "Row", gap: 2, wrap: true, children: ["m1", "m2", "m3"] },
      { id: "m1", component: "Badge", tone: "neutral", label: "1200 × 630" },
      { id: "m2", component: "Badge", tone: "neutral", label: "SVG · 3 KB" },
      { id: "m3", component: "Badge", tone: "ai", icon: "Sparkles", label: "Draft" },
      { id: "headlineField", component: "FormField", label: "Headline", hint: "Two short lines read best.", child: "headline" },
      { id: "headline", component: "TextField", value: at("/card/headline"), clearable: true },
      { id: "actions", component: "Row", justify: "end", gap: 2, children: ["redo", "save"] },
      { id: "redo", component: "Button", variant: "ghost", label: "Try another", leading: "Refresh", action: ev("card.regenerate") },
      { id: "save", component: "Button", variant: "primary", label: "Save to post", leading: "Save", action: ev("card.save", { headline: at("/card/headline") }) },
    ],
  },
  {
    id: "cache-decision",
    kind: "Decision",
    title: "Caching the pricing API",
    prompt: "How should we cache the pricing API? It's most of our p95.",
    reply: "Three ways to do it. I'd start with stale-while-revalidate.",
    data: { choice: "swr" },
    components: [
      { id: "root", component: "Column", gap: 3, children: ["intro", "measure", "decision"] },
      { id: "intro", component: "Markdown", source: "Prices change about **twice a day**, but every page asks for them. 61% of p95 time is this one call." },
      { id: "measure", component: "Row", gap: 2, wrap: true, children: ["d1", "d2"] },
      { id: "d1", component: "DeltaPill", value: "p95 840 ms", delta: 18, tone: "danger" },
      { id: "d2", component: "DeltaPill", value: "1.9k req/s", delta: 7.5, tone: "neutral" },
      {
        id: "decision", component: "DecisionCard", title: "Pick a cache", value: at("/choice"), onConfirm: ev("cache.chosen", { choice: at("/choice") }),
        options: [
          { id: "swr", title: "Stale-while-revalidate at the edge", description: "Serve the cached price and refresh it in the background every minute.",
            pros: ["p95 drops to ~40 ms", "No new service"], cons: ["Prices can be a minute old"], recommended: true, effort: "low" },
          { id: "redis", title: "Redis in front of the API", description: "Cache per product; invalidate on price change events.",
            pros: ["Always fresh"], cons: ["Needs the change events wired up"], effort: "medium" },
          { id: "precompute", title: "Precompute a price table", description: "A job writes every price to a table twice a day.",
            pros: ["Simplest reads"], cons: ["Misses ad-hoc discounts"], effort: "high" },
        ],
      },
    ],
  },
];

/** The kinds of UI the scenarios cover, in the order they first appear. */
export const KINDS: string[] = [...new Set(SCENARIOS.map((s) => s.kind))];
