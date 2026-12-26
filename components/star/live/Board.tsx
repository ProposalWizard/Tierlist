"use client";

/** PRO CAREER: you against your mates. Best trophies, and today's challenge. Sums and the call: lib/star/live/board.ts. */
import { useEffect, useRef, useState } from "react";
import { byCups, byDay, place, swap, type Answer, type Sent } from "@/lib/star/live/board";
import { levelOf } from "@/lib/star/live/career";
import { clubOf } from "@/lib/star/live/clubs";
import { today, type Save } from "@/lib/star/live/progress";

/** Your bests, as sent to the table. */
export const mine = (s: Save): Sent => { const d = today(); return { cups: s.bestCups, level: levelOf(s.xp).level, club: s.deal?.id ?? null, day: d, dayBest: s.day.d === d ? s.day.best : 0 }; };
const OFF = { signedOut: "Sign in to see how you compare with your mates.", notReady: "The table isn't switched on yet.", noAccess: "The table is for the team and testers.", offline: "Couldn't reach the table just now. Your own progress is safe." };

export default function Board({ save }: { save: Save }) {
  const [a, setA] = useState<Answer | null>(null), [day, setDay] = useState(false), first = useRef(save);
  useEffect(() => { let gone = false; void swap(mine(first.current)).then((x) => { if (!gone) setA(x); }); return () => { gone = true; }; }, []);
  const rows = a && "rows" in a ? (day ? byDay(a.rows) : byCups(a.rows)) : [], line = a && "rows" in a ? place(a.rows, day) : "";
  return <section><h3>You and your mates</h3><div className="lms-bd">
    <div className="lms-bdt"><button type="button" aria-pressed={!day} onClick={() => setDay(false)}>Most trophies</button><button type="button" aria-pressed={day} onClick={() => setDay(true)}>Today&apos;s challenge</button></div>
    {!a ? <p>Loading the table.</p> : "off" in a ? <p>{OFF[a.off]}</p> : !rows.length ? <p>{day ? "Nobody has played today's challenge yet." : "Play a league match to get on the table."}</p> : <>{line && <p>{line}</p>}<ol>{rows.slice(0, 20).map((r, i) => <li key={`${r.name}-${i}`} className={r.me ? "me" : ""}><b>{i + 1}</b><span>{r.name}{r.me ? " (you)" : ""}<small>Level {r.level}{r.club ? `, ${clubOf(r.club)?.name ?? ""}` : ""}</small></span><strong>{day ? r.day : r.cups}</strong></li>)}</ol></>}
  </div></section>;
}
