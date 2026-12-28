/** THE STORY BENCH's page: the real story mode test page (app/star-story-mode-dev), without the website around it.
 *  bench.mjs bundles and serves it; film.mjs and stills.mjs drive it. */
import { createRoot } from "react-dom/client";
import Page from "@/app/star-story-mode-dev/page";

createRoot(document.getElementById("root")!).render(<Page />);
