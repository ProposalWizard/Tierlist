"use client";
/** LAST MAN ON. The whole game in one component: put it on any page that gives it the screen. `makeWire` is the line to other players; without it the game is for one. */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { asset } from "@/lib/gameAsset";
import type { MakeWire } from "@/lib/party/party";
import { MOVE_IDS, PASSIVE_IDS, SQUAD } from "@/lib/survivors/data";
import { Game, type Live } from "./game";
import { Arrow, Hand, Patch } from "./ui/marks";
import { Bag, Club, LevelUp, Online, Paused, Pic, Result } from "./ui/screens";
import "./survivors.css";

const FONTS = [["SvSofia", 700, "sofia-700"], ["SvSofia", 900, "sofia-900"]].map(([f, w, n]) => `@font-face{font-family:"${f}";font-weight:${w};src:url("${asset(`/unsaveable/fonts/${n}.woff2`)}") format("woff2");font-display:swap}`).join("");
export default function Survivors({ makeWire }: { makeWire?: MakeWire } = {}) {
  const box = useRef<HTMLDivElement>(null), live = useRef<Live>({}), wire = useRef(makeWire), [g, set] = useState<Game | null>(null), [bad, setBad] = useState(false);
  useEffect(() => {
    // a canvas of its own every time: one whose picture has been let go can never draw again
    let game: Game; const paper = document.createElement("canvas"); box.current!.prepend(paper); try { game = new Game(paper, wire.current); } catch { paper.remove(); setBad(true); return; } setBad(false); game.live = live.current; set(game); if (/[?&]test\b/.test(location.search)) (window as unknown as { sv: Game }).sv = game; const el = box.current!, size = () => { const r = el.getBoundingClientRect(); game.fit(r.width, r.height); }, see = new ResizeObserver(size); see.observe(el); size();
    // the pictures on the cards, fetched while nobody is waiting for them
    const soon = setTimeout(() => { for (const n of [...MOVE_IDS, ...PASSIVE_IDS, "orange", "coins", ...MOVE_IDS.map((m) => `great-${m}`)]) new Image().src = asset(`/last-man-on/${n}.webp`); }, 600);
    const typing = (e: KeyboardEvent) => e.target instanceof HTMLInputElement, key = (on: boolean) => (e: KeyboardEvent) => { if (typing(e)) return; const k = e.key.toLowerCase(), s = game.get(); if (on && !e.repeat) { if ((k === "escape" || k === "p") && s.screen === "play" && !s.end) game.pause(!s.paused); if (s.phase === "level" && "123".includes(k)) game.take(Number(k) - 1); if (k === "r" && s.phase === "level") game.again(); if (k === "enter" && !(e.target instanceof HTMLButtonElement)) { if (s.phase === "bag" && s.screen === "play") (document.querySelector(".sv-bag .sv-go") as HTMLButtonElement | null)?.click(); else if (s.end && !s.party) game.play(); else if (s.screen === "club") (document.querySelector(".sv-play") as HTMLButtonElement | null)?.click(); } if (s.screen === "club" && (k === "arrowleft" || k === "arrowright")) game.look(s.pick + (k === "arrowleft" ? -1 : 1)); } if (k.startsWith("arrow") || k === " ") e.preventDefault(); game.key(k, on); }, d = key(true), u = key(false), hide = () => { game.sound.hush(document.hidden); if (document.hidden) { game.blur(); if (!game.link) game.pause(true); } }, blur = () => game.blur();
    addEventListener("keydown", d); addEventListener("keyup", u); addEventListener("blur", blur); document.addEventListener("visibilitychange", hide); return () => { clearTimeout(soon); removeEventListener("keydown", d); removeEventListener("keyup", u); removeEventListener("blur", blur); document.removeEventListener("visibilitychange", hide); see.disconnect(); game.dispose(); paper.remove(); set(null); };
  }, []);
  const at = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); return [e.pointerId, e.clientX - r.left, e.clientY - r.top] as const; };
  return <div className="sv" ref={box}><style dangerouslySetInnerHTML={{ __html: FONTS }} />{bad && <p className="sv-bad">This phone can&apos;t show 3D. Try another browser.</p>}
    <div className="sv-pad" onContextMenu={(e) => e.preventDefault()} onPointerDown={(e) => { if (g?.get().screen !== "play") return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* already let go */ } g.down(...at(e), e.pointerType === "mouse"); }} onPointerMove={(e) => g?.move(...at(e))} onPointerUp={(e) => g?.up(e.pointerId)} onPointerCancel={(e) => g?.up(e.pointerId)} />
    <div className="sv-hurt" ref={(q) => { live.current.hurt = q; }} /><div className="sv-flash" ref={(q) => { live.current.flash = q; }} />{g && <Over g={g} live={live.current} />}</div>;
}
const WORDS = { run: ["Drag to run", "Run"], ball: ["Grab the footballs", "Grab the footballs"], golden: ["Get the golden ball", "Get the golden ball"], goal: ["Run at the goal", "Run at the goal"] } as const;
function Over({ g, live }: { g: Game; live: Live }) {
  const s = useSyncExternalStore(g.subscribe, g.get, g.get), play = s.screen === "play" && !s.end, put = (k: string) => (q: HTMLElement | null) => { live[k] = q; }, calm = play && s.phase === "play";
  if (!s.up) return <p className="sv-up">Last Man On</p>; const shape = { "data-shape": s.shape, "data-touch": s.touch || undefined }; if (s.screen === "club") return <div className="sv-ui" {...shape}><Club g={g} s={s} /></div>; if (s.screen === "online") return <div className="sv-ui" {...shape}><Online g={g} s={s} key={s.party ? "in" : "out"} /></div>;
  const me = s.mates.find((m) => m.me);
  return <div className="sv-ui" {...shape}><div className="sv-hud" hidden={!play}><div className="sv-xp" aria-hidden="true"><b>{s.level}</b><span><i ref={put("xp")} /></span></div>
    <div className="sv-top"><div className="sv-slots"><div>{s.moves.map((m) => <span key={m.id + m.lv + m.great} data-great={m.great || undefined}><Pic n={(m.great ? "great-" : "") + m.id} /><u data-n={m.great ? "5" : m.lv} /></span>)}</div><div>{s.passives.map((p) => <span key={p.id + p.lv}><Pic n={p.id} /><u data-n={p.lv} /></span>)}</div></div>
      <div className="sv-clock"><b>{s.minute}&prime;</b><span><Patch art="downs" /><b ref={put("downs")}>0</b>{s.goals > 0 && <><Patch art="goals" /><b>{s.goals}</b></>}</span></div><button className="sv-stop" onClick={() => g.pause(true)} aria-label="Pause"><i /><i /></button></div>
    {s.online && <ul className="sv-mates">{s.mates.filter((m) => !m.me && !m.gone).map((m) => <li key={m.name + m.who} data-out={m.out || undefined}>{s.faces[m.who] ? <img src={s.faces[m.who]} alt="" /> : <i />}<span><b>{m.out ? "Down!" : m.name}</b><em><i style={{ transform: `scaleX(${m.k})` }} /></em></span></li>)}</ul>}
    {s.boss && <div className="sv-boss"><b>{s.boss.name}</b><span><i style={{ transform: `scaleX(${s.boss.k})` }} /></span></div>}</div>
    <div className="sv-hp" ref={put("hp")} hidden={!play}><i /><span className="sv-you"><svg viewBox="0 0 40 30" aria-hidden="true"><path d="M3 4h34L20 27Z" /></svg></span></div>{s.online && play && s.mates.map((m, i) => <b key={i} className="sv-tag" ref={put(`tag${i}`)} hidden={m.me || m.gone} style={{ ["--a" as string]: SQUAD[m.who].kit.c[0] }}>{m.name}</b>)}
    <div className="sv-arrow" ref={put("arrow")} hidden={!play}><span className="sv-point"><Arrow /></span><span className="sv-mouth"><Patch art="goals" /></span><span className="sv-left"><i ref={put("left")} /></span></div><div className="sv-arrow sv-gold" ref={put("arrow2")} hidden={!play}><span className="sv-point"><Arrow /></span><span className="sv-mouth"><Patch art="star" /></span></div><div className="sv-arrow sv-help" ref={put("arrow3")} hidden={!play}><span className="sv-point"><Arrow /></span><span className="sv-mouth"><Patch art="bosses" /></span></div>
    <div className="sv-ring" ref={put("ring")}><i ref={put("nub")} /></div>{calm && s.banner && !s.paused && <div className="sv-banner" data-kind={s.banner.kind} key={s.banner.n}><b>{s.banner.text}</b></div>}
    {calm && me?.out && <div className="sv-down"><b>You&apos;re down</b><small>A mate can pick you up</small></div>}{play && s.alone && <p className="sv-news sv-line">Line lost. Trying again.</p>}
    <div className="sv-hand" ref={put("hand")} hidden={!calm || s.paused}><Hand /></div>{calm && !s.paused && s.hint && <div className="sv-hint" data-run={s.hint === "run" || undefined}>{s.hint === "run" && (s.touch ? <span className="sv-drag" aria-hidden="true"><i /><Hand /></span> : <span className="sv-keys" aria-hidden="true"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>)}<b>{WORDS[s.hint][s.touch ? 0 : 1]}</b>{s.first && <button onClick={g.skip}>Skip tips</button>}</div>}
    {play && s.phase === "level" && !s.paused && <LevelUp g={g} s={s} live={put("wait")} />}{play && s.phase === "bag" && !s.paused && s.found.length > 0 && <Bag g={g} s={s} live={put("wait")} />}{play && s.paused && s.phase !== "over" && <Paused g={g} s={s} />}{s.end && <Result g={g} s={s} />}</div>;
}
