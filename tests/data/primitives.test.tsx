import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Badge, Tag, ResourceChip, Counter, DeltaPill, Avatar, AvatarStack, StatusDot, StatusPill, Tooltip, HorizonProvider, TagInput, IconButton, Key } from "../../src";
import { tokens } from "../../src/tokens/tokens";
import { CAT_COLORS, CAT_TEXT, initials } from "../../src/components/data/cat";
import { FILL_TEXT } from "../../src/lib/tone";

test("StatusPill renders caps label with detail", () => {
  const { container } = render(<StatusPill status="syncing" label="Offline" detail="4 queued" />);
  expect(container.textContent).toContain("Offline · 4 queued");
  expect(container.innerHTML).toContain("hz-caps");
});

test("Badge tone/variant classes", () => {
  const { container, rerender } = render(<Badge tone="success" variant="solid">Passing</Badge>);
  expect(container.innerHTML).toContain("bg-hz-success");
  rerender(<Badge tone="ai" variant="solid">AI</Badge>);
  expect(container.innerHTML).toContain("bg-hz-ai");
});

test("Tag remove button", async () => {
  const onRemove = vi.fn();
  render(<HorizonProvider><Tag onRemove={onRemove}>infra</Tag></HorizonProvider>);
  await userEvent.click(screen.getByRole("button", { name: "Remove infra" }));
  expect(onRemove).toHaveBeenCalled();
});

test("ResourceChip derives monogram", () => {
  render(<ResourceChip name="payments service" />);
  expect(screen.getByText("PS")).toBeTruthy();
});

test("Counter caps at max", () => {
  render(<Counter count={250} max={99} />);
  expect(screen.getByText("99+")).toBeTruthy();
});

test("DeltaPill colours delta by sign", () => {
  const { container } = render(<DeltaPill value="12" delta={-3.2} />);
  expect(container.innerHTML).toContain("text-hz-danger-fg");
});

test("Avatar initials are deterministic and AvatarStack overflows", () => {
  const a = render(<Avatar name="Grace Hopper" />).container.innerHTML;
  const b = render(<Avatar name="Grace Hopper" />).container.innerHTML;
  expect(a).toBe(b);
  render(<AvatarStack people={[{ name: "A B" }, { name: "C D" }, { name: "E F" }, { name: "G H" }, { name: "I J" }]} max={3} />);
  expect(screen.getByText("+2")).toBeTruthy();
});

test("StatusDot label", () => {
  render(<StatusDot status="success" label="Deployed" />);
  expect(screen.getByText("Deployed")).toBeTruthy();
});

test("Tooltip shows on open", () => {
  render(<HorizonProvider><Tooltip open content="Rerun"><button>t</button></Tooltip></HorizonProvider>);
  expect(screen.getAllByText("Rerun").length).toBeGreaterThan(0);
});

test("Tooltip default shows copy and shortcut keys", () => {
  render(<HorizonProvider><Tooltip open /></HorizonProvider>);
  expect(screen.getAllByText("Run tests").length).toBeGreaterThan(0);
  expect(screen.getAllByText("⌘").length).toBeGreaterThan(0);
});

test("every primitive takes className and ref on its root", () => {
  const cases: Array<[string, (ref: React.Ref<any>) => React.ReactElement]> = [
    ["Badge", (ref) => <Badge ref={ref} className="x-t" />],
    ["Tag", (ref) => <Tag ref={ref} className="x-t" />],
    ["ResourceChip", (ref) => <ResourceChip ref={ref} className="x-t" />],
    ["Counter", (ref) => <Counter ref={ref} className="x-t" />],
    ["DeltaPill", (ref) => <DeltaPill ref={ref} className="x-t" />],
    ["Avatar", (ref) => <Avatar ref={ref} className="x-t" />],
    ["AvatarStack", (ref) => <AvatarStack ref={ref} className="x-t" />],
    ["StatusDot", (ref) => <StatusDot ref={ref} className="x-t" />],
    ["StatusPill", (ref) => <StatusPill ref={ref} className="x-t" />],
  ];
  for (const [name, make] of cases) {
    const ref = createRef<HTMLElement>();
    const { unmount } = render(<HorizonProvider>{make(ref)}</HorizonProvider>);
    expect(ref.current, name).toBeTruthy();
    expect(ref.current!.className, name).toContain("x-t");
    unmount();
  }
});

