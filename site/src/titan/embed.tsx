import { createRoot } from "react-dom/client";
import { HorizonProvider } from "@horizonloop/ui";
import "../../../dist/horizon-ui.css";
import { TitanCpu, TitanGpu, TitanMemory } from "./Titan";

/* /embed/titan/?part=gpu|cpu|mem|pair&theme=dark|light&bg=rrggbb&fill: one of titan's live panels alone on a page, for
 * other sites (horizonloop.com) to frame. It reports its natural height to the parent; with `fill` the card stretches to
 * the frame, so a host can give two panels in a row the same height (the taller one's). */
const q = new URLSearchParams(location.search);
const part = q.get("part") ?? "gpu";
const theme = q.get("theme") === "light" ? "light" : "dark";

const PARTS = {
  gpu: <TitanGpu />,
  cpu: <TitanCpu />,
  mem: <TitanMemory />,
  pair: <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 16, alignItems: "start" }}><TitanGpu /><TitanMemory /></div>,
};

// Paint the host's own background (?bg=rrggbb) behind the cards. A see-through frame isn't reliable: Safari, or a host
// with another colour scheme, fills it white, and that white shows as a rim around the rounded cards.
const bg = q.get("bg");
document.documentElement.style.colorScheme = theme;
if (bg && /^[0-9a-f]{6}$/i.test(bg)) document.documentElement.style.background = `#${bg}`;
if (q.has("fill")) document.documentElement.dataset.fill = "";
const root = document.getElementById("root")!;
createRoot(root).render(
  <HorizonProvider theme={theme} style={{ background: "transparent", padding: 1 }}>{PARTS[part as keyof typeof PARTS] ?? PARTS.gpu}</HorizonProvider>,
);

// Report the content's height, not the stretched card's: the bottom of the card's last child plus its bottom padding.
const report = () => {
  const card = root.querySelector<HTMLElement>(".titan-card");
  const last = card?.lastElementChild;
  const height = card && last
    ? last.getBoundingClientRect().bottom - root.getBoundingClientRect().top + parseFloat(getComputedStyle(card).paddingBottom) + 2
    : root.getBoundingClientRect().height;
  parent.postMessage({ titanEmbed: part, height: Math.ceil(height) }, "*");
};
const sizes = new ResizeObserver(report);
sizes.observe(root);
// The cards mount after this line runs; watch each card's last child too, since a stretched card doesn't resize with it.
new MutationObserver(() => root.querySelectorAll(".titan-card > :last-child").forEach((el) => sizes.observe(el))).observe(root, { childList: true, subtree: true });
