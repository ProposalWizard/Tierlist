/** The game on a page of its own, with no site round it (tools/toss/page.mjs builds this). */
import { createRoot } from "react-dom/client";
import MindTheWindow from "./MindTheWindow";
createRoot(document.getElementById("root")!).render(<MindTheWindow links={new URLSearchParams(location.search).get("links") ?? undefined} />);
