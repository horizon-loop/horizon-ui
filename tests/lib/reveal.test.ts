import { revealIn } from "../../src/lib/reveal";

/* jsdom has no layout, so each element reports the rect it is given. */
const at = (el: HTMLElement, r: { left?: number; right?: number; top?: number; bottom?: number }) => {
  el.getBoundingClientRect = () => ({ left: 0, right: 0, top: 0, bottom: 0, ...r }) as DOMRect;
  return el;
};

test("revealIn scrolls only the scroller, by the least amount, and leaves visible items alone", () => {
  const scroller = at(document.createElement("div"), { left: 100, right: 300, top: 0, bottom: 200 });
  const pageScroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});

  revealIn(scroller, at(document.createElement("div"), { left: 320, right: 380 }), "x");
  expect(scroller.scrollLeft).toBe(80); // right edge 380 aligned to the viewport's right edge 300

  scroller.scrollLeft = 200;
  revealIn(scroller, at(document.createElement("div"), { left: 60, right: 120 }), "x");
  expect(scroller.scrollLeft).toBe(160); // left edge 60 aligned to 100

  revealIn(scroller, at(document.createElement("div"), { left: 150, right: 250 }), "x");
  expect(scroller.scrollLeft).toBe(160); // already inside: no change

  revealIn(scroller, at(document.createElement("div"), { top: 230, bottom: 260 }), "y");
  expect(scroller.scrollTop).toBe(60);

  expect(pageScroll).not.toHaveBeenCalled();
  pageScroll.mockRestore();
});
