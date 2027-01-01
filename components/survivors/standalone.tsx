/** The game on a page of its own, with no site round it (tools/survivors/page.mjs builds this). */
import { createRoot } from "react-dom/client";
import { Thumb } from "@/lib/survivors/thumb";
import Survivors from "./Survivors";
if (/[?&]test\b/.test(location.search)) (window as unknown as { SvThumb: typeof Thumb }).SvThumb = Thumb;
createRoot(document.getElementById("root")!).render(<Survivors />);
