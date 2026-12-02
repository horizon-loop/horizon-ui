import { createRoot } from "react-dom/client";
import "../../../dist/horizon-ui.css";
import "../shared/site.css";
import { Privacy } from "./Privacy";

createRoot(document.getElementById("root")!).render(<Privacy />);
