import { Avatar, HorizonProvider } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: 16 } as const;
const PEOPLE = ["Ada Lovelace", "Grace Hopper", "Alan Turing", "Edsger Dijkstra", "Barbara Liskov", "Donald Knuth"];

export const Sizes = () => (
  <div style={row}>
    <Avatar size={16} name="Ada Lovelace" status="online" />
    <Avatar size={20} name="Grace Hopper" status="online" />
    <Avatar size={24} name="Alan Turing" status="online" />
    <Avatar size={32} name="Edsger Dijkstra" status="online" />
    <Avatar size={40} name="Barbara Liskov" status="online" />
  </div>
);

export const Initials = () => (
  <div style={row}>
    {PEOPLE.map((n) => <Avatar key={n} name={n} size={32} />)}
  </div>
);

export const Presence = () => (
  <div style={row}>
    <Avatar name="Ada Lovelace" size={32} status="online" />
    <Avatar name="Alan Turing" size={32} status="busy" />
    <Avatar name="Grace Hopper" size={32} status="away" />
    <Avatar name="Donald Knuth" size={32} status="offline" />
  </div>
);

export const Agent = () => (
  <div style={row}>
    <Avatar bot name="Apollo" size={24} />
    <Avatar bot name="Apollo" size={32} status="online" />
    <Avatar bot name="Apollo" size={40} status="busy" />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)" }}>
      {PEOPLE.slice(0, 4).map((n) => <Avatar key={n} name={n} size={32} />)}
      <Avatar name="Alan Turing" size={32} status="busy" />
      <Avatar bot name="Apollo" size={32} status="online" />
    </div>
  </HorizonProvider>
);
