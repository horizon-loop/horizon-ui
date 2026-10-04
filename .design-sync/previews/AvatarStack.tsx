import { AvatarStack, HorizonProvider } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 24, padding: 16 } as const;
const PEOPLE = [{ name: "Ada Lovelace" }, { name: "Grace Hopper" }, { name: "Alan Turing" }, { name: "Edsger Dijkstra" }, { name: "Barbara Liskov" }, { name: "Donald Knuth" }];

export const Default = () => (
  <div style={row}>
    <AvatarStack people={PEOPLE.slice(0, 3)} size={32} />
  </div>
);

export const Overflow = () => (
  <div style={row}>
    <AvatarStack people={PEOPLE} max={4} size={32} />
    <AvatarStack people={PEOPLE} max={2} size={24} />
  </div>
);

export const Sizes = () => (
  <div style={row}>
    <AvatarStack people={PEOPLE.slice(0, 3)} size={20} />
    <AvatarStack people={PEOPLE.slice(0, 3)} size={24} />
    <AvatarStack people={PEOPLE.slice(0, 3)} size={32} />
    <AvatarStack people={PEOPLE.slice(0, 3)} size={40} />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)" }}>
      <AvatarStack people={PEOPLE} max={4} size={32} />
      <AvatarStack people={PEOPLE.slice(0, 2)} size={24} />
    </div>
  </HorizonProvider>
);
