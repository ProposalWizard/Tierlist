"use client";

/** PRO CAREER: people talking, the short films, and the place behind the menus. What they say: lib/star/live/story.ts. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { sfx } from "@/lib/star/sfx";
import { actorOf, bossOf, effect, jobOf, nameOf, type Film as FilmId, type Look, type Say, type Scene } from "@/lib/star/live/story";
import { dressed, stageOf, type Dress, type Place, type Take } from "@/lib/star/live/stage";
import type { CareerContext, CutsceneScript } from "@/lib/star/cutscene/types";
import Stage from "./Stage";

/** Who you are in the picture: name, club, shirt, face. */
export interface Me { name: string; club: string; clubName: string; shirt: string; trim: string; look: Look; foe?: { shirt: string; trim: string; club: string } }
const dressOf = (m: Me): Dress => ({ name: m.name, shirt: m.shirt, trim: m.trim, club: m.clubName, skin: m.look.skin, hair: m.look.hair, boss: bossOf(m.club), foe: m.foe });
/** Taller than it is wide: a phone held upright. */
export function useTall() { const [t, setT] = useState(() => typeof window !== "undefined" && window.innerHeight > window.innerWidth * 0.95); useEffect(() => { const f = () => setT(window.innerHeight > window.innerWidth * 0.95); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []); return t; }

/** You, somewhere, behind a menu. */
export function Backdrop({ me, place, close }: { me: Me; place: Place; close?: boolean }) {
  const tall = useTall(), key = JSON.stringify([me, place, tall, close]), s = useMemo(() => stageOf({ id: `back-${key}`, place, them: null, tall, each: 900, takes: [{ who: "none", text: "", shot: "hero", face: "determined" }], dress: dressOf(me) }), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="lmg-bg" aria-hidden><Stage script={s.script} career={s.career} look={me.look} each={s.each} line={0} /></div>;
}

/**
 * One scene. `need`: something to fill in instead of answers, shown with the last line (your name, your club).
 * `onDone` gets the answer you gave, or null if there was nothing to answer.
 */
export function Talk({ scene, me, need, onDone }: { scene: Scene; me: Me; need?: React.ReactNode; onDone: (answer: number | null) => void }) {
  const said = JSON.stringify([scene.lines, scene.ask]), n = scene.lines.length, [i, setI] = useState(0), [ans, setAns] = useState<number | null>(null), [up, setUp] = useState(false), [did, setDid] = useState<{ text: string; good: boolean }[]>([]), last = useRef(0), done = useRef(false);
  // every answer's reply is filmed too, one after another, so nothing has to load when you pick
  const { all, from } = useMemo(() => { const all: Say[] = [...scene.lines], from: number[] = []; for (const a of scene.ask ?? []) { from.push(all.length); all.push(...(a.then ?? [])); } return { all, from }; }, [said]); // eslint-disable-line react-hooks/exhaustive-deps
  const place = JSON.stringify([me.name, me.club, me.shirt, me.foe]), stage = useMemo(() => stageOf({ id: `${scene.id}-${me.club}`, place: scene.place, them: actorOf(scene.with, me.club), phone: scene.phone, dress: dressOf(me), takes: all.map((l): Take => ({ who: l.who === "you" ? "you" : l.who === "note" ? "none" : "them", text: l.text, face: l.face, shot: l.shot, on: l.on })) }), [all, place]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (scene.phone) sfx("phone-notification"); const t = setTimeout(() => setUp(true), 2600); return () => clearTimeout(t); }, [scene.phone]);
  const line = all[i], asking = ans === null && i === n - 1 && !!(scene.ask?.length || need), finish = useCallback((a: number | null) => { if (done.current) return; done.current = true; onDone(a); }, [onDone]);
  const next = useCallback(() => {
    if (!up || asking || performance.now() - last.current < 220) return; last.current = performance.now(); const stop = ans === null ? n : from[ans] + (scene.ask![ans].then?.length ?? 0); if (i + 1 < stop) setI(i + 1); else finish(ans);
  }, [up, asking, ans, n, from, scene.ask, i, finish]);
  const choose = (k: number) => { sfx("ui-confirm"); last.current = performance.now(); setAns(k); setDid(effect(scene.ask![k].fx)); if (scene.ask![k].then?.length) setI(from[k]); else finish(k); };
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.repeat || (e.target as HTMLElement | null)?.tagName === "INPUT") return; if (asking && scene.ask && /^[1-4]$/.test(e.key)) { if (scene.ask[Number(e.key) - 1]) choose(Number(e.key) - 1); return; } if ((e.key === "Enter" || e.key === " ") && (e.target as HTMLElement | null)?.tagName !== "BUTTON") { e.preventDefault(); next(); } };
    window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f);
  });
  const who = line.who, job = who === "dez" && me.club === "park" ? "Scout" : jobOf(who);
  return <div className="lmg-talk" onClick={next}>
    <Stage script={stage.script} career={dressed(dressOf(me))} look={me.look} each={stage.each} line={i} onReady={() => setUp(true)} onOff={() => setUp(true)} />
    {up && <div className="lmg-say">
      {did.length > 0 && ans !== null && <p className="lmg-did">{did.map((q) => <span key={q.text} className={q.good ? "ok" : "no"}>{q.text}</span>)}</p>}
      <div className={`lmg-box${who === "note" ? " note" : ""}${who === "you" ? " you" : ""}`} aria-live="polite">
        {who !== "note" && <h2>{nameOf(who, me)}{job && <small>{job}{scene.phone && who !== "you" ? ", on the phone" : ""}</small>}</h2>}
        <p key={i}>{line.text}</p>
        {asking && <div className="lmg-ask" onClick={(e) => e.stopPropagation()}>{need ?? scene.ask!.map((a, k) => <button key={a.text} type="button" onClick={() => choose(k)}>{a.text}</button>)}</div>}
        {!asking && <button type="button" className="lms-go lmg-next" onClick={(e) => { e.stopPropagation(); next(); }}>Next</button>}
      </div>
    </div>}
    {n > 2 && ans === null && i < n - 1 && <button type="button" className="lmg-skip" onClick={(e) => { e.stopPropagation(); if (scene.ask?.length || need) { setUp(true); setI(n - 1); } else finish(null); }}>Skip</button>}
  </div>;
}

