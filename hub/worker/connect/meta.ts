import { Plain } from "../engine/platform";
import type { Door } from "./door";
export const meta: Door = { app: "meta", name: "Meta", how: "own", platforms: ["instagram", "facebook_page"], async start() { throw new Plain("Connecting this isn't built yet."); }, async back() { return []; } };
