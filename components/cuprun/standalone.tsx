/** The game on a page of its own, with no site round it (tools/cuprun/page.mjs builds this). Two tabs of one browser can play each other with ?wire=local. */
import { createRoot } from "react-dom/client";
import { tabWire } from "@/lib/gaffers/net/wire";
import CupRun from "./CupRun";
const local = new URLSearchParams(location.search).get("wire") === "local";
createRoot(document.getElementById("root")!).render(<CupRun makeWire={local ? (code, game) => tabWire(code, 40, game) : undefined} />);
