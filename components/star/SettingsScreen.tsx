"use client";
import { useEffect, useState } from "react";
import { useIsAdmin, useIsTester } from "@/lib/useIsAdmin";
import { setAdminMode, useAdminMode } from "@/lib/adminLook";
import { adminHomeFor } from "@/lib/adminRegistry";
import { frameMeterOn, setFrameMeterOn } from "@/lib/star/three3d/frameMeterPref";
import { startSpeedTestSoon } from "@/lib/star/speedTestKick";
import type { CareerState, GoalReplay } from "@/lib/star/types";
import type { SkipTarget } from "@/lib/star/devSkip";
import type { SaveSlotSummary } from "@/lib/star/storage";
import { devInfoOn, setDevInfo } from "@/lib/star/matchDayPrefs";
import { useAirborne, setAirborne } from "@/lib/star/airborneChance";
import { openLagTest } from "@/lib/star/lagSession";
import { PHOTO_FACES } from "@/lib/star/faceStyle";
import { SettingsTop, SettingsGroups, openSettingsGroupNext } from "./DeviceSettings";
import UpdatesPanel from "./UpdatesPanel";
import type { FullscreenSupport } from "./ImmersiveToggle";
import DevSkipPanel from "./DevSkipPanel";
import DevMoneyPanel from "./DevMoneyPanel";
import DevCareerPanel from "./DevCareerPanel";
import DevSquadPanel from "./DevSquadPanel";
import type { CareerDivision } from "@/lib/star/calendar";
import type { PlayerSearchHit } from "@/lib/star/devTeam";
import PortraitPicker from "./PortraitPicker";
import YourLookPanel from "./YourLookPanel";
import GoalReplaysPanel from "./GoalReplaysPanel";
import SaveSlotsPanel from "./SaveSlotsPanel";
import MoveSavesPanel from "./MoveSavesPanel";
import { moveSavesShown } from "@/lib/star/moveSavesShown";
import RefreshPhotosPanel from "./RefreshPhotosPanel";
import {
  ownedPenaltyRunups, ownedFreeKickRunups, careerPenaltyRunup, careerFreeKickRunup,
  type PenaltyRunupId, type FreeKickRunupId, type RunupId, type RunupStyle,
} from "@/lib/star/runupStyles";
import { PressButton, RiseIn, tint, useClubTheme } from "./ui";
import { Screen, STUCK_BAR, ScreenHeader } from "./ui/Screen";
import { SegTabs } from "./screenKit";
import { SetCard, SetHead, SetNote, SetToggle, Switch } from "./settingsKit";
import { setTransitionsOn, useTransitionsOn } from "@/lib/star/transitions/flag";
import { settingsLook } from "@/lib/star/settings/look";
import { lazyScreen } from "@/lib/star/lazyScreen";

const SettingsInGame = lazyScreen(() => import("./settings/SettingsInGame"));

/**
 * SETTINGS — reskinned 28 Sep 2026 to the home screen's look (Harry: "all
 * the pages should just be reskinned to fit the new home screen vibe"):
 * the night-stadium backdrop lit in your club's colour, club-lit glass
 * cards grouped under small caps headers, lit switches, buttons that press
 * in, and each block rising in on open. Visual only — every handler, save
 * path, switch and dev tool is exactly the one it was before.
 *
 * 8 Oct 2026 (Harry picked the "hybrid"): the four quick switches, then
 * folded groups — Match, 3D match camera, Screens, Career & saves. (The
 * Version picker went 12 Oct 2026; so did the Photo and face-editor cards,
 * hidden until the photo revamp.) Developer tools are their own tab,
 * testers and admins only. The rows live in DeviceSettings.tsx.
 */

