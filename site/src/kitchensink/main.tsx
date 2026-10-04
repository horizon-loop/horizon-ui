import { createRoot } from "react-dom/client";
import "../../../dist/horizon-ui.css";
import "../shared/site.css";
import { KitchenSink } from "./KitchenSink";

createRoot(document.getElementById("root")!).render(<KitchenSink />);
