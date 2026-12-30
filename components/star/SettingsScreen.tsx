"use client";
import { useEffect, useState } from "react";
import { useIsAdmin, useIsTester } from "@/lib/useIsAdmin";
import { setAdminMode, useAdminMode } from "@/lib/adminLook";
import { adminHomeFor } from "@/lib/adminRegistry";
import { frameMeterOn, setFrameMeterOn } from "@/lib/star/three3d/frameMeterPref";
import { startSpeedTestSoon } from "@/lib/star/speedTestKick";
import type { CareerState, GoalReplay } from "@/lib/star/types";
import type { SkipTarget } from "@/lib/star/devSkip";
import { devInfoOn, setDevInfo } from "@/lib/star/matchDayPrefs";
import { useAirborne, setAirborne } from "@/lib/star/airborneChance";
import { openLagTest } from "@/lib/star/lagSession";
import UpdatesPanel from "./UpdatesPanel";
import type { FullscreenSupport } from "./ImmersiveToggle";
import DevSkipPanel from "./DevSkipPanel";
import DevMoneyPanel from "./DevMoneyPanel";
import DevCareerPanel from "./DevCareerPanel";
import DevSquadPanel from "./DevSquadPanel";
import type { CareerDivision } from "@/lib/star/calendar";
import type { PlayerSearchHit } from "@/lib/star/devTeam";
import GoalReplaysPanel from "./GoalReplaysPanel";
import RefreshPhotosPanel from "./RefreshPhotosPanel";
import type { PenaltyRunupId, FreeKickRunupId } from "@/lib/star/runupStyles";
import { PressButton, RiseIn } from "./ui";
import { SetCard, SetHead, SetNote, SetToggle, Switch } from "./settingsKit";
import { setTransitionsOn, useTransitionsOn } from "@/lib/star/transitions/flag";
import { lazyScreen } from "@/lib/star/lazyScreen";

const SettingsInGame = lazyScreen(() => import("./settings/SettingsInGame"));

/**
 * SETTINGS, OPENED INSIDE A CAREER: the page itself is components/star/settings/ (card C4). Here: the real career handed to
 * it, and Team tools (every test switch and the developer tools), which only testers and admins get.
 */

interface Props {
  career: CareerState;
  onBack: () => void;
  /** Back to the title screen (Continue / New Game / Load Game). */
  onExitToTitle?: () => void;
  onSkip: (target: SkipTarget) => void;
  onAddMoney: (amount: number) => void;
  /** Dev: top up the Store's Coins (lib/star/store/career.ts). */
  onAddCoins?: (amount: number) => void;
  onSetCaptain: (captain: boolean) => void;
  onSetReputation: (delta: number) => void;
  onSetFame: (delta: number) => void;
  onMaxSkills: () => void;
  onUnlockTraining?: () => void;
  onSetHappiness: (delta: number) => void;
  onSwitchClub: (club: string) => void;
  /** Dev — move to any English club / add, remove and pin squad players (lib/star/devTeam.ts). */
  devTeam?: {
    onMoveToClub: (division: CareerDivision, club: string) => void;
    onAddPlayer: (hit: PlayerSearchHit, start: boolean) => void;
    onRemovePlayer: (id: string) => void;
    onSetPlayerStart: (id: string, start: boolean) => void;
  };
  /** Settings → Your look: your 3D player's body, skin tone and hair colour (Style A). */
  onSetLook3d?: (look: Partial<Pick<CareerState["player"], "body3d" | "head3d" | "skinTone" | "hairColour">>) => void;
  /** Settings → Your look → the barber (absent: not open to you yet). */
  onOpenBarber?: () => void;
  onWatchReplay: (replay: GoalReplay) => void;
  onSaveReplay: (index: number, replay: GoalReplay) => void;
  onDeleteSavedReplay: (id: string) => void;
  onRefreshPhotos: () => Promise<void>;
  activeSlot: number;
  /** Opens Load career (card D1, components/star/careers/CareersPage.tsx). */
  onCareers: () => void;
  /** The save code (MoveSavesPanel): whose saves, and what to do once a pasted one has been written. Absent: not shown. */
  moveSaves?: { scope: string; onImported: (openSlot: number) => void };
  /** The full-screen toggle used to be a fixed floating button — reported
   *  directly as blocking the real Settings button on most phones. Moved
   *  here as a plain on/off switch instead; the actual mechanism
   *  (useImmersiveMode) still lives one level up in page.tsx so it survives
   *  navigating away from Settings, this screen just reads/flips it. */
  immersiveActive: boolean;
  onToggleImmersive: () => void;
  /** What full screen can do here (ImmersiveToggle.tsx): an iPhone gets the
   *  "Add to Home Screen" tip instead of a switch that cannot work. */
  fullscreenSupport?: FullscreenSupport;
  /** Equip a penalty run-up / a free-kick run-up you own (lib/star/runupStyles.ts). */
  onSetPenaltyRunup?: (id: PenaltyRunupId) => void;
  onSetFreeKickRunup?: (id: FreeKickRunupId) => void;
  /** Leave the career for the rest of Knowitball — the old red ✕ from the
   *  header (Harry, 28 Sep 2026: "a back out completely should be in
   *  settings"). The same handler, so it asks first and the save stays. */
  onExitCareer?: () => void;
}

