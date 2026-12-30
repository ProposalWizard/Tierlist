"use client";
import { useCamZoom, setCamZoom, useCamHeightTest, setCamHeightTest, ZOOM_HOME, ZOOM_MIN, ZOOM_MAX, HEIGHT_TEST_MIN, HEIGHT_TEST_MAX } from "@/lib/star/style3d/camZoom";
import { useEffect, useRef, useState } from "react";
import type React from "react";
import { useSfxOn, setSfxOn, sfx } from "@/lib/star/sfx";
import { musicInGame, useGameMusicOn, setGameMusicOn } from "@/lib/star/gameMusic";
import { useVibrationOn, setVibrationOn } from "@/lib/star/tapFeel";
import { getSkipLineup, setSkipLineup } from "@/lib/star/lineupPrefs";
import { loadFaceStyle, saveFaceStyle, type FaceStyle } from "@/lib/star/faceStyle";
import { useMatchView3d, setMatchView3d } from "@/lib/star/matchView3d";
import { LOOK_ROWS, changedFromDefault, setLookRow, useLook, type LookRowId } from "@/lib/star/lookRows";
import type { FullscreenSupport } from "./ImmersiveToggle";
import { SegTabs } from "./screenKit";
import { setTransitionsOn, useTransitionsOn } from "@/lib/star/transitions/flag";
import { livingWorldHere } from "@/lib/star/life/flag";
import { setSimpleMode, useSimpleMode } from "@/lib/star/life/simpleMode";
import { OPENINGS } from "@/lib/star/loading/openings";
import { SetCard, SetNote, SetSection, SetToggle } from "./settingsKit";
import Quality3dRow from "./Quality3dRow";
import { setAfterPassMode, useAfterPassMode } from "@/lib/star/afterPass";
import LiveChancesSettings from "./LiveChancesSettings";
import { useIsAdmin } from "@/lib/useIsAdmin";
import DataCredits, { DATA_CREDIT_SOURCES } from "./DataCredits";
import OpeningPicker from "./OpeningPicker";
import DiscordButton from "@/components/DiscordButton";
import ReportProblem from "./ReportProblem";
import type { CareerState } from "@/lib/star/types";

/**
 * THE SETTINGS THAT BELONG TO THIS DEVICE, NOT TO A SAVE.
 *
 * Shared by the in-career Settings (SettingsScreen.tsx) and the title
 * screen's own Settings page (GlobalSettingsScreen.tsx) — Harry, 2 Oct 2026,
 * v0.25 point 2: the title's Settings shows "only settings that affect the
 * whole game". Every switch here is stored on this phone only.
 */

/** Full screen, shaped by what this device can actually do. */
export function FullScreenRow({ support, on, onToggle, last = false }: {
  support: FullscreenSupport;
  on: boolean;
  onToggle: () => void;
  last?: boolean;
}) {
  const [tipOpen, setTipOpen] = useState(false);
  const rule = last ? "" : "border-b border-white/10";

  if (support === "standalone") {
    return (
      <div className={`flex items-center justify-between gap-3 py-2.5 ${rule}`}>
        <span className="text-[14px] font-bold leading-tight text-white">Full screen</span>
        <span className="text-[12px] font-black text-emerald-300">On ✓</span>
      </div>
    );
  }

  if (support === "ios") {
    return (
      <div className={`py-2.5 ${rule}`} data-tour="fullscreen">
        <button
          onClick={() => setTipOpen(o => !o)}
          aria-expanded={tipOpen}
          className="kib-press flex w-full items-center justify-between gap-3 text-left"
        >
          <span className="text-[14px] font-bold leading-tight text-white">Full screen</span>
          <span className="rounded-md bg-white/10 px-2 py-1 text-[11px] font-black text-white">{tipOpen ? "Hide" : "How?"}</span>
        </button>
        {tipOpen && <HomeScreenTip />}
      </div>
    );
  }

  return (
    <div data-fs-toggle data-tour="fullscreen">
      <SetToggle label="Full screen" on={on} onClick={onToggle} last={last} />
    </div>
  );
}

