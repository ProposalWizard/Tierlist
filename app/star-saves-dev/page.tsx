"use client";

/**
 * SAVE MESSAGES — every message about saving, side by side, with made-up
 * careers. Most of them only show when something goes wrong (a full phone, no
 * signal, two devices), so this is the one place to read them all. The parts
 * are the game's own (components/star/SaveBar.tsx, SaveTimesLines.tsx,
 * MatchNotFinished.tsx, SaveWontOpen.tsx, SaveBackupsView.tsx). It only
 * writes made-up careers under its own name, never your saves.
 */
import { useCallback, useEffect, useState } from "react";
import { BroadcastPage, Panel } from "@/components/admin/broadcast/BroadcastPage";
import PageGuide from "@/components/admin/PageGuide";
import SaveBar from "@/components/star/SaveBar";
import SaveTimesLines from "@/components/star/SaveTimesLines";
import SaveSlotsPanel from "@/components/star/SaveSlotsPanel";
import { AppBackupView } from "@/components/app/AppBackupCard";
import { SetCard } from "@/components/star/settingsKit";
import MatchNotFinished from "@/components/star/MatchNotFinished";
import { correctedWords, failureWords, otherDeviceWords, twoVersionsWords, type BarWords } from "@/lib/star/saveBarWords";
import type { SaveFailure, SaveTimes } from "@/lib/star/storage";
import { ANON_SCOPE, listSaveSlots, saveCareer, slotScope } from "@/lib/star/storage";
import { makeInitialCareer } from "@/lib/star/careerFlow";
import { nextFixtureFor } from "@/lib/star/competitions";
import { PREMIER_LEAGUE_CLUBS } from "@/lib/star/clubs";
import type { AccountBackups } from "@/lib/star/accountBackups";
import type { CareerState, StarPlayer } from "@/lib/star/types";

// Under the signed-out name on purpose: storage.ts never sends such a save online,
// so a made-up career here can never reach the account of whoever opens the page.
const SCOPE = `${ANON_SCOPE}#test-page`;
const fail = (reason: SaveFailure["reason"], signedIn: boolean, onlineToo = false, message = ""): SaveFailure => ({ id: 1, reason, signedIn, onlineToo, message });
const TAKEN = "Not saved online: this slot holds a different career (Sam Hale, Season 2) from another device. Open Settings → Saves.";
const BARS: { when: string; words: BarWords; buttons: string[] }[] = [
  { when: "The phone is full, online works", words: failureWords(fail("quota", true), "phone"), buttons: ["OK"] },
  { when: "The phone is full and there is no signal", words: failureWords(fail("quota", true, true), "phone"), buttons: ["OK"] },
  { when: "The phone is full, signed out", words: failureWords(fail("quota", false), "phone"), buttons: ["OK"] },
  { when: "No signal", words: failureWords(fail("cloud", true), "phone"), buttons: ["OK"] },
  { when: "Another career is online in this slot", words: failureWords(fail("slot-taken", true, false, TAKEN), "phone"), buttons: ["OK"] },
  { when: "Open on your phone too", words: otherDeviceWords({ device: "phone", minutesAgo: 2 }), buttons: ["Carry on here"] },
  { when: "Both devices moved on, in a match", words: twoVersionsWords(true), buttons: ["Choose now", "After this match"] },
  { when: "Both devices moved on, anywhere else", words: twoVersionsWords(false), buttons: ["Choose now", "Later"] },
  { when: "The server put an edited save back (off today)", words: correctedWords(["money"], 50_000), buttons: ["OK", "That's wrong"] },
];
const MIN = 60_000;
const LINES: { when: string; read: (now: number) => SaveTimes }[] = [
  { when: "All safe", read: (n) => ({ device: n, online: { state: "safe", at: n - 2 * MIN } }) },
  { when: "Just played", read: (n) => ({ device: n, online: { state: "sending", at: n - 2 * MIN } }) },
  { when: "Online is behind", read: (n) => ({ device: n, online: { state: "behind", at: n - 3 * 60 * MIN } }) },
  { when: "Signed out", read: (n) => ({ device: n, online: null }) },
];

function made(name: string, season: number): CareerState {
  const c = makeInitialCareer({ firstName: name, lastName: "Test", age: 17 + season, position: "ST", club: "Arsenal", nationality: "England", startYear: 2026, skinTone: "light", clubBadge: null } as unknown as StarPlayer, [...PREMIER_LEAGUE_CLUBS]);
  return { ...c, season };
}

