import type { AppLinks, LaunchMode } from "@/lib/beta/launchMode";

/** What every attempt at the lock page is handed (the same as today's page). */
export interface LockProps { mode: LaunchMode; links: AppLinks; waveSize: number }

export const modeWord = (mode: LaunchMode): string => (mode === "coming_soon" ? "Coming soon" : "Closed beta");