/** iPhone: Share → Add to Home Screen → open from the icon. */
function HomeScreenTip() {
  return (
    <div className="mt-2 rounded-lg bg-black/30 p-2.5">
      {/* Safari and the Home Screen app have separate storage on an iPhone
          (Harry, 3 Oct 2026: the app opened with all three saves "gone").
          Since 28 Nov 2026 every slot lives with the account, so signing in
          there brings them all (card D9). */}
      <p className="mb-2 rounded-md bg-amber-400/15 px-2 py-1.5 text-[12px] font-bold leading-snug text-amber-100" style={{ boxShadow: "inset 0 0 0 1px rgba(251,191,36,.45)" }}>
        Sign in with the same account in the Home Screen app, and all your saves are there too.
      </p>
      <ol className="space-y-1.5 text-[12px] font-bold leading-snug text-white">
        <li className="flex items-center gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white/15" aria-hidden>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12M7 8l5-5 5 5" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
            </svg>
          </span>
          Tap Share in Safari
        </li>
        <li className="flex items-center gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white/15 text-[15px] font-black" aria-hidden>+</span>
          Add to Home Screen
        </li>
        <li className="flex items-center gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-emerald-500 text-[13px]" aria-hidden>⚽</span>
          Open the game from that icon
        </li>
      </ol>
      <SetNote dim className="mt-2 text-[10px]">iPhone browsers can&apos;t hide their bars. From the Home Screen the game has none.</SetNote>
    </div>
  );
}


// ── SETTINGS (Harry, 8 Oct 2026; trimmed 12 Oct 2026) ──────────────────
//
//   Quick     full screen, sound, 3D quality, skip the line-up.
//   Groups    folded: Match, 3D match camera, Screens, then the screen's own
//             (Career & saves, or Saves on the title). One open at a time.
// 12 Oct 2026: every settled look lost its row ("decide things and be done
// with it"), and the Version picker (Classic | Standard) went with the cut-
// scene rows ("the new cut scenes will be staying"). See CLAUDE.md →
// "Decided, no toggle".

/** The first screen's switches: full screen, sound, 3D quality, skip the line-up (and, for the team, the test switches). */
export function QuickSwitches({ glow, fullscreen }: {
  glow: string;
  /** Absent (the 3D phone's Settings app): no full-screen row. */
  fullscreen?: { support: FullscreenSupport; on: boolean; onToggle: () => void };
}) {
  const sfxNow = useSfxOn();
  const musicNow = useGameMusicOn();
  const vibrationNow = useVibrationOn();
  const transitionsNow = useTransitionsOn();
  const simpleNow = useSimpleMode();
  // Card E4: the test switch (Transition clips) is for the team only.
  const isAdmin = useIsAdmin();
  const simpleShown = livingWorldHere();
  const [skipLineup, setSkipLineupState] = useState(() => getSkipLineup());
  const flipSkipLineup = () => { const next = !skipLineup; setSkipLineupState(next); setSkipLineup(next); };
  return (
    <SetCard tone={glow} className="px-3 py-1">
      {fullscreen && <FullScreenRow support={fullscreen.support} on={fullscreen.on} onToggle={fullscreen.onToggle} />}
      <SetToggle label="Sound effects" on={sfxNow} onClick={() => { const on = !sfxNow; setSfxOn(on); if (on) sfx("ui-confirm"); }} />
      {/* Mikey, 21 Oct 2026: off by default; music for the home screens, matches and results (lib/star/gameMusic.ts). Not shown while the music is out of the game. */}
      {musicInGame() && <SetToggle label="Game music" on={musicNow} onClick={() => setGameMusicOn(!musicNow)} />}
      {/* 19 Nov 2026: the light tick on every tap (app) and the match's buzz. On by default. */}
      <SetToggle label="Vibration" on={vibrationNow} onClick={() => setVibrationOn(!vibrationNow)} />
      <div className="border-b border-white/10 py-2.5"><Quality3dRow /></div>
      <SetToggle label="Skip the line-up" on={skipLineup} onClick={flipSkipLineup} last={!simpleShown && !isAdmin} />
      {/* Harry, 24 Dec 2026: "a simple mode toggle". Only in a career that has stories and random events, so it is never a dead switch. */}
      {simpleShown && (
        <div data-simple-mode className={isAdmin ? "border-b border-white/10" : ""}>
          <SetToggle label="Simple mode: just the football" on={simpleNow} onClick={() => setSimpleMode(!simpleNow)} last />
          <SetNote dim className="-mt-1 pb-2.5">{simpleNow ? "Nothing happens between matches. Any story you were in waits for you." : "Off: people ring, people knock, things happen between matches."}</SetNote>
        </div>
      )}
      {/* Harry, 28 Nov 2026: tiny cut scenes between 3D places (lib/star/transitions). Off until he has seen them pass. */}
      {isAdmin && <SetToggle label="Transition clips" on={transitionsNow} onClick={() => setTransitionsOn(!transitionsNow)} last />}
    </SetCard>
  );
}

/** One New | Old row. A dot marks a row you changed by hand. */
export function LookRow({ id, tabs, note, look }: {
  id: LookRowId;
  tabs: readonly (readonly [string, string])[];
  note?: React.ReactNode;
  look: Record<LookRowId, string>;
}) {
  const changed = changedFromDefault(id, look);
  return (
    <div className="border-b border-white/10 py-2 last:border-b-0" data-look-row={id}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5 text-[14px] font-bold leading-tight text-white">
          {changed && <span aria-label="changed by you" className="h-2 w-2 shrink-0 rounded-full bg-amber-300" />}
          {LOOK_ROWS[id].label}
        </span>
        <SegTabs className="w-[150px] shrink-0" value={look[id]} onChange={(v) => setLookRow(id, v)} tabs={tabs} />
      </div>
      {note && <SetNote dim className="mt-1 text-[10px]">{note}</SetNote>}
    </div>
  );
}

