import { createRoot } from "react-dom/client";
import Game from "@/app/star-dev/page";
import { Frame } from "@/app/v1ui";
createRoot(document.getElementById("root")!).render(<Frame><Game /></Frame>);
