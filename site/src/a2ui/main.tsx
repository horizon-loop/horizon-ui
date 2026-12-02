import { createRoot } from "react-dom/client";
import "../../../dist/horizon-ui.css";
import "../shared/site.css";
import { A2uiPage } from "./A2uiPage";

createRoot(document.getElementById("root")!).render(<A2uiPage />);
