"use client";

/** PRO CAREER: how it begins. Trial day in the rain, and everything the game needs to know is something somebody asks you. Words: story.ts OPENING. */
import { useState } from "react";
import { HAIR_COLOURS, SKIN_TONES } from "@/lib/star/playerIdentity";
import { DIVISIONS } from "@/lib/star/live/career";
import { KINDS } from "@/lib/star/live/clubs";
import { kitOf, newBoy, type Save } from "@/lib/star/live/progress";
import { begin, NATIONS, nationOf, TEAMS } from "@/lib/star/live/season";
import { newTale, OPENING, PITCH, type Look, type Scene, type Trial } from "@/lib/star/live/story";
import { STYLES, type StyleId } from "@/lib/star/live/teams";
import { Backdrop, Talk, type Me } from "./Talk";

const HEADS: [Look["head"], string][] = [["h1", "Curls"], ["h2", "Quiff"], ["h3", "Buzz cut"], ["h4", "Bun"], ["h5", "Fringe"], ["h6", "Crop"]];
const NAMES = ["Sam Rowe", "Theo Marsh", "Kai Benton", "Jude Okoro", "Luca Vale", "Max Harlow", "Remi Cole", "Dan Ferris"], FIRST = ["c-dock", "c-park", "c-quarry"];
const BEST: Record<StyleId, string> = { striker: "\"I'm strong. Give it to me and I'll hold them off.\"", winger: "\"I run. Nobody catches me.\"", playmaker: "\"I see the pass before anyone else.\"" };

export default function Opening({ t, save, put, onStyle, onLesson, onTrial, onLeave }: { t: Trial; save: Save; put: (f: (s: Save) => Save) => void; onStyle: (s: StyleId) => void; onLesson: () => void; onTrial: () => void; onLeave: () => void }) {
  const [name, setName] = useState(t.name), nm = name.replace(/\s+/g, " ").trim(), set = (n: Partial<Trial>) => put((s) => ({ ...s, trial: { ...(s.trial ?? t), ...n } })), to = (at: number, n: Partial<Trial> = {}) => set({ ...n, at }), k = kitOf(save.kit);
  const me: Me = { name: t.name, club: "park", clubName: "Park", shirt: k.shirt, trim: k.trim, look: t.look };
  const talk = (scene: Scene, done: (a: number | null) => void, need?: React.ReactNode) => <Talk key={scene.id} scene={scene} me={me} onDone={done} need={need} />;
  const dots = (l: readonly { hex: string; label: string }[], what: string, now: string, pick: (h: string) => void) => <div className="lmg-dots">{l.map((q) => <button key={q.hex} type="button" aria-label={`${q.label} ${what}`} title={`${q.label} ${what}`} aria-pressed={now === q.hex} style={{ background: q.hex }} onClick={() => pick(q.hex)} />)}</div>;
  switch (t.at) {
    case 0: return talk(OPENING.meet, () => to(1));
    case 1: return talk(OPENING.look, () => to(2), <div className="lmg-look"><div className="lmg-heads">{HEADS.map(([id, l]) => <button key={id} type="button" aria-pressed={t.look.head === id} onClick={() => set({ look: { ...t.look, head: id } })}>{l}</button>)}</div>{dots(HAIR_COLOURS, "hair", t.look.hair, (hair) => set({ look: { ...t.look, hair } }))}{dots(SKIN_TONES, "skin", t.look.skin, (skin) => set({ look: { ...t.look, skin } }))}<button type="button" className="lms-go sm" onClick={() => to(2)}>That&apos;s me</button></div>);
    case 2: return talk(OPENING.ready, (a) => (a === 0 ? onLesson() : to(3)));
    case 3: return <><Backdrop me={me} place="rainpark" /><div className="lmg-hub"><div className="lmg-card big"><h2>The trial</h2><p>They&apos;ve opened the big pitch for it, and three clubs are watching. You get three chances to show them who you are.</p><button type="button" className="lms-go" onClick={onTrial}>Walk out</button><button type="button" className="lms-skip" onClick={onLesson}>Show me the controls first</button><button type="button" className="lms-skip" onClick={onLeave}>Back to the start</button></div></div></>;
    case 4: return talk(OPENING.after(t.won), () => to(5));
    case 5: return talk(OPENING.vance, (a) => to(6, { flag: OPENING.vance.ask?.[a ?? 2]?.fx?.flag ?? "quiet" }));
    case 6: return talk(OPENING.who, () => {}, <form className="lmg-name" onSubmit={(e) => { e.preventDefault(); if (nm) to(7, { name: nm }); }}><input className="lmc-in" value={name} maxLength={16} placeholder="Your name" aria-label="Your name" autoComplete="off" autoFocus onChange={(e) => setName(e.target.value)} /><button type="submit" className="lms-go sm" disabled={!nm}>Tell him</button><button type="button" className="lms-skip" onClick={() => setName(NAMES[Math.floor(Math.random() * NAMES.length)])}>Think of one for me</button></form>);
    case 7: return talk(OPENING.home(t.name), () => {}, <div className="lmc-nat">{NATIONS.map((q) => <button key={q.id} type="button" onClick={() => to(8, { nation: q.id })}><i className="lmc-kit" style={{ background: `linear-gradient(${q.shirt} 0 62%, ${q.shorts} 62%)`, borderColor: q.trim }} />{q.name}</button>)}</div>);
    case 8: return talk(OPENING.best(nationOf(t.nation).name), () => {}, <>{(Object.keys(STYLES) as StyleId[]).map((s) => <button key={s} type="button" onClick={() => { onStyle(s); to(9); }}>{BEST[s]}<small>{STYLES[s].label}</small></button>)}</>);
    case 9: return talk(OPENING.nan(t.name), () => to(10));
    default: return talk(OPENING.clubs, () => {}, <>{FIRST.map((id) => { const q = TEAMS[id]; return <button key={id} type="button" className="club" onClick={() => put((s) => { const c = begin({ seed: t.seed, name: t.name, nation: t.nation, club: id }); return { ...newBoy(s, { ...c, tale: { ...newTale(t.look, [t.flag].filter(Boolean)), next: ["film-sign", "hello", "film-debut"] } }), learnt: true, trial: null }; })}><i className="lmc-kit" style={{ background: `linear-gradient(${q.shirt} 0 62%, ${q.shorts} 62%)`, borderColor: q.trim }} /><span><b>{q.name}</b><small>&ldquo;{PITCH[q.kind as keyof typeof PITCH] ?? KINDS[q.kind].line}&rdquo;</small></span></button>; })}<p className="lms-note">All three play in {DIVISIONS[0].name}, the bottom of seven.</p></>);
  }
}
