"use client";
/** Gaffers, whole: loads the 3D once, keeps your album, moves between screens. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CARD_IDS, type CardId } from "@/lib/gaffers/cards";
import { artOf } from "./Sticker";
import { BOT_DECKS } from "@/lib/gaffers/bot";
import { keep, levelOf, loadSave, newSave, rival, settle, type Save } from "@/lib/gaffers/save";
import type { GameSetup } from "@/lib/gaffers/game";
import type { MatchView } from "@/lib/gaffers/view/scene";
import { Sound } from "@/lib/gaffers/view/audio";
import MatchScreen, { type Final } from "./MatchScreen";
import { Album, CardPage, Home, Packs, Result, Tabs, type Tab } from "./Menus";
import { useFriend } from "./useFriend";
import { FriendResult, Lobby } from "./Friend";
import type { Match } from "@/lib/gaffers/sim";
import "./gaffers.css";

type Scr = { at: "menu" } | { at: "match"; setup: GameSetup; names: [string, string]; online?: boolean; from?: Match | null } | { at: "lobby" } | { at: "after"; f: Final } | { at: "result"; f: Final; change: number; packs: number; up: number | null; names: [string, string] };
export default function GaffersGame() {
  const [s, setS] = useState<Save | null>(null), [scr, setScr] = useState<Scr>({ at: "menu" }), [tab, setTab] = useState<Tab>("home"), [card, setCard] = useState<CardId | null>(null), [swap, setSwap] = useState<CardId | null>(null), [sets, setSets] = useState(false);
  const [ready, setReady] = useState(0), [bad, setBad] = useState(false), box = useRef<HTMLDivElement>(null), view = useRef<MatchView | null>(null); const sound = useMemo(() => new Sound(), []);
  const sRef = useRef(s); sRef.current = s;
  const save = useCallback((n: Save) => { setS(n); keep(n); }, []);
  useEffect(() => { const l = loadSave(); setS(l); sound.set(l); sound.music("menu"); const un = () => sound.unlock(); addEventListener("pointerdown", un); addEventListener("pointerup", un); return () => { removeEventListener("pointerdown", un); removeEventListener("pointerup", un); }; }, [sound]);
  useEffect(() => {
    let off = false; const el = document.createElement("canvas"); el.style.cssText = "position:absolute;inset:0;width:100%;height:100%"; box.current!.appendChild(el); const low = (navigator.hardwareConcurrency ?? 8) <= 4 || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 3, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    void import("@/lib/gaffers/view/scene").then(({ MatchView }) => MatchView.create(el, 0, { quality: low ? 0.6 : 1, reduceMotion: calm }, (p: number) => !off && setReady(Math.min(0.99, p)))).then((v) => { if (off) return v.dispose(); view.current = v; setReady(1); }).catch((e) => { console.error(e); if (!off) setBad(true); });
    return () => { off = true; view.current?.dispose(); view.current = null; el.remove(); sound.music(null); sound.crowdOn(false); };
  }, [sound]);
  useEffect(() => { const l = CARD_IDS.map((c) => { const i = new Image(); i.src = artOf(c); return i; }); return () => { l.length = 0; }; }, []); // every sticker is ready before it is dealt
  /* ── a friend ── */
  const mate = useFriend({ s, ready: ready >= 1, onStart: (setup, names, from) => { sound.unlock(); sound.ui("go"); setCard(null); setSwap(null); setSets(false); setScr({ at: "match", setup, names, online: true, from }); }, onEarly: (f) => { sound.music(null); sound.crowdOn(false); sound.sting(f.result === "win" ? "win" : "lose"); setScr({ at: "after", f }); }, onRoom: () => { setCard(null); setSwap(null); setScr({ at: "lobby" }); }, onName: (name) => sRef.current && save({ ...sRef.current, name }) });
  const goHome = () => { mate.leave(); back("home"); };
  const foe = useMemo(() => (s ? rival(s, BOT_DECKS.length) : null), [s]);
  const play = useCallback((from: Save) => { if (!view.current) return; const r = rival(from, BOT_DECKS.length), B = BOT_DECKS[r.pick], d = from.decks[from.deck]; setCard(null); setSwap(null); sound.unlock(); setScr({ at: "match", names: [from.name, B.name], setup: { seed: (Math.random() * 4294967296) >>> 0, decks: [d, B.deck], levels: [d.map((c) => levelOf(from, c)), B.deck.map(() => r.level)], skill: r.skill } }); }, [sound]);
  const back = useCallback((t: Tab) => { setScr({ at: "menu" }); setTab(t); setCard(null); sound.crowdOn(false); sound.duck(1, 0.1); sound.music("menu"); }, [sound]);
  const over = useCallback((f: Final) => { const cur = sRef.current ?? newSave(), r = settle(cur, f); save(r.save); sound.sting(f.result === "win" ? "win" : f.result === "loss" ? "lose" : "kickoff"); if (f.result === "win") sound.play("cheer", { vol: 0.8 }); setScr((x) => ({ at: "result", f, change: r.change, packs: r.packs, up: r.up, names: x.at === "match" ? x.names : ["", ""] })); }, [save, sound]);
  const tap = (n = "tap") => sound.ui(n);
  return (
    <div className="gf" data-star-game data-screen={scr.at === "menu" ? tab : scr.at}>
      <div ref={box} aria-hidden style={{ position: "absolute", inset: 0, visibility: scr.at === "menu" || scr.at === "lobby" ? "hidden" : "visible" }} />
      {s && foe ? <>
      {scr.at === "match" && view.current && <MatchScreen key={scr.setup.seed} view={view.current} sound={sound} setup={scr.setup} names={scr.names} teach={!s.taught} sets={s} onSets={(x) => { save({ ...s, ...x }); sound.set(x); }} room={scr.online ? mate.room ?? undefined : undefined} from={scr.from} onOver={scr.online ? (f) => { mate.room?.finish(f.result); if (!s.taught) save({ ...s, taught: true }); sound.sting(f.result === "win" ? "win" : f.result === "loss" ? "lose" : "kickoff"); if (f.result === "win") sound.play("cheer", { vol: 0.8 }); setScr({ at: "after", f }); } : over} onQuit={scr.online ? () => { mate.room?.quit(); sound.crowdOn(false); sound.music("menu"); setScr({ at: "lobby" }); } : () => { save({ ...settle(s, { result: "loss", goals: 0, against: 3 }).save, packs: s.packs }); back("home"); }} />}
      {scr.at === "lobby" && mate.room && <Lobby room={mate.room} s={s} set={save} sound={sound} ready={ready} code={mate.code} join={mate.open} back={() => { tap("back"); goHome(); }} />}
      {scr.at === "after" && mate.room && <FriendResult room={mate.room} f={scr.f} s={s} sound={sound} team={() => { tap(); sound.crowdOn(false); sound.music("menu"); setScr({ at: "lobby" }); }} home={() => { tap("back"); goHome(); }} />}
      {scr.at === "result" && <Result f={scr.f} s={s} change={scr.change} packs={scr.packs} up={scr.up} names={scr.names} again={() => { tap(); sound.crowdOn(false); play(s); }} pack={() => { tap(); back("packs"); }} home={() => { tap("back"); back("home"); }} />}
      {scr.at === "menu" && <div className="gf-page">
        {tab === "home" && <Home s={s} foe={BOT_DECKS[foe.pick]} ready={ready} onPlay={() => { tap("go"); play(s); }} onFriend={() => { tap(); mate.open(); }} onExit={() => { tap("back"); location.href = "/"; }} onSets={() => { tap(); setSets(true); }} />}
        {tab === "album" && <Album s={s} set={save} sound={sound} swap={swap} setSwap={setSwap} open={(c) => { tap("pick"); setCard(c); if (s.fresh.includes(c)) save({ ...s, fresh: s.fresh.filter((f) => f !== c) }); }} />}
        {tab === "packs" && <Packs s={s} set={save} sound={sound} home={() => { tap(); setTab("home"); }} />}
        <Tabs tab={tab} s={s} go={(t) => { tap(); setTab(t); setSwap(null); }} />
        {card && <CardPage s={s} c={card} set={save} sound={sound} back={() => { tap("back"); setCard(null); }} use={() => { tap(); setSwap(card); setCard(null); setTab("album"); }} />}
        {sets && <div className="gf-over" onClick={() => setSets(false)}><div className="gf-panel" onClick={(e) => e.stopPropagation()}><h2 style={{ fontSize: 28 }}>Settings</h2>{(["sound", "music"] as const).map((k) => <button key={k} className="gf-btn pap" onClick={() => { const n = { ...s, [k]: !s[k] }; save(n); sound.set(n); tap(); }}>{k === "sound" ? "Sound" : "Music"} {s[k] ? "on" : "off"}</button>)}<button className="gf-btn pap" onClick={() => { tap(); save({ ...s, taught: false }); setSets(false); }}>Show me how again</button><button className="gf-btn" onClick={() => { tap(); setSets(false); }}>Done</button></div></div>}
      </div>}
      </> : <div className="gf-load">Gaffers</div>}
      {bad && <div className="gf-load"><span>This phone couldn&apos;t open the 3D pitch.</span><button className="gf-btn" onClick={() => location.reload()}>Try again</button></div>}
    </div>
  );
}
