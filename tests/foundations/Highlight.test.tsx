import { render } from "@testing-library/react";
import { Highlight } from "../../src/components/foundations/Highlight";

test("Highlight wraps matched ranges and keeps the text intact", () => {
  const { container } = render(<Highlight text="RateTable" ranges={[[0, 4]]} />);
  expect(container.textContent).toBe("RateTable");
  expect(container.querySelectorAll("span")).toHaveLength(1);
  expect(container.querySelector("span")!.textContent).toBe("Rate");
});
