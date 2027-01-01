/** The game on a page of its own, with no site round it (tools/club/page.mjs builds this). */
import { createRoot } from "react-dom/client";
import ClubBuilder from "./ClubBuilder";
createRoot(document.getElementById("root")!).render(<ClubBuilder />);
