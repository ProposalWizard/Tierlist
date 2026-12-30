"use client";

/**
 * AfterSignIn: what a guest sees on the main menu the moment they are signed in (card C1, lib/guest/bringIn.ts).
 *  - "Career saved": his name, and what came with it (cans, Knowitball XP). Carry on goes straight back in.
 *  - Every save full: "Pick a save to put away". The one picked is copied first, and can be brought back; the career they were
 *    playing takes its place. Not now leaves everything as it is: the main menu keeps a line to come back to it.
 */
import { useEffect, useState } from "react";
import { useIntroGate } from "@/lib/star/loading/introGate";
import { lazyScreen } from "@/lib/star/lazyScreen";
import { fetchOnlineSlots, listSaveSlots, type SaveSlotSummary } from "@/lib/star/storage";
import { mergeSaveCards } from "@/lib/star/onlineSlots";
import { bringInOver, guestCareersWaiting, type BroughtIn } from "@/lib/guest/bringIn";
import { track } from "@/lib/guest/start";
import { BackArrow } from "@/components/star/settings/kit";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { GoldButton } from "@/components/star/careers/SaveMessage";
import { GroundBack, useWide } from "@/components/star/careers/pictures";
import { careerPlace } from "@/lib/star/myCareers/cards";
import type { CareerState } from "@/lib/star/types";
import { GoldenCard, Reward } from "./GuestSavePrompt";

const ReplaceSaves = lazyScreen(() => import("@/components/star/menu/ReplaceSaves"));

export function CareerSavedCard({ name, career, cans, xp, onCarryOn, onMenu }: { name: string; career?: CareerState | null; cans: number; xp: number; onCarryOn: () => void; onMenu: () => void }) {
  return (
    <GoldenCard id="saved" career={career} title="Career saved">
      <p className="gs-line">{name} is safe online. Play on any device.</p>
      {cans > 0 && <Reward kind="cans">+{cans} energy cans</Reward>}
      {xp > 0 && <Reward kind="xp">+{xp} Knowitball XP</Reward>}
      <GoldButton id="carry-on" onClick={onCarryOn}>Carry on</GoldButton>
      <button type="button" className="kst-quiet" onClick={onMenu}>Main menu</button>
    </GoldenCard>
  );
}

/** The saves as this account has them: what is on this device, and what is only online. */
export function usedSaves(local: SaveSlotSummary[], online: Awaited<ReturnType<typeof fetchOnlineSlots>>): SaveSlotSummary[] {
  return mergeSaveCards(local, online.check === "ok" ? online.slots : null, online.check === "ok" ? "ok" : "failed")
    .flatMap((c) => (c.local && !c.local.empty ? [c.local] : c.online ? [{
      slot: c.slot, empty: false, wontOpen: c.online.wontOpen, playerName: c.online.playerName, club: c.online.club, season: c.online.season, signed: c.online.signed, retired: c.online.retired,
    }] : []));
}

export function SavesFull({ userId, career, activeSlot, before, onBrought, onLater }: {
  userId: string;
  career?: CareerState | null;
  activeSlot: number;
  /** The career on screen may be the one put away: its waiting upload is dropped first. */
  before: () => void;
  onBrought: (r: BroughtIn) => void;
  onLater: () => void;
}) {
  const [saves, setSaves] = useState<SaveSlotSummary[]>(() => listSaveSlots(userId).filter((s) => !s.empty));
  const wide = useWide();
  const [who] = useState(() => guestCareersWaiting(userId).first);
  useEffect(() => {
    let live = true;
    void fetchOnlineSlots().then((o) => { if (live) setSaves(usedSaves(listSaveSlots(userId), o)); });
    return () => { live = false; };
  }, [userId]);
  if (!who) return null;
  return (
    <div className={`mm-root yc-root gs-full ${pitchFont.variable}`} data-wide={wide ? "" : undefined} role="dialog" aria-modal aria-label="Your saves are full">
      <GroundBack p={career ? careerPlace(activeSlot, career) : null} wide={wide} />
      <header className="kst-bar">
        <button type="button" className="yc-back" onClick={onLater} aria-label="Not now"><BackArrow /></button>
        <h1 className="mm-display">Your saves are full</h1>
      </header>
      <div className="yc-list"><div className="yc-rows">
        <ReplaceSaves
          saves={saves}
          activeSlot={activeSlot}
          note={<><b>{who.playerName}</b>{who.signed ? `, ${who.club}, season ${who.season},` : ""} needs a place. Pick a career to put away. You can bring it back for 30 days.</>}
          button="Put away"
          onReplace={async (slot) => {
            before();
            const r = await bringInOver(userId, slot);
            if (r) onBrought(r);
            return !!r;
          }}
        />
      </div></div>
    </div>
  );
}

export default function AfterSignIn({ userId, career, result, activeSlot, asking, before, onCarryOn, onBrought, onClose }: {
  userId: string;
  /** The career on the menu: who the cards show. */
  career?: CareerState | null;
  result: BroughtIn | null;
  activeSlot: number;
  /** The menu's "is waiting" line was tapped. */
  asking: boolean;
  before: () => void;
  onCarryOn: () => void;
  onBrought: (r: BroughtIn) => void;
  onClose: () => void;
}) {
  const shown = useIntroGate();
  const moved = result?.moved.length ?? 0, waiting = result?.waiting ?? 0;
  const [cardDone, setCardDone] = useState(false);
  useEffect(() => { setCardDone(false); if (moved || waiting) track("guest_careers_moved", { moved, waiting }); }, [result, moved, waiting]);
  if (!shown) return null;
  if (result && moved > 0 && !cardDone) {
    const next = () => (waiting ? setCardDone(true) : onClose());
    return <CareerSavedCard name={result.name ?? "Your player"} career={career && `${career.player.firstName} ${career.player.lastName}` === result.name ? career : null} cans={result.cans} xp={result.xp} onCarryOn={() => { if (waiting) setCardDone(true); else { onClose(); onCarryOn(); } }} onMenu={next} />;
  }
  if (asking || waiting > 0) return <SavesFull key={waiting} userId={userId} career={career} activeSlot={activeSlot} before={before} onBrought={onBrought} onLater={onClose} />;
  return null;
}
