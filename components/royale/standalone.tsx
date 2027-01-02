/** The game on a page of its own, with no site round it (tools/royale/page.mjs builds this). */
import { createRoot } from "react-dom/client";
import StadiumRoyale from "./StadiumRoyale";
createRoot(document.getElementById("root")!).render(<StadiumRoyale />);