export const NEW_OLD = [["new", "New"], ["old", "Old"]] as const;

/** A preference row with its own tabs (not part of any version). */
function PrefRow({ label, children, note }: { label: string; children: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div className="border-b border-white/10 py-2 last:border-b-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[14px] font-bold leading-tight text-white">{label}</span>
        {children}
      </div>
      {note && <SetNote dim className="mt-1 text-[10px]">{note}</SetNote>}
    </div>
  );
}

/** Match: 2D or 3D, names above heads, what you do after a pass. (Keepers: decided New, no row — Harry, card M36.) */
function MatchGroup() {
  const isAdmin = useIsAdmin();
  const view3d = useMatchView3d();
  const [faceStyle, setFaceStyle] = useState<FaceStyle>(loadFaceStyle);
  const flipNames = () => {
    const next = { ...faceStyle, namesEnabled: !faceStyle.namesEnabled };
    setFaceStyle(next);
    saveFaceStyle(next);
  };
  return (
    <>
      {/* Every New | Old update switch lives in Settings → Updates (Leo, 14 Oct 2026). */}
      <PrefRow label="Match view 3D" note="On: your match drawn in 3D, in a full stadium. The football is the same; only the picture changes.">
        <SegTabs className="w-[150px] shrink-0" value={view3d} onChange={(v) => setMatchView3d(v)} tabs={[["on", "On"], ["off", "Off"]] as const} />
      </PrefRow>
      <SetToggle label="Player names" on={faceStyle.namesEnabled} onClick={flipNames} />
      <AfterPassRow last={!isAdmin} />
      {/* Live chances (Leo, 30 Oct 2026): admins, while it is being tried. Also in Settings → Updates. */}
      {isAdmin && <LiveChancesSettings />}
    </>
  );
}

/** "After you pass: Auto run | Joystick" (Harry, 14 Oct 2026; out of "Harry changes" and into Match, card E4). */
function AfterPassRow({ last }: { last: boolean }) {
  const m = useAfterPassMode();
  return (
    <div className={`py-2 ${last ? "" : "border-b border-white/10"}`} data-after-pass-row>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[14px] font-bold leading-tight text-white">After you pass</span>
        <SegTabs className="w-[170px] shrink-0" value={m} onChange={setAfterPassMode} tabs={[["auto", "Auto run"], ["stick", "Joystick"]] as const} />
      </div>
      <SetNote dim className="mt-1 text-[10px]">
        You keep running after a pass. Auto run: you find space on your own (W A S D and Shift on a computer). Joystick: you steer with your thumb.
      </SetNote>
    </div>
  );
}

/** The 3D match camera: how far off and how high, for every player (Harry, 28 Dec 2026: "changeable"). (Cut scenes: decided New, no row.) */
function World3dGroup() {
  const zoom = useCamZoom();
  const camH = useCamHeightTest();
  const moved = Math.abs(zoom - ZOOM_HOME) > 0.01 || camH !== 0;
  return (
    <>
      <PrefRow label="Camera distance" note="Left is closer, right is further out. In a match on a phone you can also pinch with two fingers. All the way out shows the whole chance.">
        <input type="range" min={ZOOM_MIN} max={ZOOM_MAX} step={0.05} value={zoom} onChange={(e) => setCamZoom(Number(e.target.value))} className="w-[150px] shrink-0 accent-amber-400" aria-label="Camera distance" data-cam-zoom />
      </PrefRow>
      <PrefRow label="Camera height" note="Left is lower, right looks down from higher up.">
        <input type="range" min={HEIGHT_TEST_MIN} max={HEIGHT_TEST_MAX} step={1} value={camH} onChange={(e) => setCamHeightTest(Number(e.target.value))} className="w-[150px] shrink-0 accent-amber-400" aria-label="Camera height" data-cam-height-test />
      </PrefRow>
      {moved && <PrefRow label="Back to normal" note="The camera as the game sets it.">
        <button type="button" onClick={() => { setCamZoom(ZOOM_HOME); setCamHeightTest(0); }} className="shrink-0 min-h-[44px] rounded-lg bg-white/10 px-4 text-sm font-bold text-white" data-cam-reset>Reset camera</button>
      </PrefRow>}
    </>
  );
}