test("clickable ResourceChip is a focus-ringed button", async () => {
  const onClick = vi.fn();
  render(<ResourceChip onClick={onClick} />);
  const b = screen.getByRole("button");
  expect(b.className).toContain("hz-focus-ring");
  await userEvent.click(b);
  expect(onClick).toHaveBeenCalled();
});

test("Tag remove button uses hz-focus-ring", () => {
  render(<HorizonProvider><Tag onRemove={() => {}} /></HorizonProvider>);
  expect(screen.getByRole("button").className).toContain("hz-focus-ring");
});

test("Counter and Avatar use hz tokens only", () => {
  const { container } = render(<><Counter tone="accent" /><Avatar name="Ada Lovelace" status="online" /></>);
  const classes = [...container.querySelectorAll("[class]")].flatMap((e) => e.className.toString().split(/\s+/));
  expect(classes).toContain("hz-tabular");
  expect(classes).toContain("bg-hz-accent");
  expect(classes.some((c) => /^bg-hz-cat-\d$/.test(c))).toBe(true);
  expect(classes).toContain("ring-hz-surface");
  expect(classes.filter((c) => /^(bg|text)-(white|black|red|blue|gray)/.test(c))).toEqual([]);
});

test("Avatar bot uses the AI gradient; status dot has a ring", () => {
  const { container } = render(<Avatar bot status="online" />);
  expect(container.innerHTML).toContain("bg-hz-ai");
  expect(container.innerHTML).toContain("ring-hz-surface");
});

test("TagInput chips are Tag components", () => {
  render(<HorizonProvider><TagInput defaultValue={["infra"]} /></HorizonProvider>);
  expect(screen.getByRole("button", { name: "Remove infra" }).className).toContain("hz-focus-ring");
});

test("inline tooltip constant is gone", () => {
  expect(existsSync(resolve(import.meta.dirname, "../../src/components/actions/tooltip.ts"))).toBe(false);
});

test("explicit Tooltip content hides the default shortcut", () => {
  render(<HorizonProvider><Tooltip open content="Rerun"><button>t</button></Tooltip></HorizonProvider>);
  expect(screen.queryAllByText("⌘")).toHaveLength(0);
});

test("Tooltip takes className on content and reports onOpenChange", async () => {
  const onOpenChange = vi.fn();
  render(<HorizonProvider><Tooltip content="Hint" className="x-tip" onOpenChange={onOpenChange}><button>t</button></Tooltip></HorizonProvider>);
  await userEvent.tab();
  expect((await screen.findAllByText("Hint"))[0].closest(".x-tip")).toBeTruthy();
  expect(onOpenChange).toHaveBeenCalledWith(true);
});

test("StatusDot pulses when running, not when success", () => {
  const a = render(<StatusDot status="running" />).container.innerHTML;
  const b = render(<StatusDot status="success" />).container.innerHTML;
  expect(a).toContain("hz-animate-ring-pulse");
  expect(b).not.toContain("hz-animate-ring-pulse");
});

test("IconButton and Key show their label tooltip; tooltip={false} shows none", async () => {
  const { unmount } = render(<HorizonProvider><IconButton label="Rerun failed" /></HorizonProvider>);
  await userEvent.tab();
  expect(await screen.findByRole("tooltip")).toBeTruthy();
  unmount();
  const k = render(<HorizonProvider><Key label="Select tool" /></HorizonProvider>);
  await userEvent.tab();
  expect(await screen.findByRole("tooltip")).toBeTruthy();
  k.unmount();
  render(<HorizonProvider><IconButton tooltip={false} label="Quiet" /></HorizonProvider>);
  await userEvent.tab();
  await new Promise((r) => setTimeout(r, 100));
  expect(screen.queryByRole("tooltip")).toBeNull();
});