/** Knowitball's own trophies, never the shape of a real one. */
const as = (v: unknown, ids: Record<string, string>, k = ""): unknown => (Array.isArray(v) ? v.map((q) => as(q, ids, k)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([q, w]) => [q, as(w, ids, q)])) : typeof v === "string" && k !== "role" && k !== "kind" && k !== "type" && ids[v] ? ids[v] : v);
/** Your own manager and captain, not somebody new. */
const cast = (s: CutsceneScript, club: string): CutsceneScript => { const ids: Record<string, string> = {}; for (const c of s.cast) if (c.id === "you") continue; else if (c.role === "manager") ids[c.id] = `boss-${club}`; else if (c.role === "captain") ids[c.id] = `cap-${club}`; return as(s, ids) as CutsceneScript; };
const own = (s: CutsceneScript, f: FilmId, cup: "cup" | "globe" | "jug"): CutsceneScript => ({ ...s, id: `film-${f}`, props: (s.props ?? []).map((p) => (p.kind === "award-statue" ? { ...p, design: "ball", metal: "gold" } : p.kind === "trophy-cup" || p.kind === "trophy-league" ? { ...p, design: cup, metal: "gold" } : p)) });
/** A short film with its title over it. A tap moves on. */
export function Film({ film, title, sub, me, prize = "cup", onDone }: { film: FilmId; title: string; sub: string; me: Me; prize?: "cup" | "globe" | "jug"; onDone: () => void }) {
  const [on, setOn] = useState(false), [got, setGot] = useState<{ script: CutsceneScript; career: CareerContext } | null>(null), [off, setOff] = useState(false), done = useRef(false), end = () => { if (!done.current) { done.current = true; onDone(); } };
  useEffect(() => { let gone = false; void (async () => {
    try { const [{ FIXTURES }, { generateScript }] = await Promise.all([import("@/lib/star/cutscene/fixtures"), import("@/lib/star/cutscene/generate")]); if (gone) return; const s = FIXTURES[film] ? FIXTURES[film]() : generateScript({ kind: film === "award" ? "award" : "promoted", stakes: 0.9, emotion: "joy", intensity: 0.8 }, 3); setGot({ script: own(cast(s, me.club), film, prize), career: dressed(dressOf(me)) }); } catch { if (!gone) setOff(true); }
  })(); return () => { gone = true; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const f = (e: KeyboardEvent) => { if (!e.repeat && (e.key === "Enter" || e.key === " " || e.key === "Escape") && (e.target as HTMLElement | null)?.tagName !== "BUTTON") { e.preventDefault(); end(); } }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); });
  return <div className="lmg-talk film" onClick={end}>{got && !off && <Stage script={got.script} career={got.career} look={me.look} onReady={() => setOn(true)} onEnd={end} onOff={() => setOff(true)} />}
    <div className={`lmg-title${on && !off ? " go" : ""}`}><h2>{title}</h2><p>{sub}</p></div><button type="button" className="lmg-skip lms-go" onClick={(e) => { e.stopPropagation(); end(); }}>{off ? "Carry on" : "Skip"}</button></div>;
}
