"use client";

/**
 * AccountRewards (card C1): writes down the Knowitball XP a career has earned (lib/guest/xpBank.ts) for whoever is
 * playing, and for a signed-in player sends it and counts the day's login (lib/guest/dailyLogin.ts). It draws one
 * small golden line on Home when something was paid. No signal, or nothing new: nothing at all.
 */
import { useEffect, useState } from "react";
import { ANON_SCOPE } from "@/lib/star/storage";
import { noteCareerXp, sendXpBank } from "@/lib/guest/xpBank";
import { dailyLogin } from "@/lib/guest/dailyLogin";
import type { CareerState } from "@/lib/star/types";
import { pitchFont } from "@/components/star/ui/pitchFont";
import "./guestSave.css";

const SHOW_MS = 4200;

export function XpLine({ xp, streak }: { xp: number; streak?: number }) {
  return (
    <div className={`gs-toast ${pitchFont.variable}`} role="status" data-xp-line>
      <i className="gs-xp" aria-hidden>XP</i><b>+{xp} Knowitball XP</b>{!!streak && <span>{streak === 1 ? "Today's login" : `${streak} days in a row`}</span>}
    </div>
  );
}

export default function AccountRewards({ career, scope, testCareer, home }: { career: CareerState | null; scope: string; testCareer: boolean; home: boolean }) {
  const [paid, setPaid] = useState<{ xp: number; streak?: number } | null>(null);
  const seasons = career?.seasonHistory?.length ?? 0, retired = !!career?.retired, account = scope !== ANON_SCOPE;
  useEffect(() => {
    if (!career || testCareer) return;
    noteCareerXp(scope, career);
    if (!account) return;
    let live = true;
    void (async () => {
      const day = await dailyLogin(scope);
      const xp = (day?.xp ?? 0) + (await sendXpBank(scope));
      if (live && xp > 0) setPaid({ xp, streak: day?.streak });
    })();
    return () => { live = false; };
    // once per career opened, and again when a season ends or it retires
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, account, testCareer, !career, seasons, retired]);
  useEffect(() => {
    if (!paid || !home) return;
    const t = window.setTimeout(() => setPaid(null), SHOW_MS);
    return () => clearTimeout(t);
  }, [paid, home]);
  return paid && home ? <XpLine xp={paid.xp} streak={paid.streak} /> : null;
}
