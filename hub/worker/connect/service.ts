import { Plain } from "../engine/platform";
import type { Door } from "./door";
export const service: Door = { app: "service", name: "The posting service", how: "service", platforms: ["tiktok", "x"], async start() { throw new Plain("Connecting this isn't built yet."); }, async back() { return []; } };
