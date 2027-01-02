"use client";
/**
 * Is the signed-in person an admin? A tester? One shared check for client screens.
 *
 * Harry, 5 Oct 2026: "We need to lock the doors on the settings and the admin
 * stuff. That is 100% real." The Star Career cheat menus (add money, max
 * skills, switch club, skip ahead) sat behind a plain "Show ▾" button that
 * every player could open.
 *
 * Later the same day: "a 'tester access' link and accounts that we will use
 * for our testers to be able to have god mode too". `useIsTester` is true for
 * testers AND admins (lib/roles.ts).
 *
 * Asks /api/profile/admin-check once per page load and shares the answer:
 * only for a signed-in person. A yes is kept for 10 minutes per tab; a no is
 * never kept, and is asked again when the login refreshes (lib/adminAnswer.ts).
 * A local build that allows offline dev play (`next dev`, the sandbox and the
 * playtest agents, who cannot sign in — see lib/star/devMode.ts) always counts
 * as admin; the deployed app never does unless the server says so.
 *
 * This only hides the tools. The real lock on money is the server, which
 * still trusts the saved career (see the career save route).
 */
import { useEffect, useState } from "react";
import { offlineDevPlayEnabled } from "@/lib/star/devMode";
import { createClient } from "@/lib/supabase/client";
import { createAdminAnswer, NOBODY, type Answer } from "@/lib/adminAnswer";
import type { Role } from "@/lib/roles";

const DEV_BUILD = offlineDevPlayEnabled();

const DEV_ANSWER: Answer = { isAdmin: true, isTester: true };

// Guests (is_anonymous) are never admins or testers, so they cost no server call.
type Login = { user: { id: string; is_anonymous?: boolean } } | null;
const idOf = (s: Login) => (s && s.user.is_anonymous !== true ? s.user.id : null);

const shared = createAdminAnswer({
  userId: async () => idOf((await createClient().auth.getSession()).data.session),
  fetchReply: async () => {
    const res = await fetch("/api/profile/admin-check", { cache: "no-store" });
    if (!res.ok) return { ...NOBODY, sure: false };
    const d = await res.json() as { isAdmin?: boolean; isTester?: boolean; sure?: boolean };
    return { isAdmin: !!d.isAdmin, isTester: !!d.isTester, sure: d.sure === true };
  },
  store: () => sessionStorage,
  now: () => Date.now(),
  later: (fn, ms) => { setTimeout(fn, ms); },
});

let watching = false;
function ask(): Promise<Answer> {
  if (DEV_BUILD) return Promise.resolve(DEV_ANSWER);
  if (!watching) {
    watching = true;
    try {
      createClient().auth.onAuthStateChange((event, s) => shared.onLogin(event, idOf(s)));
    } catch { /* no Supabase settings: nobody is signed in */ }
  }
  return shared.ask();
}

function useAnswer(): Answer {
  const [a, setA] = useState<Answer>(DEV_BUILD ? DEV_ANSWER : shared.current() ?? NOBODY);
  useEffect(() => {
    if (DEV_BUILD) return;
    let live = true;
    const stop = shared.subscribe(setA);
    ask().then(v => { if (live) setA(shared.current() ?? v); });
    return () => { live = false; stop(); };
  }, []);
  return a;
}

/** Testers and admins, outside React (the 3D frame meter, lib/star/three3d/frameMeter.ts). */
export function isTesterNow(): Promise<boolean> {
  return ask().then(a => a.isTester);
}

/** False until the server says yes. */
export function useIsAdmin(): boolean {
  return useAnswer().isAdmin;
}

/** Testers and admins. False until the server says yes. */
export function useIsTester(): boolean {
  return useAnswer().isTester;
}

/** "admin" | "tester" | "player" — "player" until the server answers. */
export function useRole(): Role {
  const a = useAnswer();
  return a.isAdmin ? "admin" : a.isTester ? "tester" : "player";
}
