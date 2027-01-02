"use client";
/** LAST MAN ON. The whole game in one component: put it on any page that gives it the screen. */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { asset } from "@/lib/gameAsset";
import { PASSIVES, MOVES } from "@/lib/survivors/data";
import { Game, type Live } from "./game";
import { Arrow, Hand, Patch } from "./ui/marks";
import { Bag, Club, LevelUp, Paused, Result, Scarf } from "./ui/screens";
import "./survivors.css";

const FONTS = [["SvSofia", 700, "sofia-700"], ["SvSofia", 900, "sofia-900"]].map(([f, w, n]) => `@font-face{font-family:"${f}";font-weight:${w};src:url("${asset(`/unsaveable/fonts/${n}.woff2`)}") format("woff2");font-display:swap}`).join("");
export default function Survivors() {
  const box = useRef<HTMLDivElement>(null), live = useRef<Live>({}), [g, set] = useState<Game | null>(null), [bad, setBad] = useState(false);
  useEffect(() => {
    // a canvas of its own every time: one whose picture has been let go can never draw again
    let game: Game; const paper = document.createElement("canvas"); box.current!.prepend(paper); try { game = new Game(paper); } catch { paper.remove(); setBad(true); return; } setBad(false); game.live = live.current; set(game); if (/[?&]test\b/.test(location.search)) (window as unknown as { sv: Game }).sv = game; const el = box.current!, size = () => { const r = el.getBoundingClientRect(); game.fit(r.width, r.height); }, see = new ResizeObserver(size); see.observe(el); size();
    const key = (on: boolean) => (e: KeyboardEvent) => { const k = e.key.toLowerCase(), s = game.get(); if (on && !e.repeat) { if ((k === "escape" || k === "p") && s.screen === "play") game.pause(!s.paused); if (s.phase === "level" && "123".includes(k)) game.take(Number(k) - 1); if (k === "enter" && s.phase === "bag") game.carryOn(); } if (k.startsWith("arrow")) e.preventDefault(); game.key(k, on); }, d = key(true), u = key(false), hide = () => { game.sound.hush(document.hidden); if (document.hidden) game.pause(true); };
    addEventListener("keydown", d); addEventListener("keyup", u); document.addEventListener("visibilitychange", hide); return () => { removeEventListener("keydown", d); removeEventListener("keyup", u); document.removeEventListener("visibilitychange", hide); see.disconnect(); game.dispose(); paper.remove(); set(null); };
  }, []);
  const at = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); return [e.pointerId, e.clientX - r.left, e.clientY - r.top] as const; };
  return <div className="sv" ref={box}><style dangerouslySetInnerHTML={{ __html: FONTS }} />{bad && <p className="sv-bad">This phone can&apos;t show 3D. Try another browser.</p>}
    <div className="sv-pad" onPointerDown={(e) => { if (g?.get().screen !== "play") return; e.currentTarget.setPointerCapture(e.pointerId); g.down(...at(e)); }} onPointerMove={(e) => g?.move(...at(e))} onPointerUp={(e) => g?.up(e.pointerId)} onPointerCancel={(e) => g?.up(e.pointerId)} />
    <div className="sv-hurt" ref={(q) => { live.current.hurt = q; }} />{g && <Over g={g} live={live.current} />}</div>;
}
function Over({ g, live }: { g: Game; live: Live }) {
  const s = useSyncExternalStore(g.subscribe, g.get, g.get), play = s.screen === "play" && !s.end;
  if (!s.up) return null; if (s.screen === "club") return <Club g={g} s={s} />;
  return <><div className="sv-hud" hidden={!play}><div className="sv-xp" aria-hidden="true"><i ref={(q) => { live.xp = q; }} /><b>{s.level}</b></div>
    <div className="sv-top"><div className="sv-slots">{s.moves.map((m) => <span key={m.id} data-great={m.great || undefined} style={{ background: MOVES[m.id].col[0], color: MOVES[m.id].col[1] }}><Patch art={m.id} /></span>)}{s.passives.length > 0 && <u />}{s.passives.map((p) => <span key={p.id} style={{ background: PASSIVES[p.id].col[0], color: PASSIVES[p.id].col[1] }}><Patch art={p.id} /></span>)}</div><div className="sv-clock"><b>{s.minute}&prime;</b></div><div className="sv-right">{s.goals > 0 && <span className="sv-goals" aria-label={`${s.goals} goals`}><Patch art="goals" /><b>{s.goals}</b></span>}<button onClick={() => g.pause(true)} aria-label="Pause"><i /><i /></button></div></div>
    {s.boss && <div className="sv-boss"><b>{s.boss.name}</b><span><i style={{ transform: `scaleX(${s.boss.k})` }} /></span></div>}</div>
    <div className="sv-hp" ref={(q) => { live.hp = q; }} hidden={!play}><i /></div><div className="sv-arrow" ref={(q) => { live.arrow = q; }} hidden={!play}><span className="sv-point"><Arrow /></span><span className="sv-mouth"><Patch art="goals" /></span><span className="sv-left"><i ref={(q) => { live.left = q; }} /></span></div>
    <div className="sv-ring" ref={(q) => { live.ring = q; }}><i ref={(q) => { live.nub = q; }} /></div>{play && s.banner && s.phase === "play" && !s.paused && <div className="sv-banner" key={s.banner.n}><Scarf col={s.banner.col}><b>{s.banner.text}</b></Scarf></div>}
    {play && s.hint && <div className="sv-hint" aria-hidden="true"><i /><Hand /></div>}{play && s.phase === "level" && <LevelUp g={g} s={s} />}{play && s.phase === "bag" && <Bag g={g} s={s} />}{play && s.paused && s.phase === "play" && <Paused g={g} s={s} />}{s.end && <Result g={g} s={s} />}</>;
}
