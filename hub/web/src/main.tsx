import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/inter-tight/index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./kit/base.css";
import { startPush } from "./lib/push";
import { App } from "./shell/App";
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
startPush();
