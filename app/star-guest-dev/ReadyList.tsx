"use client";
/** The switch-on list on the Guest accounts page (card C2): lib/guest/ready.ts, with today's answers. */
import { useEffect, useState } from "react";
import { Panel, Label, Note } from "@/components/admin/broadcast/BroadcastPage";
import { guestAccountsOn, turnstileSiteKey } from "@/lib/guest/config";
import { guestNow, guestSteps, type GuestFacts, type StepState } from "@/lib/guest/ready";

const WORD: Record<StepState, string> = { done: "Done", todo: "To do", unknown: "Can't tell", "by hand": "Check by hand" };
const TONE: Record<StepState, string> = { done: "bg-emerald-600", todo: "bg-red-600", unknown: "bg-gray-600", "by hand": "bg-amber-500 text-black" };

export default function ReadyList() {
  const [got, setGot] = useState<{ facts: GuestFacts; guests: number | null; saved: number | null } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    fetch("/api/admin/guest-ready", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => { if (live) setGot(d); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, []);
  // Not an admin, or no server: what this build knows by itself, the rest "Can't tell".
  const facts: GuestFacts = got?.facts ?? { switchOn: guestAccountsOn(), siteKey: !!turnstileSiteKey(), anonymousOn: null, sqlRun: null, mode: "closed_beta" };
  return (
    <Panel title="Ready to switch on?" note="do it in this order">
      <p className="text-lg font-black" data-guest-now>{got || failed ? guestNow(facts) : "Checking…"}</p>
      {failed && <Note>Sign in as an admin to check Supabase and the launch switch. Those lines are a guess here.</Note>}
      <ol className="mt-2 grid gap-2" style={{ padding: 0, listStyle: "none" }}>
        {guestSteps(facts).map((s, i) => (
          <li key={s.id} data-step={s.id} data-state={s.state} className="flex items-start gap-3 rounded-lg bg-white/5 py-2">
            <span className="w-5 shrink-0 text-right font-black tabular-nums">{i + 1}</span>
            <span className="min-w-0 flex-1"><b className="block">{s.name}</b><span className="block text-xs font-semibold">{s.how}</span></span>
            <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-black ${TONE[s.state]}`}>{WORD[s.state]}</span>
          </li>
        ))}
      </ol>
      <Label>Guests so far</Label>
      <p className="font-bold">{got?.guests == null ? "Counted once the database step has run." : `${got.guests} made, ${got.saved ?? "?"} saved with Google.`}</p>
      <Note>How many reach a first match: PostHog, event first_match_played, split by is_guest (true = guest, false = signed in). Both are counted from the day the switch is on.</Note>
    </Panel>
  );
}
