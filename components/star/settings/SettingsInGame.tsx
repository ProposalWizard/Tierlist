"use client";

/**
 * THE NEW SETTINGS WITH THE REAL GAME BEHIND THEM: who is signed in, whether this career is saved, signing in and out.
 * SettingsScreen (in a career) and GlobalSettingsScreen (from the main menu) open it once lib/star/settings/look.ts names
 * a look. Nothing about how a save is kept lives here: it asks My careers' own functions (lib/star/myCareers/ways.ts).
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { CareerState } from "@/lib/star/types";
import { createClient } from "@/lib/supabase/client";
import { PACKED_APP } from "@/lib/app/packed";
import { APP_SIGN_IN } from "@/lib/app/signInState";
import { isGuestUser } from "@/lib/guest/config";
import { signInFromDevice, upgradeGuestWithGoogle } from "@/lib/guest/start";
import { ANON_SCOPE, isSignedInScope } from "@/lib/star/storage";
import { GAME_PATH } from "@/lib/star/gamePath";
import { moveSavesShown } from "@/lib/star/moveSavesShown";
import { careerPlace, fullName, placeLine, stateLine } from "@/lib/star/myCareers/cards";
import { problemReport, realWays } from "@/lib/star/myCareers/ways";
import { sendReport } from "@/lib/star/tellUs";
import AppBackupCard from "@/components/app/AppBackupCard";
import MoveSavesPanel from "../MoveSavesPanel";
import SettingsHome, { type AccountView, type SettingsProps } from "./SettingsHome";
import type { PageId } from "@/lib/star/settings/pages";

/** Back from the barber's chair lands on Your player, not at the top (card F7). */
let openNext: PageId | null = null;

export default function SettingsInGame({ slot, scope = ANON_SCOPE, savesPanel, onImported, team, you, ...p }: Pick<SettingsProps, "look" | "place" | "career" | "fullscreen" | "onBack" | "onMainMenu" | "onExit" | "onCareers" | "you"> & {
  slot: number;
  /** Whose saves. */
  scope?: string;
  /** Today's Saves panel, until My careers (card D1) is picked. */
  savesPanel?: ReactNode;
  onImported?: (openSlot: number) => void;
  team?: ReactNode;
}) {
  const { career } = p;
  const [start] = useState(() => (p.place === "career" ? openNext : null));
  useEffect(() => { openNext = null; }, []);
  const ways = useMemo(() => realWays(scope), [scope]);

  const [account, setAccount] = useState<AccountView>(() => (PACKED_APP ? { kind: "phone" } : isSignedInScope(scope) ? { kind: "asking" } : { kind: "out" }));
  const [guest, setGuest] = useState(false);
  useEffect(() => {
    if (PACKED_APP || !isSignedInScope(scope)) return;
    let live = true;
    void createClient().auth.getSession().then(({ data }) => {
      if (!live) return;
      const u = data.session?.user, g = isGuestUser(u);
      setGuest(g); setAccount(u && !g ? { kind: "in", email: u.email ?? null } : { kind: "out" });
    }).catch(() => { if (live) setAccount({ kind: "in", email: null }); });
    return () => { live = false; };
  }, [scope]);

  // the small line moves by itself
  const [, tick] = useState(0), [trying, setTrying] = useState(false);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 4000); return () => clearInterval(t); }, []);
  const signedIn = account.kind === "in";
  const line = career && account.kind !== "asking" ? stateLine({ playing: true, away: false, other: null }, {
    signedIn: signedIn && ways.signedIn(), canSignIn: account.kind === "out", device: ways.device(), times: ways.times(slot, career), mustChoose: ways.mustChoose(slot), trying,
  }) : null;
  const again = async () => {
    if (!career) return;
    setTrying(true);
    await ways.again(slot, career).catch(() => {});
    setTrying(false);
  };

  const signOut = async (evenSo: boolean): Promise<string | null> => {
    if (!evenSo && career) {
      await again();
      if (ways.times(slot, career).online?.state !== "safe") return `${fullName(career)} is only on this ${ways.device()}. Check your signal and try again.`;
    }
    const f = document.createElement("form");
    f.method = "POST"; f.action = "/api/auth/signout";
    document.body.appendChild(f); f.submit();
    return new Promise<string | null>(() => {}); // the page is leaving
  };

  return (
    <SettingsHome {...p} account={account} startAt={start ?? undefined}
      line={line && line.fix === "choose" && !p.onCareers ? { ...line, fix: null } : line}
      onFix={() => { if (line?.fix === "choose") p.onCareers?.(); else void again(); }}
      onSignIn={PACKED_APP ? undefined : () => { void (guest ? upgradeGuestWithGoogle(GAME_PATH, "settings") : signInFromDevice(GAME_PATH, "settings")); }}
      onSignOut={PACKED_APP ? undefined : signOut}
      onReport={(words) => (career ? sendReport(problemReport(words, fullName(career), placeLine(careerPlace(slot, career)), slot)) : sendReport(`Road to the Golden Ball, Settings: ${words}`.slice(0, 500)))}
      you={you && { ...you, onBarber: you.onBarber && (() => { openNext = "you"; you.onBarber!(); }) }}
      slots={{
        careers: savesPanel, team,
        appAccount: APP_SIGN_IN ? <AppBackupCard /> : undefined,
        code: onImported && moveSavesShown() ? <MoveSavesPanel scope={scope} onImported={onImported} glow="#a46d17" /> : undefined,
      }} />
  );
}
