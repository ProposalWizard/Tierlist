"use client";
/** Choose your character, before playing alone. All four stand there; the one you are on cheers and has the arrow (Mikey, 26 Dec 2026). */
import { useEffect, useRef, useState } from "react";
import type { Engine } from "@/lib/mb/engine";
import { Icon } from "./art";
import { Key } from "./Roam";
import { HEROES, NAMES as WHO, type Hero } from "@/lib/mb/who";
export default function Pick({ engine, title, not, was, big, onPick, onBack }: { engine: Engine; title: string; /** somebody has this one already */ not?: Hero; was: Hero; big: boolean; onPick: (who: Hero) => void; onBack: () => void }) {
  const [on, setOn] = useState<Hero>(was), ref = useRef<(HTMLButtonElement | null)[]>([]), done = useRef(onPick), pick = (w: Hero) => { if (w !== not) onPick(w); }; done.current = pick; const cur = useRef(on); cur.current = on;
  useEffect(() => { engine.choosing(true); let id = 0; const f = () => { id = requestAnimationFrame(f); const { W } = engine.view.size; engine.w.p.forEach((p, i) => { const o = ref.current[i], a = engine.view.project(p.x, p.y), b = engine.view.project(p.x, p.y + 2.35), w = Math.min(W * 0.235, 260); if (!o) return; o.style.transform = `translate(${Math.round(a.x - w / 2)}px, ${Math.round(b.y - 62)}px)`; o.style.width = `${Math.round(w)}px`; o.style.height = `${Math.round(a.y - b.y + 62 + 74)}px`; }); }; id = requestAnimationFrame(f); return () => { cancelAnimationFrame(id); engine.choosing(false); }; }, [engine]);
  useEffect(() => { engine.view.pick = on; }, [engine, on]);
  useEffect(() => { const f = (e: KeyboardEvent) => { const c = e.code; if (c === "ArrowLeft" || c === "KeyA") setOn((q) => Math.max(0, q - 1) as Hero); else if (c === "ArrowRight" || c === "KeyD") setOn((q) => Math.min(3, q + 1) as Hero); else if (c === "Enter" || c === "Space") done.current(cur.current); else return; if (c.startsWith("Arrow") || c.startsWith("Key")) engine.sound.play("step"); e.preventDefault(); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [engine]);
  return <div className="mb-pick"><div className="mb-top"><button className="mb-ic" aria-label="Back" onClick={onBack}>{Icon.back}</button></div><h2>{title}</h2>
    {HEROES.map((i) => <button key={i} ref={(o) => { ref.current[i] = o; }} className="mb-one" data-on={on === i} disabled={not === i} aria-label={`Play as ${WHO[i]}`} onPointerEnter={(e) => { if (e.pointerType === "mouse") setOn(i); }} onFocus={() => setOn(i)} onClick={() => pick(i)}><svg viewBox="0 0 44 40" aria-hidden><path d="M12 3h20v14h10L22 37 2 17h10Z" /></svg><b>{not === i ? "Player one" : WHO[i]}</b></button>)}
    {big && <p><Key>←</Key><Key>→</Key> then <Key>Enter</Key></p>}</div>;
}
