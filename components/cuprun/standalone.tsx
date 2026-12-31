/** The game on a page of its own, with no site round it (tools/cuprun/page.mjs builds this). */
import { createRoot } from "react-dom/client";
import CupRun from "./CupRun";
createRoot(document.getElementById("root")!).render(<CupRun />);
