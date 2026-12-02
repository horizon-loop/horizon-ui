import { createRoot } from "react-dom/client";
import { HorizonProvider } from "@horizonloop/ui";
import "../../../dist/horizon-ui.css";
import { TitanCpu, TitanGpu, TitanMemory } from "./Titan";

/* /embed/titan/?part=gpu|cpu|mem|pair&theme=dark|light: one of titan's live panels alone on a transparent page, for
 * other sites (horizonloop.com) to frame. It reports its height to the parent so the frame fits without scrolling. */
const q = new URLSearchParams(location.search);
const part = q.get("part") ?? "gpu";
const theme = q.get("theme") === "light" ? "light" : "dark";

const PARTS = {
  gpu: <TitanGpu />,
  cpu: <TitanCpu />,
  mem: <TitanMemory />,
  pair: <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 16, alignItems: "start" }}><TitanGpu /><TitanMemory /></div>,
};

const root = document.getElementById("root")!;
createRoot(root).render(
  <HorizonProvider theme={theme} style={{ background: "transparent", padding: 1 }}>{PARTS[part as keyof typeof PARTS] ?? PARTS.gpu}</HorizonProvider>,
);
new ResizeObserver(() => parent.postMessage({ titanEmbed: part, height: Math.ceil(root.getBoundingClientRect().height) }, "*")).observe(root);
