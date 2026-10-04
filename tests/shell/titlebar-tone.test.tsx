import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { HorizonProvider, TitleBar } from "../../src";

test("TitleBar has no tone prop (decision 10): the bar never tints", () => {
  // @ts-expect-error tone was removed from TitleBarProps
  const { container } = render(<HorizonProvider><TitleBar tone="accent" /></HorizonProvider>);
  expect(container.querySelector("header")!.className).not.toContain("bg-hz-accent-tint");
  expect(readFileSync("src/components/shell/TitleBar.tsx", "utf8")).not.toMatch(/\btone\??:\s*"default"|const TONE\b/);
});