interface Props {
  career: CareerState;
  /** The top HUD (ui/TopHud.tsx): energy never leaves (Harry, P86). */
  hud?: React.ReactNode;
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
  onSetPortrait: (portrait: string | undefined) => void;
  /** Settings → Your look: your 3D player's body, skin tone and hair colour (Style A). */
  onSetLook3d?: (look: Partial<Pick<CareerState["player"], "body3d" | "head3d" | "skinTone" | "hairColour">>) => void;
  /** Settings → Your look → the barber (absent: not open to you yet). */
  onOpenBarber?: () => void;
  onWatchReplay: (replay: GoalReplay) => void;
  onSaveReplay: (index: number, replay: GoalReplay) => void;
  onDeleteSavedReplay: (id: string) => void;
  onRefreshPhotos: () => Promise<void>;
  onOpenFaceEditor: () => void;
  onOpenFakeFaceEditor: () => void;
  saves: SaveSlotSummary[];
  activeSlot: number;
  onSwitchSave: (slot: number) => void;
  onStartNewInSlot: (slot: number) => void;
  onDeleteSave: (slot: number) => void;
  /** "Move my saves" (MoveSavesPanel): whose saves, and what to do once a
   *  pasted code has been written. Absent: the panel is not shown. */
  /** My careers (card D1) in place of the Saves panel. */
  onCareers?: () => void;
  moveSaves?: { scope: string; onImported: (openSlot: number) => void };
  /** Saves → Backups restored a backup (SaveSlotsPanel's onRestored). */
  onRestoredSave?: (slot: number, career: CareerState, closed: boolean) => void;
  /** A slot changed on this device: read the Saves list again. */
  onSavesChanged?: () => void;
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

/** The Settings the game has today, or the new ones once a look is picked (card C4, lib/star/settings/look.ts). */
export default function SettingsScreen(p: Props) {
  const [look] = useState(settingsLook);
  const isTester = useIsTester();
  if (!look) return <TodaysSettings {...p} />;
  const saves = p.onCareers ? undefined : (
    <SaveSlotsPanel saves={p.saves} activeSlot={p.activeSlot} onSwitch={p.onSwitchSave} onStartNew={p.onStartNewInSlot} onDelete={p.onDeleteSave} glow="#a46d17"
      accountScope={p.moveSaves?.scope} currentCareer={p.career} onRestored={p.onRestoredSave} onSavesChanged={p.onSavesChanged} />
  );
  return (
    <SettingsInGame look={look} place="career" career={p.career} slot={p.activeSlot} scope={p.moveSaves?.scope} onBack={p.onBack} onMainMenu={p.onExitToTitle} onExit={p.onExitCareer}
      fullscreen={{ support: p.fullscreenSupport ?? "native", on: p.immersiveActive, onToggle: p.onToggleImmersive }} onCareers={p.onCareers} savesPanel={saves} onImported={p.moveSaves?.onImported}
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

function TodaysSettings({
  career, onBack, onExitToTitle, onSkip, onAddMoney, onAddCoins,
  onSetCaptain, onSetReputation, onSetFame, onMaxSkills, onUnlockTraining, onSetHappiness, onSwitchClub, devTeam,
  onSetPortrait, onOpenBarber, onSetLook3d, onWatchReplay, onSaveReplay, onDeleteSavedReplay,
  onRefreshPhotos, onOpenFaceEditor, onOpenFakeFaceEditor, saves, activeSlot, onSwitchSave, onStartNewInSlot, onDeleteSave, onCareers, moveSaves, onRestoredSave, onSavesChanged,
  immersiveActive, onToggleImmersive, fullscreenSupport = "native", onSetPenaltyRunup, onSetFreeKickRunup, onExitCareer, hud,
}: Props) {
  const { glow } = useClubTheme(career);

  // Developer tools sit in their own tab, shown only to testers and admins
  // (Harry, 8 Oct 2026, the hybrid Settings). Goal Replays inside stays
  // admin-only: it checks for itself.
  const isTester = useIsTester();
  const isAdmin = useIsAdmin();
  const [tab, setTab] = useState<"settings" | "updates" | "dev">("settings");
  const showDev = isTester && tab === "dev";
  // Settings → Updates: every New | Old update switch, for everyone (Leo, 14 Oct 2026).
  const showUpdates = tab === "updates";

  let rise = 0;
  const next = () => rise++;

  // ── Career & saves: only here, inside a career ──
  const careerAndSaves = (
    <>
      {/* Hidden until the photo revamp (Harry, 12 Oct 2026): photo faces are
          off (PHOTO_FACES, faceStyle.ts), so the Photo picker and the face
          editors are not shown. The code stays for the revamp. */}
      {PHOTO_FACES && <SetCard tone={glow}>
        <SetHead>Photo</SetHead>
        <SetNote>Change the photograph on your graphics, or take it back off.</SetNote>
        <div className="mt-2">
          <PortraitPicker
            value={career.player.portrait}
            onChange={onSetPortrait}
            club={career.player.club}
            number={career.squadNumber}
          />
        </div>
      </SetCard>}

      {onSetLook3d && (
        <SetCard tone={glow}>
          <SetHead>Your look</SetHead>
          <SetNote>How you look everywhere in the game.</SetNote>
          <YourLookPanel career={career} onChange={onSetLook3d} onBarber={onOpenBarber && (() => { openSettingsGroupNext("career"); onOpenBarber(); })} />
        </SetCard>
      )}

      {(onSetPenaltyRunup || onSetFreeKickRunup) && (
        <SetCard tone={glow}>
          <SetHead>Penalties and free kicks</SetHead>
          <SetNote>How you run up to the ball. Looks only — the kick is the same.</SetNote>
          {onSetPenaltyRunup && (
            <RunupPicker
              title="Penalty run-up"
              styles={ownedPenaltyRunups(career.ownedAnimations)}
              current={careerPenaltyRunup(career)}
              onPick={onSetPenaltyRunup}
            />
          )}
          {onSetFreeKickRunup && (
            <RunupPicker
              title="Free-kick run-up"
              styles={ownedFreeKickRunups(career.ownedAnimations)}
              current={careerFreeKickRunup(career)}
              onPick={onSetFreeKickRunup}
            />
          )}
        </SetCard>
      )}

      {PHOTO_FACES && <SetCard tone={glow}>
        <SetHead>Face editors</SetHead>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <PressButton variant="primary" size="none" onClick={onOpenFaceEditor} className="rounded-xl py-2 text-[11px] font-black">
            Real Photos →
          </PressButton>
          <PressButton variant="accent" accent="#d946ef" size="none" onClick={onOpenFakeFaceEditor} className="rounded-xl py-2 text-[11px] font-black text-white">
            Fake Faces →
          </PressButton>
        </div>
      </SetCard>}

      {/* with My careers picked (card D1) the saves have their own page, opened from the row at the top of Settings */}
      {!onCareers && (
      <SaveSlotsPanel
        saves={saves}
        activeSlot={activeSlot}
        onSwitch={onSwitchSave}
        onStartNew={onStartNewInSlot}
        onDelete={onDeleteSave}
        glow={glow}
        accountScope={moveSaves?.scope}
        currentCareer={career}
        onRestored={onRestoredSave}
        onSavesChanged={onSavesChanged}
      />
      )}
      {moveSaves && moveSavesShown() && <MoveSavesPanel scope={moveSaves.scope} onImported={moveSaves.onImported} glow={glow} />}

      {onExitCareer && (
        <div className="pt-2">
          <PressButton
            data-exit-career
            variant="danger"
            size="none"
            onClick={onExitCareer}
            className="w-full rounded-xl py-3 text-sm font-black"
          >
            Exit career — back to Knowitball
          </PressButton>
          <p className="mt-1.5 text-center text-[10px] font-semibold text-white">
            Your career stays saved. You come back to exactly this.
          </p>
        </div>
      )}
    </>
  );

  return (
    <Screen glow={glow} stadium className="max-w-md px-3 pb-10 pt-3">
      {hud && <div data-stuck-bar className="sticky top-0 z-30 -mx-3 -mt-3 mb-2" style={{ background: STUCK_BAR }}>{hud}</div>}
      <ScreenHeader
        title="Settings"
        kicker={career.player.club || undefined}
        kickerColor={tint(glow, 0.55)}
        onBack={onBack}
        right={onExitToTitle && (
          <PressButton variant="secondary" size="sm" onClick={onExitToTitle} className="normal-case tracking-normal">
            ⌂ Main menu
          </PressButton>
        )}
      />

      <RiseIn index={next()}>
        <SegTabs className="mb-1" value={tab} onChange={setTab}
          tabs={isTester
            ? ([["settings", "Settings"], ["updates", "Updates"], ["dev", "🛠 Dev"]] as const)
            : ([["settings", "Settings"], ["updates", "Updates"]] as const)} />
      </RiseIn>

      {showUpdates && <RiseIn index={next()}><UpdatesPanel glow={glow} /></RiseIn>}

      {!showDev && !showUpdates && (<>
        {/* the speed readout (lib/star/three3d/frameMeterPref.ts): testers only, off by default */}
        {isTester && <RiseIn index={next()}><SpeedReadoutRow /></RiseIn>}
        {onCareers && <RiseIn index={next()} className="mb-2">
        <PressButton data-my-careers variant="secondary" size="none" onClick={onCareers} className="flex min-h-[54px] w-full items-center justify-between rounded-xl px-4 text-[17px] font-black text-white">
          My careers <span aria-hidden>›</span>
        </PressButton>
        </RiseIn>}
        <RiseIn index={next()}>
          <SettingsTop glow={glow} fullscreen={{ support: fullscreenSupport, on: immersiveActive, onToggle: onToggleImmersive }} />
        </RiseIn>
        <RiseIn index={next()}>
          <SettingsGroups
            glow={glow}
            extra={[{ id: "career", title: onCareers ? "Career" : "Career & saves", sub: PHOTO_FACES ? "Photo, run-ups, face editors, saves, exit" : onCareers ? "Your look, run-ups, exit" : "Your look, run-ups, saves, exit", content: careerAndSaves }]}
          />
        </RiseIn>
        {/* A save a cheat has touched (lib/star/godMode.ts). Shown to everyone. */}
        {career.usedGodMode && (
          <RiseIn index={next()} className="mt-6">
            <p data-tester-save className="rounded-lg border px-3 py-2 text-[11px] font-bold text-white" style={{ borderColor: DEV, background: "rgba(245,158,11,.12)" }}>
              🧪 Tester save — developer tools have been used on this career.
            </p>
          </RiseIn>
        )}
      </>)}

      {/* ── DEVELOPER ── testers and admins only (Harry, 5 Oct 2026: "lock
          the doors", then tester access; 8 Oct 2026: its own tab). */}
      {showDev && <DevTools {...{ career, onSkip, onAddMoney, onAddCoins, onSetCaptain, onSetReputation, onSetFame, onMaxSkills, onUnlockTraining, onSetHappiness, onSwitchClub, devTeam, onWatchReplay, onSaveReplay, onDeleteSavedReplay, onRefreshPhotos }} />}
    </Screen>
  );
}

/** The developer tools: testers and admins only. In the Dev tab today, on Team tools in the new Settings. */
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

/** One set of run-ups (penalties, or free kicks): the ones you own, the equipped one lit. */
function RunupPicker<Id extends RunupId>({ title, styles, current, onPick }: {
  title: string;
  styles: RunupStyle<Id>[];
  current: Id;
  onPick: (id: Id) => void;
}) {
  return (
    <div className="mt-2.5">
      <div className="text-[10px] font-black uppercase tracking-[0.14em] text-white">{title}</div>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {styles.map((r) => {
          const on = current === r.id;
          return (
            <button
              key={r.id}
              onClick={() => onPick(r.id)}
              title={r.blurb}
              className={`kib-press rounded-lg px-2.5 py-1.5 text-[11px] font-black ${on ? "text-white" : "text-white/80"}`}
              style={on
                ? { background: "linear-gradient(180deg, #4ade80, #10b981 55%, #047857)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.45), 0 4px 12px -5px rgba(16,185,129,.8)" }
                : { background: "linear-gradient(180deg, rgba(255,255,255,.10), rgba(255,255,255,.03))", boxShadow: "inset 0 1px 0 rgba(255,255,255,.10), inset 0 0 0 1px rgba(255,255,255,.08)" }}
            >
              {on && "✓ "}{r.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Top of Settings, testers only (Harry, 13 Oct 2026): the 3D speed readout (fps, slowest frame,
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
