/* The agent bench's project settings: labels, the 24 members, the switches and the save the harness scores.
 * Ported from UI SDK's agent benchmark (vercel-labs/ui, benchmarks/agent/src/settings.ts, Apache-2.0; see
 * THIRD_PARTY_NOTICES.md) with the same labels and data, so results compare with theirs. */

export const visibilities = [
  { value: "private", label: "Private" },
  { value: "internal", label: "Internal" },
  { value: "public", label: "Public" },
];

const names = [
  "Ada Okafor", "Ben Carter", "Chloé Martin", "Daniel Kim", "Elena Rossi", "Farah Haddad", "Gabriel Silva", "Hana Sato",
  "Ivan Petrov", "Julia Novak", "Kofi Mensah", "Lena Fischer", "Mateo García", "Nadia Ali", "Oscar Lindqvist", "Priya Shah",
  "Quinn Murphy", "Rafael Costa", "Sofia Andersson", "Tom Becker", "Uma Iyer", "Victor Dubois", "Wen Li", "Yusuf Demir",
];

export interface Member { id: string; name: string; role: "admin" | "member" }

const members: Member[] = names.map((name, index) => ({
  id: name.toLowerCase().replace(/[^a-z]+/g, "-"),
  name,
  role: index === 0 ? "admin" : "member",
}));

export const channels = [
  {
    value: "email" as const,
    label: "Email",
    notifications: [
      { value: "deploy-failures", label: "Deploy failures", on: false },
      { value: "weekly-digest", label: "Weekly digest", on: true },
      { value: "mentions", label: "Mentions", on: true },
    ],
  },
  {
    value: "slack" as const,
    label: "Slack",
    notifications: [
      { value: "deploy-failures", label: "Deploy failures", on: true },
      { value: "new-members", label: "New members", on: false },
    ],
  },
];

export interface Settings {
  name: string;
  visibility: string;
  members: Member[];
  email: Record<string, boolean>;
  slack: Record<string, boolean>;
}

const switches = (channel: (typeof channels)[number]) => Object.fromEntries(channel.notifications.map((item) => [item.value, item.on]));

export function initialSettings(): Settings {
  return {
    name: "Apollo",
    visibility: "private",
    members: members.map((member) => ({ ...member })),
    email: switches(channels[0]),
    slack: switches(channels[1]),
  };
}

declare global {
  interface Window { __benchSave?: Settings[] }
}

/** The screen reports every save here; the harness scores what it finds. */
export function save(settings: Settings) {
  (window.__benchSave ??= []).push(JSON.parse(JSON.stringify(settings)));
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Correct when the page saved once, with every value the task asked for and nothing else changed. */
export function isCorrect(saved: Settings[]): boolean {
  if (saved.length !== 1) return false;
  const [settings] = saved;
  const roles = Object.fromEntries(settings.members.map((member) => [member.id, member.role]));
  const admins = ["ada-okafor", "priya-shah"];
  return (
    settings.name === "Atlas" &&
    settings.visibility === "internal" &&
    settings.members.length === 23 &&
    !("tom-becker" in roles) &&
    Object.entries(roles).every(([id, role]) => role === (admins.includes(id) ? "admin" : "member")) &&
    same(settings.email, { "deploy-failures": true, "weekly-digest": false, mentions: true }) &&
    same(settings.slack, { "deploy-failures": true, "new-members": false })
  );
}
