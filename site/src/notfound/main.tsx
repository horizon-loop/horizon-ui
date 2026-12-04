import { createRoot } from "react-dom/client";
import "../../../dist/horizon-ui.css";
import "../shared/site.css";
import { NotFound } from "./NotFound";

createRoot(document.getElementById("root")!).render(<NotFound />);
