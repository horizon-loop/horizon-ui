import { render } from "@testing-library/react";
import { HorizonProvider, Portal } from "../../src";

test("portalled content keeps theme, density and reduced motion", () => {
  render(<HorizonProvider theme="dark" density="compact" reducedMotion><Portal><span>overlay</span></Portal></HorizonProvider>);
  const wrapper = document.body.querySelector("span")!.parentElement as HTMLElement;
  expect(wrapper.dataset.hzTheme).toBe("dark");
  expect(wrapper.dataset.hzDensity).toBe("compact");
  expect(wrapper.dataset.hzReducedMotion).toBe("true");
});