test("initials use first and last word of any non-alphanumeric split", () => {
  expect(initials("payments service")).toBe("PS");
  expect(initials("payments-service")).toBe("PS");
  expect(initials("Grace Brewster Hopper")).toBe("GH");
  expect(initials("Apollo")).toBe("AP");
  render(<><ResourceChip name="data_pipeline" /><Avatar name="Alan Mathison Turing" /></>);
  expect(screen.getByText("DP")).toBeTruthy();
  expect(screen.getByText("AT")).toBeTruthy();
});

/* R48: text on fills reaches 4.5:1 in both themes. Contrast computed from the token oklch values. */
function lum(oklch: string) {
  const m = oklch.match(/oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)/)!;
  const L = +m[1] / 100, C = +m[2], h = (+m[3] * Math.PI) / 180;
  const a = C * Math.cos(h), b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, ss = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const c = [4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * ss, -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * ss, -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * ss].map((v) => Math.min(1, Math.max(0, v)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
function textColour(cls: string, theme: "light" | "dark") {
  expect(cls, "no dark: variant or raw colour in fill text").not.toMatch(/dark:|\[/);
  const own = cls.split(/\s+/).filter((c) => c.startsWith("text-hz-")).pop()!;
  return (tokens.color[theme] as Record<string, string>)[own.replace("text-hz-", "")];
}
test.each(["light", "dark"] as const)("fill text maps reach 4.5:1 (%s)", (theme) => {
  const t = tokens.color[theme] as Record<string, string>;
  const pairs: Array<[string, string]> = [
    ...CAT_COLORS.map((c) => [t[c], CAT_TEXT[c]] as [string, string]),
    ...(["accent", "success", "warning", "danger", "info"] as const).map((k) => [t[k], FILL_TEXT[k]] as [string, string]),
    ...["ai-1", "ai-2", "ai-3"].map((k) => [t[k], FILL_TEXT.ai] as [string, string]),
    [t.ink, FILL_TEXT.neutral],
  ];
  for (const [fill, cls] of pairs) expect(ratio(fill, textColour(cls, theme)), `${fill} / ${cls}`).toBeGreaterThanOrEqual(4.5);
});

test("AI StatusPill label shimmers without a competing muted colour", () => {
  const { container } = render(<StatusPill status="ai" label="Apollo" />);
  const label = [...container.querySelectorAll("span")].find((e) => e.className.includes("hz-ai-shimmer"))!;
  expect(label.className).not.toContain("text-hz-fg-muted");
});

test("solid Badge, Avatar and ResourceChip take their text colour from the fill maps", () => {
  const w = render(<Badge tone="warning" variant="solid" />).container.innerHTML;
  expect(w).not.toContain("dark:");
  expect(w).toContain("text-hz-on-fill");
  expect(w).not.toContain("text-hz-fg ");
  expect(render(<Avatar name="Grace Hopper" />).container.innerHTML).toContain("text-hz-on-fill");
  expect(render(<ResourceChip />).container.innerHTML).toContain("text-hz-on-fill");
});

test("ai solid Badge and bot Avatar use the on-fill token", () => {
  expect(render(<Badge tone="ai" variant="solid" />).container.innerHTML).toContain("text-hz-on-fill");
  expect(render(<Avatar bot />).container.innerHTML).toContain("text-hz-on-fill");
});

test("Avatar text colour is a theme token, so a light provider nested in a dark one resolves light", () => {
  const { container } = render(
    <HorizonProvider theme="dark"><HorizonProvider theme="light"><Avatar name="Grace Hopper" /><Avatar bot /></HorizonProvider></HorizonProvider>,
  );
  const html = container.innerHTML;
  expect(html).not.toContain("dark:");
  expect(html).toContain("text-hz-on-fill");
  const light = container.querySelector('[data-hz-theme="light"]')!;
  expect(light.querySelector('[class*="text-hz-on-fill"]')).toBeTruthy();
  expect(tokens.color.light["on-fill"]).toBe("oklch(14% 0.006 264)");
  expect(tokens.color.dark["on-fill"]).toBe(tokens.color.dark["on-ink"]);
});
