import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/inter-tight/index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./kit/base.css";
import "./lib/install";
import { startPush } from "./lib/push";
import { readStart, start } from "./lib/start";
import { App } from "./shell/App";
import { first } from "./shell/screens";
document.documentElement.dataset.hub = ""; // the files are here (web/public/again.js)
readStart();
const draw = () => createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
// The page's own file travels beside this one (worker/page.ts). A moment's patience saves the waiting lines, which stay for at least 0.3 seconds once they are shown.
if (start.out) draw(); else void Promise.race([first(location.pathname, location.search).catch(() => null), new Promise((r) => setTimeout(r, 400))]).then(draw);
startPush();
