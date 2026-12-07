# Build a component

When no HorizonUI component fits, build one from `@horizonloop/ui/behaviors`. These are the hooks HorizonUI's own components
are built from. A component made with them handles keys the way the shipped ones do, and it joins the agent bridge of the
nearest `HorizonProvider agent`.

```ts
import { useAgentNode, useGlide, useListNav, useRoving, ownsEscape, revealIn } from "@horizonloop/ui/behaviors";
```

Check the catalog first (`docs/components.json`): a composition of existing components needs none of this.

## 1. Pick a behavior

| The component is… | Use | Keys it gets |
| --- | --- | --- |
| A list, tree, grid or tab row you move through with focus | `useRoving` | One tab stop, arrow keys along the orientation, Home/End, disabled items skipped, no wrap unless `wrap` |
| A field with a filtered list under it (a picker, an autocomplete) | `useListNav` | ArrowDown/ArrowUp open and move the active option (wrapping, disabled skipped), Escape closes; Enter stays yours |
| A menu or list with a highlight that follows the pointer and focus | `useGlide` | None: it moves one highlight box to the hovered or focused row |
| A field that uses Escape itself, inside an overlay | `ownsEscape`, `OWNS_ESCAPE_ATTR` | Escape cancels the field's edit and leaves the overlay open |
| A scroller that keeps its selection in view | `revealIn` | None: it scrolls that scroller only, never the page |

Each hook has a page with its options: `docs/behaviors/<name>.md` (for example `docs/behaviors/use-list-nav.md`).

## 2. Style it with the hz tokens

Use the `hz` Tailwind utilities, the same ones the components use: `bg-hz-surface`, `text-hz-fg-muted`, `rounded-hz-card`,
`shadow-hz-2`, `ring-hz-line`, `text-hz-sm`. They follow the theme (light and dark) and the density. Tailwind's default
palette is not in the build, and hard-coded colours break dark mode.

Every pointer target needs at least 24×24 CSS px, or space around it (WCAG 2.5.8). In the HorizonUI repo, add a playground
section and run `npm run check:targets`, which checks each section at every control size and density.

## 3. Register it with the agent bridge

`useAgentNode` tells the bridge what the component is. It gives the element, the state, the setter and the choices. The
bridge reads them only while an agent uses the page; without a `HorizonProvider agent` the hook is one context read.

The easiest way is to borrow a built-in kind whose state matches yours. The bridge then gives it that kind's actions and
argument checks. For example, the `Select` kind makes `setValue` take an item's label or value, and refuses a disabled
or missing item.

```tsx
const FRUIT = [{ value: "apple", label: "Apple" }, { value: "pear", label: "Pear" }, { value: "plum", label: "Plum", disabled: true }];

function FruitPicker({ onValueChange }: { onValueChange?: (v: string) => void }) {
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const nav = useListNav({ count: FRUIT.length, open, onOpenChange: setOpen, isDisabled: (i) => !!FRUIT[i].disabled });
  const choose = (v: string) => { setValue(v); onValueChange?.(v); setOpen(false); nav.reset(); };
  useAgentNode(() => ({ kind: "Select", element: input, label: "Fruit", state: { value }, items: FRUIT, set: choose }));
  return (
    <div className="relative">
      <input
        ref={input} role="combobox" aria-label="Fruit" readOnly aria-expanded={open} aria-controls={nav.listId}
        aria-activedescendant={nav.activeId} value={FRUIT.find((f) => f.value === value)?.label ?? ""}
        className="h-8 rounded-hz-card bg-hz-surface px-2.5 text-hz-sm ring-1 ring-hz-line"
        onKeyDown={(e) => {
          if (nav.onKeyDown(e)) return;
          if (e.key === "Enter" && open && nav.active >= 0) { e.preventDefault(); choose(FRUIT[nav.active].value); }
        }}
      />
      {open && (
        <ul id={nav.listId} role="listbox" className="absolute mt-1 rounded-hz-card bg-hz-surface shadow-hz-2">
          {FRUIT.map((f, i) => (
            <li key={f.value} id={nav.optionId(i)} role="option" aria-selected={i === nav.active} aria-disabled={f.disabled}>{f.label}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

A kind of your own brings its own actions. The snapshot lists them, and `act` calls them with the step's arguments:

```tsx
useAgentNode(() => ({ kind: "Rating", element: el, label: "Rating", state: { value: stars }, actions: { rate: (n: number) => setStars(n) } }));
```

The spec's other fields:
- `disabled`: the component takes no actions.
- `reveals`: its closed items hide other components, and `act` looks behind them.
- `danger`: a step on it asks the person first while guards are on.
- `overlay`: it is a dialog or popup, and the snapshot lists its text and buttons.

Agent-written values reach your setter with the source `"agent"` as its second argument.

## 4. Test the keyboard and the bridge

Test the keys a person uses with `@testing-library/user-event`, and test the bridge with `createAgent`:

```tsx
test("arrows move past disabled options, Enter picks, Escape closes without picking", async () => {
  const user = userEvent.setup();
  const picked = vi.fn();
  render(<FruitPicker onValueChange={picked} />);
  await user.click(screen.getByRole("combobox"));
  await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
  expect(picked).toHaveBeenCalledWith("pear");
});

test("an agent picks by label", async () => {
  const agent = createAgent();
  render(<HorizonProvider agent={agent}><FruitPicker /></HorizonProvider>);
  await new Promise((r) => setTimeout(r, 0));
  const r = await agent.act({ steps: [{ ref: "Fruit", action: "setValue", args: ["Pear"] }] });
  expect(r.steps[0].changes).toEqual([expect.objectContaining({ key: "value", value: "pear" })]);
});
```

The agent bridge guide (`docs/agent-bridge.md`) covers marks, permissions and the snapshot an agent reads.
