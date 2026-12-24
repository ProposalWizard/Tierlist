"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { GAME_PATH } from "@/lib/star/gamePath";

/**
 * "You're in!" — the on-site notice for a player just let into the beta
 * (Harry, 28 Nov 2026, the closed beta plan step 3b). Mounted once in the root
 * layout. Cheap: nothing at all for a signed-out visitor or once seen on this
 * device; otherwise ONE /api/beta/status call per browser session. Closing it
 * marks it seen for the account (POST /api/beta/seen), so it shows once.
 */
const SEEN = "kib_beta_in_seen";
const ASKED = "kib_beta_in_asked";

export default function BetaWelcome() {
  const [show, setShow] = useState<null | { founding: boolean }>(null);

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        if (localStorage.getItem(SEEN) || sessionStorage.getItem(ASKED)) return;
        const { data } = await createClient().auth.getSession();
        const u = data.session?.user as { is_anonymous?: boolean } | undefined;
        if (!u || u.is_anonymous) return;
        sessionStorage.setItem(ASKED, "1");
        const r = await fetch("/api/beta/status", { cache: "no-store" });
        const d = (await r.json()) as { invited?: boolean; noticeSeen?: boolean; founding?: boolean };
        if (!off && d.invited && d.noticeSeen === false) setShow({ founding: !!d.founding });
        if (d.invited && d.noticeSeen) localStorage.setItem(SEEN, "1");
      } catch { /* private window or offline: no notice */ }
    })();
    return () => { off = true; };
  }, []);

  if (!show) return null;
  const close = () => {
    setShow(null);
    try { localStorage.setItem(SEEN, "1"); } catch { /* fine */ }
    void fetch("/api/beta/seen", { method: "POST" }).catch(() => {});
  };
  return (
    <div role="status" data-beta-welcome className="fixed inset-x-3 bottom-3 z-[9999] mx-auto max-w-md rounded-2xl bg-emerald-600 p-4 text-white shadow-2xl">
      <div className="text-lg font-black">🎟️ You&apos;re in the beta!</div>
      <p className="mt-1 text-sm font-semibold">Road to the Golden Ball is ready for you.{show.founding ? " You're one of the first 100: a Founding Player, for good." : ""}</p>
      <div className="mt-3 flex gap-2">
        <Link href={GAME_PATH} onClick={close} prefetch={false} className="rounded-lg bg-white px-4 py-2 text-sm font-black text-emerald-800">▶ Play now</Link>
        <button onClick={close} className="rounded-lg bg-emerald-800/60 px-4 py-2 text-sm font-black">Close</button>
      </div>
    </div>
  );
}
