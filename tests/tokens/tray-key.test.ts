import { tokens } from "../../src/tokens/tokens";

const L = (v: string) => Number(/oklch\(([\d.]+)%/.exec(v)![1]);

test("dark trays sit between the panel and the keycaps so keys read as raised", () => {
  const d = (tokens as any).color.dark;
  expect(L(d["tray-bot"])).toBeGreaterThan(L(d.panel));
  expect(L(d["key-top"]) - L(d["tray-top"])).toBeGreaterThanOrEqual(4);
  expect(L(d["key-bot"]) - L(d["tray-bot"])).toBeGreaterThanOrEqual(3);
});
