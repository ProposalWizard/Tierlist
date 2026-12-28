import type { AppLinks, LaunchMode } from "@/lib/beta/launchMode";

/** What every lock page is handed: today's page's three, plus which page it is and where Google brings you back to. */
export interface LockProps { mode: LaunchMode; links: AppLinks; waveSize: number; source: string; back: string }

/** The one short line under the button. */
export const queueLine = (mode: LaunchMode): string => (mode === "coming_soon" ? "The first in the queue play first." : "Players get in by wave, in queue order.");

export const modeWord = (mode: LaunchMode): string => (mode === "coming_soon" ? "Coming soon" : "Closed beta");
