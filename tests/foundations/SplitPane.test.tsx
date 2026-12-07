import { render, screen, fireEvent } from "@testing-library/react";
import { SplitPane } from "../../src";

test("keyboard resizes within min/max and reports size", () => {
  const onSizeChange = vi.fn();
  render(<SplitPane defaultSize={200} min={160} max={240} onSizeChange={onSizeChange} first="A" second="B" />);
  const handle = screen.getByRole("separator");
  expect(handle.getAttribute("aria-valuenow")).toBe("200");
  fireEvent.keyDown(handle, { key: "ArrowRight" });
  expect(onSizeChange).toHaveBeenLastCalledWith(216, expect.objectContaining({ source: "user" }));
  fireEvent.keyDown(handle, { key: "ArrowRight" });
  fireEvent.keyDown(handle, { key: "ArrowRight" });
  expect(onSizeChange).toHaveBeenLastCalledWith(240, expect.objectContaining({ source: "user" }));
});

test("fixed=second sizes the second pane and the divider moves opposite", () => {
  const onSizeChange = vi.fn();
  render(<SplitPane fixed="second" defaultSize={200} onSizeChange={onSizeChange} first="A" second="B" />);
  const handle = screen.getByRole("separator");
  fireEvent.keyDown(handle, { key: "ArrowLeft" });
  expect(onSizeChange).toHaveBeenLastCalledWith(216, expect.objectContaining({ source: "user" }));
  fireEvent.keyDown(handle, { key: "ArrowRight" });
  expect(onSizeChange).toHaveBeenLastCalledWith(200, expect.objectContaining({ source: "user" }));
});

test("bare panes carry no padding or text styling", () => {
  render(<SplitPane bare first="A" second="B" />);
  expect(screen.getByText("A").className).not.toContain("p-3");
});
