"use client";
/** The team's bag, on the map: one press uses one up and puts it on everybody who is here (Mikey, 27 and 28 Dec 2026). Keys 1 to 4. */
import { useEffect, useRef } from "react";
import { KEPT, type Bag, type Kept } from "@/lib/mb/map";
import { Pic, PRIZE } from "./Huts";
import { Key } from "./Roam";
const NUM = ["Digit1", "Digit2", "Digit3", "Digit4"];
export default function BagBar({ bag, big, still, onUse }: { bag: Bag; big: boolean; still: boolean; onUse: (k: Kept) => void }) {
  const use = useRef(onUse); use.current = onUse; const off = useRef(still); off.current = still; const has = useRef(bag); has.current = bag;
  useEffect(() => { const f = (e: KeyboardEvent) => { const l = KEPT.filter((k) => has.current[k] > 0), i = NUM.indexOf(e.code); if (i < 0 || !l[i] || e.repeat || off.current || e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement) return; e.preventDefault(); use.current(l[i]); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, []);
  if (!KEPT.some((k) => bag[k])) return null; // numbered as they stand there
  return <div className="mb-bag" role="group" aria-label="The team's bag"><strong>Team bag</strong>{KEPT.filter((k) => bag[k] > 0).map((k, i) => <button key={k} disabled={still} aria-label={`Everybody puts on: ${PRIZE[k]}, ${bag[k]} left`} title={PRIZE[k]} onClick={(e) => { e.currentTarget.blur(); onUse(k); }}><Pic p={k} /><b>×{bag[k]}</b>{big && <Key>{NUM[i].slice(5)}</Key>}</button>)}</div>;
}