/** Dev tools' colours: one per card, so the block reads as its own zone. */
const DEV = "#f59e0b";

export default function SettingsScreen(p: Props) {
  const isTester = useIsTester();
  return (
    <SettingsInGame place="career" career={p.career} slot={p.activeSlot} scope={p.moveSaves?.scope} onBack={p.onBack} onMainMenu={p.onExitToTitle} onExit={p.onExitCareer}
      fullscreen={{ support: p.fullscreenSupport ?? "native", on: p.immersiveActive, onToggle: p.onToggleImmersive }} onCareers={p.onCareers} onImported={p.moveSaves?.onImported}
      you={p.onSetLook3d && { onLook: p.onSetLook3d, onBarber: p.onOpenBarber, onPenaltyRunup: p.onSetPenaltyRunup, onFreeKickRunup: p.onSetFreeKickRunup }}
      team={isTester ? <TeamTools><DevTools {...p} /></TeamTools> : undefined} />
  );
}

/** Team tools: every test switch, then the developer tools. Testers and admins only; a player's Settings never has them. */
export function TeamTools({ children }: { children?: React.ReactNode }) {
  const isAdmin = useIsAdmin();
  const transitions = useTransitionsOn();
  return (
    <div className="space-y-2" data-team-tools>
      <SpeedReadoutRow />
      {isAdmin && <SetCard tone={DEV} className="px-3 py-1"><SetToggle label="Transition clips" on={transitions} onClick={() => setTransitionsOn(!transitions)} last /></SetCard>}
      <UpdatesPanel glow={DEV} />
      {children}
    </div>
  );
}

