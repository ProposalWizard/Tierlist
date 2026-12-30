"use client";
import { useState } from "react";
import type { FullscreenSupport } from "./ImmersiveToggle";
import PointerTour from "./PointerTour";
import type { TourStep } from "@/lib/star/tours";
import { RiseIn } from "./ui";
import { Screen, ScreenHeader } from "./ui/Screen";
import { SettingsTop, SettingsGroups } from "./DeviceSettings";
import type { CareerState } from "@/lib/star/types";
import { useIsTester } from "@/lib/useIsAdmin";
import { settingsLook } from "@/lib/star/settings/look";
import { lazyScreen } from "@/lib/star/lazyScreen";
import MoveSavesPanel from "./MoveSavesPanel";
import { moveSavesShown, moveSavesWords } from "@/lib/star/moveSavesShown";

/**
 * THE TITLE SCREEN'S SETTINGS (Harry, 2 Oct 2026, v0.25 points 1 and 2).
 *
 * Its own full-screen page, not tied to any save: no top bar (so no star
 * rating, energy, age, name, team, photo, or a settings icon on the settings
 * page), no per-save options like run-ups. Only what applies to the whole
 * game on this device. Back goes to the title screen, and there is no Home
 * button — the old one dropped you into the career without pressing Play.
 *
 * Settings opened from inside a career is still SettingsScreen.tsx, with its
 * career parts.
 */

const SettingsInGame = lazyScreen(() => import("./settings/SettingsInGame"));
/** Its own download, and only for the team: a player never fetches it. */
const TeamTools = lazyScreen(() => import("./SettingsScreen").then((m) => ({ default: m.TeamTools })));

const GREEN = "#10b981";

const TOUR: TourStep[] = [
  { target: "screen", text: "These settings are for this phone, every save" },
  { target: "fullscreen", text: "Full screen hides the browser's bars" },
  { target: "back", text: "Back to the main menu" },
];

interface Props {
  onBack: () => void;
  fullscreen: { support: FullscreenSupport; on: boolean; onToggle: () => void };
  /** The save code (MoveSavesPanel). Shown only where moveSavesShown() says. */
  moveSaves?: { scope: string; onImported: (openSlot: number) => void };
  /** The career the menu would continue, and its place: the new Settings (card C4) shows whether it is saved. */
  career?: CareerState | null;
  slot?: number;
  onCareers?: () => void;
}

/** Today's page, or the new Settings once a look is picked (card C4, lib/star/settings/look.ts). */
export default function GlobalSettingsScreen(p: Props) {
  const [look] = useState(settingsLook);
  const isTester = useIsTester();
  if (!look) return <TodaysGlobalSettings {...p} />;
  return <SettingsInGame look={look} place="title" career={p.career ?? null} slot={p.slot ?? 1} scope={p.moveSaves?.scope} onBack={p.onBack} fullscreen={p.fullscreen} onCareers={p.onCareers} onImported={p.moveSaves?.onImported} team={isTester ? <TeamTools /> : undefined} />;
}

function TodaysGlobalSettings({ onBack, fullscreen, moveSaves }: Props) {
  const [help, setHelp] = useState(false);
  return (
    <Screen glow={GREEN} className="max-w-md px-3 pb-10 pt-4">
      <div data-tour="screen">
        <div className="relative">
          <span data-tour="back" className="pointer-events-none absolute left-0 top-0 h-9 w-28" aria-hidden />
          <ScreenHeader
            title="Settings"
            kicker="This device"
            kickerColor="#6ee7b7"
            onBack={onBack}
            backLabel="← Main menu"
            right={
              <button
                onClick={() => setHelp(true)}
                aria-label="Help"
                className="kib-press grid h-9 w-9 place-items-center rounded-full bg-white/10 text-[16px] font-black text-white ring-1 ring-white/25"
              >
                ?
              </button>
            }
          />
        </div>

        <RiseIn index={0}><SettingsTop glow={GREEN} fullscreen={fullscreen} /></RiseIn>
        <RiseIn index={1}>
          <SettingsGroups
            glow={GREEN}
            extra={moveSaves && moveSavesShown() ? [{ id: "saves", title: "Saves", sub: moveSavesWords().title, content: <MoveSavesPanel scope={moveSaves.scope} onImported={moveSaves.onImported} glow={GREEN} /> }] : []}
          />
        </RiseIn>
      </div>
      {help && <PointerTour key="global-settings" steps={TOUR} onDone={() => setHelp(false)} />}
    </Screen>
  );
}