export default function SaveMessagesPage() {
  const [career, setCareer] = useState<CareerState | null>(null);
  const [left, setLeft] = useState(0);
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState("");

  useEffect(() => {
    const c = made("Alex", 3);
    saveCareer(c, SCOPE);
    // Save 2: something is there and it will not open.
    try { localStorage.setItem(`star-career-v2::${slotScope(SCOPE, 2)}`, "{\"version\":2,\"player\":{\"firstName\":\"Old\",\"lastName\":\"Save\"}"); } catch { /* full */ }
    setCareer(c);
    return () => {
      // By hand, not clearCareer: only this page's own names go.
      try { Object.keys(localStorage).filter((k) => k.endsWith(`::${SCOPE}`) || k.includes(`::${SCOPE}#`)).forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
    };
  }, []);

  const fetchAccount = useCallback(async (): Promise<AccountBackups> => {
    const now = Date.now();
    const row = (id: string, season: number, week: number, goals: number, at: number, why: string) => ({ id, slot: 1, at, why, firstName: "Alex", lastName: "Test", startYear: 2026, club: "Arsenal", signed: true, season, week, age: 17 + season, goals });
    return { on: true, backups: [row("h-1", 2, 30, 14, now - 60 * MIN, "kept the online copy"), row("h-2", 2, 11, 5, now - 26 * 60 * MIN, "an older copy was saved here")] };
  }, []);

  const next = career ? nextFixtureFor(career) : null;
  const leaveMatch = () => {
    if (!career || !next) return;
    try {
      localStorage.setItem(`star-match-left-v1::${SCOPE}`, JSON.stringify({ season: career.season, week: next.week, opponent: next.opponent, competition: next.competition ?? "", home: next.home, us: career.player.club, minute: 53, at: Date.now() }));
    } catch { return; }
    setLeft((n) => n + 1);
  };

  return (
    <BroadcastPage title="Save messages" sub="Every message about saving, with made-up careers." width={420}>
      <div className="star-root" style={{ display: "grid", gap: 12 }}>
        <Panel title="The bars at the top of the screen">
          <div style={{ display: "grid", gap: 14 }}>
            {BARS.map((b, i) => (
              <div key={i}>
                <p className="mb-1 text-[12px] font-black text-white">{b.when}</p>
                <SaveBar words={b.words} testid={`bar-${i}`} buttons={b.buttons.map((label, n) => ({ label, main: n === 0, onClick: () => {} }))} />
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="You refreshed during a match">
          <button data-leave-match onClick={leaveMatch} className="kib-press min-h-[44px] w-full rounded-xl bg-white/10 text-[14px] font-black text-white">Show it</button>
          {note && <p className="mt-2 text-[12px] font-bold text-white">{note}</p>}
          {left > 0 && career && next && <MatchNotFinished key={left} scope={SCOPE} career={career} next={next} onKickOff={() => setNote("In the game this goes to the match.")} />}
        </Panel>

        <Panel title="When it was last saved">
          {career && LINES.map((l) => (
            <div key={l.when} className="mb-3">
              <p className="text-[12px] font-black text-white">{l.when}</p>
              <SaveTimesLines accountScope={SCOPE} slot={1} career={career} read={() => l.read(Date.now())} />
            </div>
          ))}
        </Panel>

        <Panel title="The Saves list: a save that won't open, and backups with the account">
          {career && (
            <SaveSlotsPanel key={version} saves={listSaveSlots(SCOPE)} activeSlot={1} accountScope={SCOPE} currentCareer={career}
              fetchOnline={async () => ({ check: "ok", slots: [] })} fetchAccount={fetchAccount}
              onSwitch={() => {}} onStartNew={() => {}} onDelete={() => {}} onSavesChanged={() => setVersion((v) => v + 1)} />
          )}
        </Panel>

        <Panel title="The phone app's sign-in card (off: not in any app yet)">
          <SetCard tone="#3b82f6">
            <AppBackupView account={null} onSignIn={() => {}} onSignOut={() => {}} />
            <AppBackupView account={{ id: "x", email: "alex@example.com" }} onSignIn={() => {}} onSignOut={() => {}} />
            <AppBackupView account={{ id: "x", email: null, expired: true }} onSignIn={() => {}} onSignOut={() => {}} />
          </SetCard>
        </Panel>
      </div>
      <PageGuide page="/star-saves-dev" corner="bottom-left" />
    </BroadcastPage>
  );
}
