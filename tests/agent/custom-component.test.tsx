import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { HorizonProvider } from "../../src";
import { createAgent } from "../../src/agent";
import { useAgentNode, useListNav } from "../../src/behaviors";

beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false; });
afterEach(cleanup);

const FRUIT = [{ value: "apple", label: "Apple" }, { value: "pear", label: "Pear" }, { value: "plum", label: "Plum", disabled: true }, { value: "fig", label: "Fig" }];

/** A picker an app (or an agent) builds from the exported hooks only: useListNav for the keys, useAgentNode with the
 * Select kind, so the bridge gives it Select's actions and checks. */
function FruitPicker({ onValueChange }: { onValueChange?: (v: string) => void }) {
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const nav = useListNav({ count: FRUIT.length, open, onOpenChange: setOpen, isDisabled: (i) => !!FRUIT[i].disabled });
  const choose = (v: string) => { setValue(v); onValueChange?.(v); setOpen(false); nav.reset(); };
  useAgentNode(() => ({ kind: "Select", element: input, label: "Fruit", state: { value }, items: FRUIT, set: choose }));
  return (
    <div>
      <input
        ref={input} role="combobox" aria-label="Fruit" readOnly aria-expanded={open} aria-controls={nav.listId} aria-activedescendant={nav.activeId}
        value={FRUIT.find((f) => f.value === value)?.label ?? ""}
        onKeyDown={(e) => {
          if (nav.onKeyDown(e)) return;
          if (e.key === "Enter" && open && nav.active >= 0) { e.preventDefault(); choose(FRUIT[nav.active].value); }
        }}
      />
      {open && (
        <ul id={nav.listId} role="listbox">
          {FRUIT.map((f, i) => <li key={f.value} id={nav.optionId(i)} role="option" aria-selected={i === nav.active} aria-disabled={f.disabled}>{f.label}</li>)}
        </ul>
      )}
    </div>
  );
}

test("keyboard: arrows open and move past disabled options, Enter picks, Escape closes without picking", async () => {
  const user = userEvent.setup();
  const picked = vi.fn();
  render(<FruitPicker onValueChange={picked} />);
  const box = screen.getByRole("combobox");
  await user.click(box);
  await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
  expect(screen.getByRole("option", { selected: true }).textContent).toBe("Fig");
  await user.keyboard("{Enter}");
  expect(picked).toHaveBeenCalledWith("fig");
  expect((box as HTMLInputElement).value).toBe("Fig");
  await user.keyboard("{ArrowDown}{Escape}");
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(picked).toHaveBeenCalledTimes(1);
});

test("bridge: it lists, takes a label, reports the change and refuses a disabled or missing choice, like Select", async () => {
  const agent = createAgent();
  const picked = vi.fn();
  render(<HorizonProvider agent={agent}><FruitPicker onValueChange={picked} /></HorizonProvider>);
  await new Promise((r) => setTimeout(r, 0));
  const [entry] = agent.snapshot();
  expect(entry).toMatchObject({ component: "Select", label: "Fruit", value: "", actions: ["setValue"] });
  expect(entry.items?.map((i) => i.label)).toEqual(["Apple", "Pear", "Plum", "Fig"]);

  const r = await agent.act({ steps: [{ ref: "Fruit", action: "setValue", args: ["Pear"] }] });
  expect(r.steps[0].changes).toEqual([expect.objectContaining({ key: "value", value: "pear", label: "Fruit" })]);
  expect(picked).toHaveBeenCalledWith("pear");

  for (const arg of ["Plum", "Mango"]) {
    const bad = await agent.act({ steps: [{ ref: "Fruit", action: "setValue", args: [arg] }] });
    expect(bad.ok).toBe(false);
  }
  expect(picked).toHaveBeenCalledTimes(1);
});

test("a kind of its own brings its own actions", async () => {
  const agent = createAgent();
  function Rating() {
    const [stars, setStars] = useState(0);
    const el = useRef<HTMLDivElement>(null);
    useAgentNode(() => ({ kind: "Rating", element: el, label: "Rating", state: { value: stars }, actions: { rate: (n: number) => setStars(n) } }));
    return <div ref={el} role="slider" aria-label="Rating" aria-valuenow={stars} tabIndex={0} />;
  }
  render(<HorizonProvider agent={agent}><Rating /></HorizonProvider>);
  await new Promise((r) => setTimeout(r, 0));
  expect(agent.snapshot()).toEqual([expect.objectContaining({ component: "Rating", actions: ["rate"], value: 0 })]);
  const r = await agent.act({ steps: [{ ref: "Rating", action: "rate", args: [4] }] });
  expect(r.steps[0].changes).toEqual([expect.objectContaining({ key: "value", value: 4 })]);
});
