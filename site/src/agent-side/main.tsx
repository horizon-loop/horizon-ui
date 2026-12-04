import { createRoot } from "react-dom/client";
import "../../../dist/horizon-ui.css";
import "../shared/site.css";
import { AgentSidePage } from "./AgentSidePage";

createRoot(document.getElementById("root")!).render(<AgentSidePage />);
