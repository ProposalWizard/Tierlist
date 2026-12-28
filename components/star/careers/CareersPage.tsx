"use client";

/**
 * MY CAREERS INSIDE THE GAME: the page with the real saves behind it (app/star-dev/page.tsx opens it from Load, from New
 * career with every place taken, and from Settings). Only used once lib/star/myCareers/look.ts names a look.
 */
import { useEffect, useRef, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import type { CareersLook } from "@/lib/star/myCareers/look";
import { guestAccountsOn, isGuestUser } from "@/lib/guest/config";
import { signInFromDevice, upgradeGuestWithGoogle } from "@/lib/guest/start";
import { deviceGuestHere } from "@/lib/guest/deviceGuest";
import { ANON_SCOPE } from "@/lib/star/storage";
import { GAME_PATH } from "@/lib/star/gamePath";
import { createClient } from "@/lib/supabase/client";
import TestCareerCard from "../TestCareerCard";
import MyCareers, { type MyCareersProps } from "./MyCareers";

export { ClashAtLoad } from "./MyCareers";

type Kept = "look" | "onRestored" | "onSignIn" | "ways" | "foot" | "startWith" | "guest";
export default function CareersPage({ onRestored, onPlay, onNew, onDelete, onClose, ...p }: Omit<MyCareersProps, Kept | "onPlay"> & {
  /** `opened`: the career is on screen already, only the menu has to go. */
  onPlay: (slot: number, opened: boolean) => void;
  look: CareersLook;
  /** app/star-dev/page.tsx handleRestoredSave: `closed` loads it properly, which decides its screen. */
  onRestored: (slot: number, career: CareerState, closed: boolean) => void;
}) {
  // a guest's career is kept with a guest account only this browser has: to the player that is "only on this phone"
  // (card C1: a guest who tapped Play now has no account at all; a guest account is the other kind)
  const [guest, setGuest] = useState(false);
  const [here] = useState(() => p.scope === ANON_SCOPE && deviceGuestHere());
  useEffect(() => {
    if (!guestAccountsOn()) return;
    void createClient().auth.getSession().then(({ data }) => setGuest(isGuestUser(data.session?.user))).catch(() => {});
  }, []);
  /** An earlier save was put in the place being played: opened properly when this page shuts. */
  const put = useRef<CareerState | null>(null);
  const settle = () => { const c = put.current; put.current = null; if (c) onRestored(p.activeSlot, c, true); return !!c; };
  return (
    <MyCareers {...p} guest={guest} onSignIn={here ? () => signInFromDevice(GAME_PATH, "careers") : guest ? () => upgradeGuestWithGoogle(GAME_PATH, "careers") : undefined}
      onRestored={(slot, career) => { if (slot === p.activeSlot) put.current = career; onRestored(slot, career, false); }}
      onDelete={(slot) => { if (slot === p.activeSlot) put.current = null; onDelete(slot); }}
      onNew={(slot) => { put.current = null; onNew(slot); }}
      onPlay={(slot) => { const opened = slot === p.activeSlot && settle(); put.current = null; onPlay(slot, opened); }}
      onClose={() => { settle(); onClose(); }}
      foot={<TestCareerCard activeSlot={p.activeSlot} onOpen={(slot) => onPlay(slot, false)} />} />
  );
}
