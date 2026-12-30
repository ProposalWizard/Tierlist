"use client";
import { useState } from "react";
import type React from "react";
import { useSfxOn, setSfxOn, sfx } from "@/lib/star/sfx";
import { musicInGame, useGameMusicOn, setGameMusicOn } from "@/lib/star/gameMusic";
import { useVibrationOn, setVibrationOn } from "@/lib/star/tapFeel";
import { getSkipLineup, setSkipLineup } from "@/lib/star/lineupPrefs";
import { LOOK_ROWS, changedFromDefault, setLookRow, useLook, type LookRowId } from "@/lib/star/lookRows";
import { SegTabs } from "./screenKit";
import { setTransitionsOn, useTransitionsOn } from "@/lib/star/transitions/flag";
import { livingWorldHere } from "@/lib/star/life/flag";
import { setSimpleMode, useSimpleMode } from "@/lib/star/life/simpleMode";
import { SetCard, SetNote, SetToggle } from "./settingsKit";
import Quality3dRow from "./Quality3dRow";
import { useIsAdmin } from "@/lib/useIsAdmin";

/**
 * Two pieces of the Settings before card C4 that other screens still use: the phone's Settings app (PhoneApps.tsx) and the
 * New | Old rows on Team tools (UpdatesPanel.tsx). Settings itself is components/star/settings/.
 */

/** The Settings app on the 3D phone: the switches used most (and, for the team, the test switch). */
export function QuickSwitches({ glow }: { glow: string }) {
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
