import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { useListNav } from "../../src/behaviors";

function List({ count, disabled = [], onEscape }: { count: number; disabled?: number[]; onEscape?: () => void }) {
  const [open, setOpen] = useState(false);
  const nav = useListNav({ count, open, onOpenChange: setOpen, isDisabled: (i) => disabled.includes(i), onEscape });
  return (
    <>
      <input aria-label="Find" role="combobox" aria-expanded={open} aria-activedescendant={nav.activeId} onKeyDown={nav.onKeyDown} />
      {open && <ul id={nav.listId} role="listbox">{Array.from({ length: count }, (_, i) => <li key={i} id={nav.optionId(i)} role="option" aria-selected={i === nav.active}>{`Option ${i}`}</li>)}</ul>}
    </>
  );
}

const active = () => screen.queryByRole("option", { selected: true })?.textContent;

test("ArrowDown opens the list on the first option and wraps; ArrowUp starts from the end", async () => {
  const user = userEvent.setup();
  render(<List count={3} />);
  await user.click(screen.getByRole("combobox"));
  await user.keyboard("{ArrowDown}");
  expect(active()).toBe("Option 0");
  await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
  expect(active()).toBe("Option 0");
  await user.keyboard("{Escape}{ArrowUp}");
  expect(active()).toBe("Option 2");
});

test("disabled options are skipped, and the active option is the input's active descendant", async () => {
  const user = userEvent.setup();
  render(<List count={4} disabled={[1, 2]} />);
  await user.click(screen.getByRole("combobox"));
  await user.keyboard("{ArrowDown}{ArrowDown}");
  expect(active()).toBe("Option 3");
  expect(screen.getByRole("combobox").getAttribute("aria-activedescendant")).toBe(screen.getByText("Option 3").id);
});

test("Escape closes an open list and runs onEscape; a closed list leaves Escape alone", async () => {
  const user = userEvent.setup();
  const onEscape = vi.fn();
  render(<List count={2} onEscape={onEscape} />);
  await user.click(screen.getByRole("combobox"));
  await user.keyboard("{Escape}");
  expect(onEscape).not.toHaveBeenCalled();
  await user.keyboard("{ArrowDown}{Escape}");
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(onEscape).toHaveBeenCalledTimes(1);
});
