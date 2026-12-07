import { render, screen, fireEvent, createEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { Slider, ColorSwatchPicker, FileDrop } from "../../src";

test("Slider shows formatted value and responds to keyboard", () => {
  const onValueChange = vi.fn();
  render(<Slider onValueChange={onValueChange} aria-label="Temperature" />);
  const thumb = screen.getByRole("slider");
  expect(screen.getByText("0.7")).toBeTruthy();
  fireEvent.keyDown(thumb, { key: "ArrowRight" });
  expect(onValueChange).toHaveBeenLastCalledWith([0.8], expect.objectContaining({ source: "user" }));
});

test("range slider renders two thumbs", () => {
  render(<Slider defaultValue={[20, 80]} min={0} max={100} step={1} aria-label="Range" />);
  expect(screen.getAllByRole("slider")).toHaveLength(2);
});

test("Slider forwards ref, disables, and shows the bubble statically when pressed", () => {
  const ref = createRef<HTMLDivElement>();
  const { rerender } = render(<Slider ref={ref} state="pressed" aria-label="T" />);
  expect(ref.current).toBeTruthy();
  expect(screen.getAllByText("0.7").length).toBeGreaterThan(1);
  rerender(<Slider ref={ref} disabled aria-label="T" />);
  expect(screen.getByRole("slider").getAttribute("data-disabled")).not.toBeNull();
});

test("ColorSwatchPicker selects a token", async () => {
  const onValueChange = vi.fn();
  render(<ColorSwatchPicker onValueChange={onValueChange} aria-label="Colour" />);
  await userEvent.click(screen.getAllByRole("radio")[2]);
  expect(onValueChange).toHaveBeenCalledWith("cat-3", expect.objectContaining({ source: "user" }));
});

test("ColorSwatchPicker forwards ref and supports disabled", () => {
  const ref = createRef<HTMLDivElement>();
  render(<ColorSwatchPicker ref={ref} disabled defaultValue="cat-2" aria-label="Colour" />);
  expect(ref.current).toBeTruthy();
  expect(screen.getAllByRole("radio")[1].getAttribute("aria-checked")).toBe("true");
  expect(screen.getAllByRole("radio")[0].hasAttribute("disabled")).toBe(true);
});

test("FileDrop forwards dropped files", () => {
  const onFiles = vi.fn();
  render(<FileDrop onFiles={onFiles} />);
  const zone = screen.getByRole("button", { name: /Drop files/ });
  const file = new File(["x"], "notes.md", { type: "text/markdown" });
  fireEvent.drop(zone, { dataTransfer: { files: [file], types: ["Files"] } });
  expect(onFiles).toHaveBeenCalledWith([file]);
});

test("FileDrop opens the file dialog from the keyboard and forwards picked files", () => {
  const onFiles = vi.fn();
  const { container } = render(<FileDrop onFiles={onFiles} />);
  const input = container.querySelector("input[type=file]") as HTMLInputElement;
  const click = vi.spyOn(input, "click");
  const zone = screen.getByRole("button", { name: /Drop files/ });
  fireEvent.keyDown(zone, { key: "Enter" });
  fireEvent.keyDown(zone, { key: " " });
  expect(click).toHaveBeenCalledTimes(2);
  const file = new File(["x"], "a.txt");
  fireEvent.change(input, { target: { files: [file] } });
  expect(onFiles).toHaveBeenCalledWith([file]);
});

test("FileDrop uploading shows progress; error and done are announced through a status region", () => {
  const ref = createRef<HTMLDivElement>();
  const { rerender } = render(<FileDrop ref={ref} status="uploading" progress={40} />);
  expect(ref.current).toBeTruthy();
  expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("40");
  expect(screen.getByRole("status").textContent).toBe("");
  rerender(<FileDrop status="error" />);
  expect(screen.getByRole("status").textContent).toMatch(/failed/i);
  expect(screen.getByRole("button", { name: /Drop files/ }).getAttribute("data-state")).toBe("error");
  rerender(<FileDrop status="done" />);
  expect(screen.getByRole("status").textContent).toMatch(/complete/i);
  expect(screen.getByRole("button", { name: /Drop files/ }).getAttribute("data-state")).toBe("done");
});

test("FileDrop keeps the dragging state while the pointer moves over its children", () => {
  render(<FileDrop />);
  const zone = screen.getByRole("button", { name: /Drop files/ });
  fireEvent.dragOver(zone);
  expect(zone.getAttribute("data-state")).toBe("dragging");
  // jsdom has no DragEvent, so relatedTarget is attached by hand.
  const leave = (to: Element | null) => {
    const ev = createEvent.dragLeave(zone);
    Object.defineProperty(ev, "relatedTarget", { value: to });
    fireEvent(zone, ev);
  };
  leave(screen.getByText("Drop files to add context"));
  expect(zone.getAttribute("data-state")).toBe("dragging");
  leave(document.body);
  expect(zone.getAttribute("data-state")).toBe("idle");
});

test("FileDrop ignores click, keys and drops while uploading", () => {
  const onFiles = vi.fn();
  const { container } = render(<FileDrop status="uploading" onFiles={onFiles} />);
  const input = container.querySelector("input[type=file]") as HTMLInputElement;
  const click = vi.spyOn(input, "click");
  const zone = screen.getByRole("button", { name: /Drop files/ });
  fireEvent.click(zone);
  fireEvent.keyDown(zone, { key: "Enter" });
  fireEvent.drop(zone, { dataTransfer: { files: [new File(["x"], "a.txt")], types: ["Files"] } });
  expect(click).not.toHaveBeenCalled();
  expect(onFiles).not.toHaveBeenCalled();
});

test("ColorSwatchPicker renders token swatches only, with no inline colours", () => {
  render(<ColorSwatchPicker aria-label="Colour" />);
  for (const r of screen.getAllByRole("radio")) expect(r.getAttribute("style")).toBeNull();
});

test("a disabled Slider thumb does not hover-scale", () => {
  const { rerender } = render(<Slider aria-label="T" />);
  expect(screen.getByRole("slider").className).toContain("hover:scale-110");
  rerender(<Slider aria-label="T" disabled />);
  expect(screen.getByRole("slider").className).not.toContain("hover:scale-110");
});

test("Slider bubble shows on keyboard focus and hides on blur", async () => {
  render(<Slider aria-label="T" />);
  expect(screen.getAllByText("0.7")).toHaveLength(1);
  await userEvent.tab();
  expect(screen.getAllByText("0.7")).toHaveLength(2);
  await userEvent.tab();
  expect(screen.getAllByText("0.7")).toHaveLength(1);
});

test("Slider bubble does not stay after a mouse drag ends", () => {
  render(<Slider aria-label="T" />);
  const thumb = screen.getByRole("slider");
  fireEvent.focus(thumb); // programmatic / pointer focus is not :focus-visible
  expect(screen.getAllByText("0.7")).toHaveLength(1);
});
