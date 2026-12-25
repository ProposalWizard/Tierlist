import { Plain } from "../engine/platform";
import type { Door } from "./door";
export const google: Door = { app: "google", name: "Google", how: "own", platforms: ["youtube"], async start() { throw new Plain("Connecting this isn't built yet."); }, async back() { return []; } };
