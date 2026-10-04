import { render } from "@testing-library/react";
import { ownsEscape } from "../../src/lib/ownsEscape";
import { LAYER, TOASTER_ATTR, ignoreToaster } from "../../src/lib/layers";
import { toAriaKeyshortcuts } from "../../src/lib/keyshortcuts";

test("ownsEscape is true only inside a data-hz-owns-escape element", () => {
  const { container } = render(
    <div>
      <div data-hz-owns-escape=""><input data-testid="in" /></div>
      <input data-testid="out" />
    </div>,
  );
  const inside = container.querySelector<HTMLElement>('[data-testid="in"]')!;
  const outside = container.querySelector<HTMLElement>('[data-testid="out"]')!;
  expect(ownsEscape({ target: inside })).toBe(true);
  expect(ownsEscape({ target: outside })).toBe(false);
  expect(ownsEscape({ target: null })).toBe(false);
});

test("layers: toast is above overlay, and ignoreToaster only acts inside the toaster region", () => {
  expect(LAYER.overlay).toBe("z-50");
  expect(LAYER.toast).toBe("z-[60]");
  const { container } = render(
    <div>
      <div {...{ [TOASTER_ATTR]: "" }}><button data-testid="in" /></div>
      <button data-testid="out" />
    </div>,
  );
  const call = (id: string) => {
    const preventDefault = vi.fn();
    ignoreToaster({ target: container.querySelector(`[data-testid="${id}"]`), preventDefault });
    return preventDefault;
  };
  expect(call("in")).toHaveBeenCalled();
  expect(call("out")).not.toHaveBeenCalled();
});

test("toAriaKeyshortcuts maps glyphs to ARIA key names", () => {
  expect(toAriaKeyshortcuts("⌘⇧C")).toBe("Meta+Shift+C");
  expect(toAriaKeyshortcuts(["⌘", "⇧", "c"])).toBe("Meta+Shift+C");
  expect(toAriaKeyshortcuts(["⌥", "P"])).toBe("Alt+P");
  expect(toAriaKeyshortcuts(["⌃", "⌘", ","])).toBe("Control+Meta+,");
  expect(toAriaKeyshortcuts("↵")).toBe("Enter");
  expect(toAriaKeyshortcuts("F2")).toBe("F2");
  expect(toAriaKeyshortcuts("⌘F2")).toBe("Meta+F2");
  expect(toAriaKeyshortcuts("⌘D")).toBe("Meta+D");
});
