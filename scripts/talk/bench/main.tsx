/** THE TALK BENCH's page: the real "Story talks in 3D" test page (app/star-talk3d-dev), without the website around it.
 *  bench.mjs bundles and serves it; stills.mjs and screen-check.mjs drive it. */
import { createRoot } from "react-dom/client";
import Page from "@/app/star-talk3d-dev/page";
import Words from "@/app/star-talk3d-dev/ui/page";

createRoot(document.getElementById("root")!).render(location.pathname.endsWith("/ui") ? <Words /> : <Page />);