/** The developer tools: testers and admins only, on Team tools. */
export function DevTools({
  career, onSkip, onAddMoney, onAddCoins, onSetCaptain, onSetReputation, onSetFame, onMaxSkills, onUnlockTraining, onSetHappiness, onSwitchClub, devTeam,
  onWatchReplay, onSaveReplay, onDeleteSavedReplay, onRefreshPhotos,
}: Pick<Props, "career" | "onSkip" | "onAddMoney" | "onAddCoins" | "onSetCaptain" | "onSetReputation" | "onSetFame" | "onMaxSkills" | "onUnlockTraining" | "onSetHappiness" | "onSwitchClub" | "devTeam"
  | "onWatchReplay" | "onSaveReplay" | "onDeleteSavedReplay" | "onRefreshPhotos">) {
  const isAdmin = useIsAdmin();
  const adminMode = useAdminMode();
  // Developer info on screen (v0.15 item 24): the sub's planned minute and ladder.
  const [devInfo, setDevInfoState] = useState<boolean>(() => devInfoOn());
  const airborne = useAirborne();
  const flipDevInfo = () => { const next = !devInfo; setDevInfoState(next); setDevInfo(next); };
  let rise = 0;
  const next = () => rise++;
  return (
    <>
      <p className="mt-2 px-0.5 text-[11px] font-semibold text-white">Testing and tuning options — not needed for normal play. A save that uses them is marked as a tester save.</p>

      {/* Admin mode + the way into the admin pages (Harry, 18 Oct 2026). */}
      <RiseIn index={next()} className="mt-2">
        <SetCard tone={DEV} strength={0.18}>
          {isAdmin && (
            <div className="mb-2 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-black text-white">Admin mode</div>
                <SetNote className="mt-0.5">The admin tab on every page, opened on the tools for the screen you are on.</SetNote>
              </div>
              <Switch on={adminMode} onClick={() => setAdminMode(!adminMode)} label="Admin mode" />
            </div>
          )}
          {/* An admin lands on the Team board, a tester on the game home (Harry, 20 Oct 2026). */}
          <a href={adminHomeFor(isAdmin ? "admin" : "tester")} className="block rounded-lg bg-black/30 px-3 py-2 text-[12px] font-black text-white">
            {isAdmin ? "Admin pages →" : "Test pages →"}
          </a>
        </SetCard>
      </RiseIn>

      {/* The speed test (Harry, 28 Nov 2026: "I want to just play the game for say 10 mins and u
          save all findings needed - maybe have a guided/non guided test"). One tap, then just play;
          the dot top right stops it. lib/star/speedTestRun.ts, components/star/SpeedTest.tsx. */}
      <RiseIn index={next()} className="mt-2">
        <SetCard tone={DEV} strength={0.18}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-black text-white">Speed test</div>
              <SetNote className="mt-0.5">Tap Start, then just play for about 10 minutes. Tap the red dot to stop.</SetNote>
            </div>
            <PressButton data-speedtest-start variant="accent" accent="#16a34a" size="none" onClick={() => startSpeedTestSoon("free")} className="shrink-0 rounded-xl px-3 py-2 text-[11px] font-black text-white">
              Start speed test
            </PressButton>
          </div>
          <button type="button" data-speedtest-guided onClick={() => startSpeedTestSoon("guided")} className="mt-1.5 text-[11px] font-black text-white underline underline-offset-2">
            Or guided: a short checklist, any order
          </button>
        </SetCard>
      </RiseIn>

      {/* The Lag test (B18 step 0, Harry, 20 Oct 2026): a guided route that
          records frame times on THIS device. The pill lives in the layout
          (components/star/LagTest.tsx); this only opens its start screen.
          Kept as the old way (28 Nov 2026) until the speed test is judged. */}
      <RiseIn index={next()} className="mt-2">
        <SetCard tone={DEV} strength={0.18}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-black text-white">Old lag test</div>
              <SetNote className="mt-0.5">The step-by-step one: screen by screen, 20–40 s each.</SetNote>
            </div>
            <PressButton data-lag-open variant="accent" accent="#16a34a" size="none" onClick={openLagTest} className="shrink-0 rounded-xl px-3 py-2 text-[11px] font-black text-white">
              Start lag test
            </PressButton>
          </div>
        </SetCard>
      </RiseIn>

      <RiseIn index={next()} className="mt-2">
        <SetCard tone={DEV} strength={0.18}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-black text-white">Show developer info</div>
              <SetNote className="mt-0.5">On the match-day card: the minute a sub is planned to come on, and his ladder.</SetNote>
            </div>
            <Switch on={devInfo} onClick={flipDevInfo} label="Show developer info" />
          </div>
        </SetCard>
      </RiseIn>

      <RiseIn index={next()}>
        <SetCard tone={DEV} strength={0.18}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-black text-white">Headers &amp; volleys (test)</div>
              <SetNote className="mt-0.5">About 1 close chance in 10 arrives in the air (a header), 1 in 8 bouncing (a volley). The strike screen shows it off the ground with a shadow, and the shot starts from that height. Off = today.</SetNote>
            </div>
            <Switch on={airborne} onClick={() => setAirborne(!airborne)} label="Headers and volleys (test)" />
          </div>
        </SetCard>
      </RiseIn>

      <RiseIn index={next()}><DevSkipPanel career={career} onSkip={onSkip} /></RiseIn>

      <RiseIn index={next()}><DevMoneyPanel career={career} onAddMoney={onAddMoney} onAddCoins={onAddCoins} /></RiseIn>

      <RiseIn index={next()}>
        <DevCareerPanel
          career={career}
          onSetCaptain={onSetCaptain}
          onSetReputation={onSetReputation}
          onSetFame={onSetFame}
          onMaxSkills={onMaxSkills}
          onUnlockTraining={onUnlockTraining}
          onSetHappiness={onSetHappiness}
          onSwitchClub={onSwitchClub}
          onMoveToClub={devTeam?.onMoveToClub}
        />
      </RiseIn>

      {devTeam && (
        <RiseIn index={next()}>
          <DevSquadPanel
            career={career}
            onAddPlayer={devTeam.onAddPlayer}
            onRemovePlayer={devTeam.onRemovePlayer}
            onSetPlayerStart={devTeam.onSetPlayerStart}
          />
        </RiseIn>
      )}

      <RiseIn index={next()}><RefreshPhotosPanel onRefresh={onRefreshPhotos} /></RiseIn>

      <GoalReplaysPanel
        career={career}
        onWatchReplay={onWatchReplay}
        onSaveReplay={onSaveReplay}
        onDeleteSavedReplay={onDeleteSavedReplay}
      />
    </>
  );
}

/** Team tools (Harry, 13 Oct 2026): the 3D speed readout (fps, slowest frame,
 *  draws) in the corner of every 3D place. Off by default; works at once, no reload. */
function SpeedReadoutRow() {
  const [on, setOn] = useState(false);
  useEffect(() => { setOn(frameMeterOn()); }, []);
  return (
    <label data-speed-readout className="mb-2 flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/30 px-3 py-2">
      <span className="text-[12px] font-bold text-white">🧪 Speed readout <span className="font-normal text-white/70">(testing: fps and lag in 3D)</span></span>
      <input type="checkbox" className="h-5 w-5 accent-amber-400" checked={on} onChange={(e) => { setFrameMeterOn(e.target.checked); setOn(e.target.checked); }} />
    </label>
  );
}
