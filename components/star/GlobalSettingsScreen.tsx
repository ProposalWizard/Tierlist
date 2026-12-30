"use client";
import type { FullscreenSupport } from "./ImmersiveToggle";
import type { CareerState } from "@/lib/star/types";
import { useIsTester } from "@/lib/useIsAdmin";
import { lazyScreen } from "@/lib/star/lazyScreen";

/**
 * SETTINGS FROM THE MAIN MENU (Harry, 2 Oct 2026, v0.25 points 1 and 2): the same page as in a career
 * (components/star/settings/, card C4) without what belongs to one save (your player, leaving the career). Back goes to the
 * main menu; there is no Home button, which once dropped you into the career without pressing Play.
 */
const SettingsInGame = lazyScreen(() => import("./settings/SettingsInGame"));
/** Its own download, and only for the team: a player never fetches it. */
const TeamTools = lazyScreen(() => import("./SettingsScreen").then((m) => ({ default: m.TeamTools })));

interface Props {
  onBack: () => void;
  fullscreen: { support: FullscreenSupport; on: boolean; onToggle: () => void };
  /** The save code (MoveSavesPanel). Shown only where moveSavesShown() says. */
  moveSaves?: { scope: string; onImported: (openSlot: number) => void };
  /** The career the menu would continue, and its place: Settings shows whether it is saved. */
  career?: CareerState | null;
  slot?: number;
  onCareers?: () => void;
}

export default function GlobalSettingsScreen(p: Props) {
  const isTester = useIsTester();
  return <SettingsInGame place="title" career={p.career ?? null} slot={p.slot ?? 1} scope={p.moveSaves?.scope} onBack={p.onBack} fullscreen={p.fullscreen} onCareers={p.onCareers} onImported={p.moveSaves?.onImported} team={isTester ? <TeamTools /> : undefined} />;
}
