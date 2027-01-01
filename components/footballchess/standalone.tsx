/** The game on a page of its own, with no site round it (tools/footballchess/page.mjs builds this). */
import { createRoot } from "react-dom/client";
import FootballChess from "./FootballChess";
createRoot(document.getElementById("root")!).render(<FootballChess />);
