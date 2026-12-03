import { createRoot } from "react-dom/client";
import "../../../dist/horizon-ui.css";
import "../shared/site.css";
import { AgentsPage } from "./AgentsPage";

createRoot(document.getElementById("root")!).render(<AgentsPage />);