/** Screens: Old UI or New UI, and the New UI's look (Glass or Pitch). */
function ScreensGroup() {
  const look = useLook();
  return (
    <>
      <LookRow id="ui" look={look} tabs={NEW_OLD} note="Old: the game as it was before v0.23, kept as a backup. Same save." />
      {look.ui === "new" && (
        <LookRow id="skin" look={look} tabs={UI_SKINS} note="Glass: the stadium behind every screen, frosted cards. Pitch: the green stripes. Same screens, same save." />
      )}
    </>
  );
}

const UI_SKINS = [["glass", "Glass"], ["pitch", "Pitch"]] as const;

export interface ExtraGroup {
  id: string;
  title: string;
  sub: string;
  count?: number;
  /** Rendered under the open header, outside a card (it brings its own). */
  content: React.ReactNode;
}

/** The group to have open the next time Settings is drawn: back from the barber lands on Your look, not at the top (card F7). */
let openNext: string | null = null;
export function openSettingsGroupNext(id: string) { openNext = id; }

/**
 * The folded groups. One open at a time; opening one scrolls it to the top.
 * `inMatch`: the ⚙ sheet over a match shows only what matters mid-game (the
 * Match group, open), never the cut scenes, the UI or the career's own things.
 */
export function SettingsGroups({ glow, extra = [], inMatch = false }: { glow: string; extra?: ExtraGroup[]; inMatch?: boolean }) {
  const [open, setOpen] = useState<string | null>(() => (inMatch ? null : openNext));
  useEffect(() => { if (!inMatch) openNext = null; }, [inMatch]);
  const refs = useRef<Record<string, HTMLDivElement | null>>({});
  useEffect(() => {
    if (open) refs.current[open]?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [open]);
  if (inMatch) {
    return (
      <SetCard tone={glow} className="px-3 pb-1" data-group="match">
        <MatchGroup />
      </SetCard>
    );
  }
  const groups: (ExtraGroup & { card?: boolean })[] = [
    { id: "match", title: "Match", sub: "2D or 3D, names, after you pass", count: 3, content: <MatchGroup />, card: true },
    { id: "world", title: "3D match camera", sub: "Distance and height", count: 2, content: <World3dGroup />, card: true },
    { id: "screens", title: "Screens", sub: "Old UI or New UI", count: 1, content: <ScreensGroup />, card: true },
    // card B2: the opening you unlocked, and how to unlock the rest
    { id: "opening", title: "Opening", sub: "What plays when you open the game", count: OPENINGS.length, content: <OpeningPicker />, card: true },
    ...extra,
    // Harry, 20 Oct 2026: the free data's credit lines live in Settings (components/star/DataCredits.tsx).
    { id: "credits", title: "Data credits", sub: "Where the real football data comes from", count: DATA_CREDIT_SOURCES, content: <DataCredits />, card: true },
  ];
  return (
    <>
      <SetSection>More</SetSection>
      <div className="space-y-2">
        {groups.map((g) => {
          const isOpen = open === g.id;
          return (
            <div key={g.id} ref={(el) => { refs.current[g.id] = el; }} style={{ scrollMarginTop: 112 }} data-group={g.id}>
              <SetCard tone={glow} className="p-0">
                <button
                  onClick={() => setOpen(isOpen ? null : g.id)}
                  aria-expanded={isOpen}
                  className="kib-press flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left"
                >
                  <span className="min-w-0">
                    <span className="block text-[16px] font-black leading-tight text-white">{g.title}</span>
                    <span className="block truncate text-[11px] font-semibold text-white/85">{g.sub}</span>
                  </span>
                  <span className="shrink-0 text-[12px] font-black text-emerald-300">
                    {g.count ? `${g.count} ` : ""}{isOpen ? "▾" : "▸"}
                  </span>
                </button>
                {isOpen && g.card && <div className="border-t border-white/10 px-3 pb-1">{g.content}</div>}
              </SetCard>
              {isOpen && !g.card && <div className="mt-2 space-y-2">{g.content}</div>}
            </div>
          );
        })}
      </div>
    </>
  );
}

/** The quick switches: the first screen of both Settings pages. */
export function SettingsTop({ glow, fullscreen, report }: {
  glow: string;
  /** The career a "Report a problem" is about (X37). */
  report?: { career?: CareerState | null; slot?: number };
  fullscreen: { support: FullscreenSupport; on: boolean; onToggle: () => void };
}) {
  return (
    <>
      <SetSection className="mb-1.5 mt-1">Quick</SetSection>
      <QuickSwitches glow={glow} fullscreen={fullscreen} />
      {/* Leo, 19 Nov 2026: the community link (draws nothing until lib/discord.ts has an invite). */}
      <DiscordButton from="game-settings" sub="Report bugs, suggest features, see updates first" className="mt-2 w-full justify-center" />
      <ReportProblem {...report} />
    </>
  );
}

