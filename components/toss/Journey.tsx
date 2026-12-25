"use client";
/** The way from the back garden to the stadium. (First version: the garden's twelve stops.) */
import { LEVELS } from "../../lib/toss/worlds";
import { Back, Star } from "./icons";
import { isOpen, type Save, starsOf } from "./save";

export function Journey({ save, here, open, home }: { save: Save; here: number; total: number; open: (i: number) => void; home: () => void }) {
  const ids = LEVELS.map((l) => l.id);
  return <div className="mw-map"><button className="mw-name" onClick={home}><Back /><b>Back Garden</b></button><div className="mw-stops">{LEVELS.map((l, i) => { const ok = isOpen(save, ids, i), s = starsOf(save, l.id); return <button key={l.id} disabled={!ok} data-here={i === here || undefined} onClick={() => open(i)}><b>{i + 1}</b><span>{s.map((x, k) => <Star key={k} size={14} on={x} />)}</span></button>; })}</div></div>;
}
