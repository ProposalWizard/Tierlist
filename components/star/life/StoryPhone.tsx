"use client";
/**
 * THE STORY'S PHONE BEATS, ON THE 3D PHONE IN YOUR HAND (job P, Harry 28 Nov 2026: "Why is the phone
 * stuff a screen? It should be clear messages on the 3D phone, or him taking a phone call with a
 * transcript on screen / FaceTime. Also the 3D phone needs to be bigger to read, especially on messages.")
 *
 * You are in the real 3D place you are in (your car, your sofa, the canteen: LivePlace3D, you alone),
 * with the game's 3D phone in your hand: the same hand and the same bent glass as the house phone
 * (lib/star/phone3dGlass.ts; components/star/HousePhone.tsx is imported for nothing and never edited).
 * Here the camera pushes in until the phone fills most of the screen, and the phone's apps are drawn
 * BIG (message text 21px on the glass ≈ 17-19px on a 390 x 844 phone: the game's body text is 16-19px).
 *
 *  - text:  the messages app. Their lines arrive one by one with typing dots; your replies are reply
 *           bubbles on the glass you tap; "Leave it on read" is the story's "say nothing".
 *  - feed:  the feed app, a post you scrolled to; a message under it if there is one.
 *  - call:  it rings in your hand (in the car too: the car's camera is behind the car, so a phone "on the
 *           dash" only floated over the road; seen 28 Nov). Answer: the phone goes to your ear (out of
 *           the picture), the place sharpens, the talk is a transcript on screen with who is speaking;
 *           your answers are the usual reply lines. "Let it ring" is the story's "say nothing".
 *  - radio: the radio app, already playing; the transcript the same way.
 *  - video: a FaceTime. It rings over your 3D place; answer and his live 3D picture (the real 3D person
 *           in his own place, talk3d.ts "solo") is ON the phone's glass, pushed in big. One 3D picture
 *           at a time (the game shares one renderer), so your place behind goes to a soft still.
 *
 * The talk's result, the promise cards and Continue stay Telltale's (it hides its own asking part with
 * `hideAsk`); the words are the story's own, only laid out on the phone.
 */
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import type { LiveEvent } from "@/lib/star/life/director";
import type { Area3D } from "@/lib/star/life/places";
import { toMessages, yourMessage, type PhoneMsg, type PhoneScene } from "@/lib/star/life/phoneScene";
import { silentChoice, spokenChoices, TONE_LOOK } from "@/lib/star/life/decision";
import { personInfo, roleOf } from "@/lib/star/life/people";
import { talk3dFor } from "@/lib/star/life/talk3d";
import { SCREEN, GLASS_MATRIX, STAGE } from "@/lib/star/phone3dGlass";
import { StoryFace } from "./StoryCards";
import { hisPlace } from "./VideoCall";
import LivePlace3D from "./LivePlace3D";
import "./storyPhone.css";

const TalkWorld3D = dynamic(() => import("./TalkWorld3D"), { ssr: false });

const HAND = "/star/phone3d/hand.webp";

// ── The words, as messages ──────────────────────────────────────────────────

/** What was said earlier in this beat (a talk can be three exchanges): kept while the beat is open. */
const THREADS = new Map<string, PhoneMsg[]>();
export const threadKey = (arc: string, beat: string, opened: number) => `${arc}|${beat}|${opened}`;

// ── The look ────────────────────────────────────────────────────────────────

/** Where the camera is on the phone (the 390 x 844 picture of the hand). Push-in: the glass's box
 *  (x 43-294, y 146-607 on the picture) is scaled about its middle until it fills the screen. */
type Shot = "read" | "ring" | "ear" | "after" | "video";
const GLASS_MID = { x: 168.6, y: 376.7 };
function shotTransform(shot: Shot): string {
  // [scale, turn (deg), up (px on the picture)]
  const s: Record<Shot, [number, number, number]> = {
    read: [1.5, -5, 0], video: [1.2, -4, -112], ring: [1.12, -2, -10], after: [1.0, -3, -150], ear: [1.9, 28, 0],
  };
  const [z, r, up] = s[shot];
  const dx = STAGE.w / 2 - GLASS_MID.x, dy = STAGE.h / 2 - GLASS_MID.y + up;
  if (shot === "ear") return `translate(${dx + 360}px, ${dy - 420}px) rotate(${r}deg) scale(${z})`;
  return `translate(${dx}px, ${dy}px) rotate(${r}deg) scale(${z})`;
}

function useFit<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [fit, setFit] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const on = () => setFit(Math.min(el.clientWidth / STAGE.w, el.clientHeight / STAGE.h) || 1);
    on();
    const ro = new ResizeObserver(on);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, fit] as const;
}

const clockNow = () => { const d = new Date(); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; };

/** Messages that arrive one at a time: grey scene lines at once, then typing dots before each of theirs. */
function useArrivals(msgs: PhoneMsg[], from: number, reduced: boolean, active: boolean) {
  const [shown, setShown] = useState(reduced ? msgs.length : from);
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (!active) return;
    if (reduced) { setShown(msgs.length); return; }
    let n = from, dead = false;
    setShown(from);
    const timers: number[] = [];
    const step = () => {
      if (dead || n >= msgs.length) { setTyping(false); return; }
      const m = msgs[n];
      if (m.who !== "them") { n++; setShown(n); timers.push(window.setTimeout(step, 380)); return; }
      setTyping(true);
      const t = Math.min(1500, 520 + m.text.length * 9);
      timers.push(window.setTimeout(() => { if (dead) return; setTyping(false); n++; setShown(n); timers.push(window.setTimeout(step, 420)); }, t));
    };
    timers.push(window.setTimeout(step, 350));
    return () => { dead = true; timers.forEach((t) => window.clearTimeout(t)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [msgs.map((m) => m.key).join("|"), active]);
  return { shown, typing, done: shown >= msgs.length && !typing };
}

function useReduced(): boolean {
  const [r, setR] = useState(false);
  useEffect(() => { try { setR(window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch { /* old browser */ } }, []);
  return r;
}

// ── Props ───────────────────────────────────────────────────────────────────

export interface StoryPhoneProps {
  career: CareerState;
  live: LiveEvent;
  scene: PhoneScene;
  /** The beat's thread key (threadKey): earlier exchanges in this beat stay on the phone. */
  thread: string;
  /** Who is on the other end (a person id; "" = nobody we know). */
  personId: string;
  /** The 3D place you are in (places.ts whereYouAre); null = no 3D (a soft still behind). */
  where: Area3D | null;
  place: string;
  /** The answer was played (the result shows under, in Telltale's own way). */
  picked?: { choiceId: string } | null;
  onChoose: (id: string) => void;
  /** 3D failed on this phone: the soft still behind, the phone the same. */
  onFail?: () => void;
  /** No live 3D on this page or phone: the soft still behind, his drawn face on a FaceTime. */
  no3d?: boolean;
}

/** A soft still of where you are, behind the phone when the 3D place can't (or mustn't) run. */
function PlaceStill({ where }: { where: Area3D | null }) {
  const kind = where?.kind ?? "home";
  if (kind === "home") return <div className="sp-still sp-still-home" data-place-still="home" />;
  if (kind === "drive") return <div className="sp-still sp-still-car" data-place-still="car" />;
  return <div className="sp-still sp-still-club" data-place-still="club" />;
}

export default function StoryPhone({ career, live, scene, thread, personId, where, place, picked, onChoose, onFail, no3d }: StoryPhoneProps) {
  const reduced = useReduced();
  const [boxRef, fit] = useFit<HTMLDivElement>();
  const info = personId ? personInfo(career, personId) : null;
  const role = personId ? roleOf(personId) : "";
  const name = info?.short ?? (scene === "text" ? "Unknown number" : scene === "radio" ? "Local radio" : scene === "feed" ? "Feed" : "Withheld number");
  const inCar = where?.kind === "drive";
  const spoken = spokenChoices(live);
  const silent = silentChoice(live);

  // the thread: earlier exchanges of this beat, then this one
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const before = useMemo(() => THREADS.get(thread) ?? [], [thread, live.id]);
  const now = useMemo(() => toMessages(live.lines, live.id), [live.id, live.lines]);
  const msgs = useMemo(() => [...before, ...now], [before, now]);
  // a call or FaceTime rings first; once answered it stays answered for the rest of the beat
  const rings = scene === "call" || scene === "video";
  const [answered, setAnswered] = useState(() => !rings || before.length > 0);
  const { shown, typing, done } = useArrivals(msgs, before.length, reduced, answered);
  // while it rings: the scene's own words (who it is, what time it is) under the phone
  const ringLines = rings && before.length === 0 ? now.filter((m, i) => m.who === "sys" && !now.slice(0, i).some((x) => x.who === "them")) : [];
  const ringNote = ringLines.map((m) => m.text).join(" ");
  const [chosen, setChosen] = useState<string | null>(null);
  useEffect(() => setChosen(null), [live.id]);
  const [secs, setSecs] = useState(0);
  useEffect(() => { if (!answered || !rings) return; const t = window.setInterval(() => setSecs((s) => s + 1), 1000); return () => window.clearInterval(t); }, [answered, rings]);

  // keep what was said for the next exchange of this beat
  const choose = (id: string) => {
    if (chosen || picked) return;
    setChosen(id);
    const c = live.choices.find((x) => x.id === id);
    const mine: PhoneMsg[] = c && !c.choice.silent ? [yourMessage(c.label, `${live.id}.you`)] : [];
    THREADS.set(thread, [...msgs, ...mine]);
    window.setTimeout(() => onChoose(id), reduced ? 80 : 520);
  };
  const pickedId = picked?.choiceId ?? chosen;
  const pickedChoice = pickedId ? live.choices.find((x) => x.id === pickedId) : null;
  const sent: PhoneMsg[] = pickedChoice && !pickedChoice.choice.silent ? [yourMessage(pickedChoice.label, `${live.id}.you`)] : [];
  const leftOnRead = !!pickedChoice?.choice.silent;

  // a text or a post: first a wide look at where you are, then the camera pushes in to the phone
  const [wide, setWide] = useState(() => !reduced && (scene === "text" || scene === "feed") && before.length === 0);
  useEffect(() => {
    if (!wide) return;
    const w = window as unknown as { __storyPhoneHoldWide?: boolean };
    let t = 0;
    const go = () => { t = window.setTimeout(() => (w.__storyPhoneHoldWide ? go() : setWide(false)), 1300); };
    go();
    return () => window.clearTimeout(t);
  }, [wide]);

  // the camera
  const shot: Shot = wide ? "ring" : picked ? (scene === "call" && answered ? "ear" : "after")
    : !answered ? "ring" : scene === "video" ? "video" : scene === "call" ? "ear" : scene === "radio" ? "after" : "read";
  const live3dBehind = !no3d && !!where && !(scene === "video" && answered);
  const blurBehind = shot === "read" || shot === "video" || shot === "after";

  // FaceTime: his live 3D picture on the glass (one 3D picture at a time: the place behind is a still)
  const him = useMemo(() => (scene === "video" && personId && !no3d ? talk3dFor(career, personId, hisPlace(role), "solo") : null), [scene, career, personId, role, no3d]);

  const glass = (
    <div className="sp-glass" data-phone-app={scene} data-dark={!answered || scene === "video" || scene === "call" || scene === "radio" ? 1 : undefined} style={{ width: SCREEN.w, height: SCREEN.h, borderRadius: SCREEN.radius }}>
      <div className="sp-status"><b>{clockNow()}</b><span>▂▄▆ ◔ ▮</span></div>
      {!answered ? (
        <Incoming career={career} personId={personId} name={name} video={scene === "video"} silent={!!silent} onAnswer={() => setAnswered(true)} onIgnore={() => silent && choose(silent.id)} />
      ) : scene === "video" ? (
        <div className="sp-video" data-phone-video>
          {him ? <div className="sp-video-him"><TalkWorld3D talk={him} speaker="them" onFail={onFail} /></div> : <div className="sp-video-face"><StoryFace career={career} id={personId} size={200} /></div>}
          <div className="sp-video-name"><span className="dot">●</span> {name} · {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</div>
          <div className="sp-video-you" data-video-you>{inCar ? "🚗" : "🏠"}<small>You</small></div>
        </div>
      ) : scene === "call" || scene === "radio" ? (
        <OnCall name={name} secs={secs} radio={scene === "radio"} career={career} personId={personId} />
      ) : (
        <Thread scene={scene} name={name} career={career} personId={personId} msgs={msgs.slice(0, shown)} typing={typing} sent={sent} leftOnRead={leftOnRead}
          replies={!picked && !chosen && done ? { spoken, silent, onPick: choose } : null} />
      )}
    </div>
  );

  return (
    <div ref={boxRef} className={`sp sp-${scene} sp-shot-${shot}`} data-story-phone={scene} data-phone-shot={shot} data-phone-ready={done ? 1 : 0}>
      {/* where you are: the real 3D place (you alone), or its soft still */}
      <div className={`sp-place${blurBehind ? " sp-blur" : ""}`}>
        {live3dBehind && where ? <LivePlace3D career={career} area={where} place={place} personId={null} speaker="them" onFail={onFail} /> : <PlaceStill where={where} />}
      </div>
      {/* the phone, in your hand */}
      <div className="sp-box" style={{ transform: `translateX(-50%) scale(${fit})` }}>
        <div className="sp-held" style={{ transform: shotTransform(shot), transformOrigin: `${GLASS_MID.x}px ${GLASS_MID.y}px` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="sp-hand" src={HAND} alt="" draggable={false} />
          <div className="sp-screen" style={{ width: SCREEN.w, height: SCREEN.h, borderRadius: SCREEN.radius, transform: GLASS_MATRIX }}>
            {glass}
          </div>
        </div>
      </div>
      {/* a call, the radio and FaceTime: the talk as a transcript on screen, and your answers */}
      {!answered && ringNote && <div className="sp-ring-note" data-ring-note>{ringNote}</div>}
      {answered && shot === "ear" && <div className="sp-oncall-pill" data-oncall-pill><i>{inCar ? "🔊" : "📞"}</i>{name}{inCar ? " · on speaker" : ""} · {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</div>}
      {answered && !picked && (scene === "call" || scene === "radio" || scene === "video") && (
        <Transcript name={name} msgs={msgs.slice(0, shown).filter((m) => !ringLines.includes(m))} typing={typing} sent={sent} said={leftOnRead}
          replies={!picked && !chosen && done ? { spoken, silent, onPick: choose } : null} chosen={chosen} video={scene === "video"} />
      )}
    </div>
  );
}

// ── The apps on the glass ───────────────────────────────────────────────────

function Incoming({ career, personId, name, video, silent, onAnswer, onIgnore }: { career: CareerState; personId: string; name: string; video: boolean; silent: boolean; onAnswer: () => void; onIgnore: () => void }) {
  return (
    <div className="sp-incoming" data-phone-ringing>
      <div className="sp-incoming-top">
        <div className="sp-ring-face">{personId ? <StoryFace career={career} id={personId} size={132} /> : <span>?</span>}</div>
        <div className="sp-incoming-name">{name}</div>
        <div className="sp-incoming-sub">{video ? "FaceTime video…" : "mobile · calling…"}</div>
      </div>
      <div className="sp-incoming-btns">
        {silent && (
          <button type="button" className="sp-round red" onClick={onIgnore} data-phone-ignore><i>✕</i><span>Let it ring</span></button>
        )}
        <button type="button" className="sp-round green" onClick={onAnswer} data-phone-answer><i>{video ? "🎥" : "📞"}</i><span>Answer</span></button>
      </div>
    </div>
  );
}

function OnCall({ name, secs, radio, career, personId }: { name: string; secs: number; radio: boolean; career: CareerState; personId: string }) {
  return (
    <div className="sp-oncall" data-phone-oncall>
      <div className="sp-ring-face small">{radio ? <span>📻</span> : personId ? <StoryFace career={career} id={personId} size={96} /> : <span>?</span>}</div>
      <div className="sp-incoming-name">{radio ? "Local radio" : name}</div>
      <div className="sp-incoming-sub">{radio ? "● Live" : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`}</div>
      {radio && <div className="sp-wave" aria-hidden>{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ animationDelay: `${(i * 97) % 700}ms` }} />)}</div>}
    </div>
  );
}

interface Replies { spoken: ReturnType<typeof spokenChoices>; silent: ReturnType<typeof silentChoice>; onPick: (id: string) => void }

function Thread({ scene, name, career, personId, msgs, typing, sent, leftOnRead, replies }: {
  scene: PhoneScene; name: string; career: CareerState; personId: string; msgs: PhoneMsg[]; typing: boolean; sent: PhoneMsg[]; leftOnRead: boolean; replies: Replies | null;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const all = [...msgs, ...sent];
  useEffect(() => { const el = scroller.current; if (el) el.scrollTop = el.scrollHeight; }, [all.length, typing, !!replies]);
  const feed = scene === "feed";
  // the feed: the scene's words are the post; anything they say after is a message under it
  // the post is the scene's words; the line that carries their message ("A message from him: …") goes with it
  const lineOf = (m: PhoneMsg) => m.key.split(".").slice(0, 2).join(".");
  const themLine = all.find((m) => m.who === "them");
  const post = feed ? all.filter((m) => m.who === "sys" && !m.key.endsWith(".you") && (!themLine || lineOf(m) !== lineOf(themLine))) : [];
  const rest = feed ? all.filter((m) => !post.includes(m)) : all;
  const lastThem = [...rest].reverse().find((m) => m.who === "them");
  return (
    <div className="sp-app" data-phone-thread>
      <div className="sp-head">
        {feed ? <b className="sp-feed-logo">Feed</b> : <>
          <span className="sp-back">‹</span>
          <div className="sp-head-face">{personId ? <StoryFace career={career} id={personId} size={44} /> : <span>?</span>}</div>
          <b>{name}</b>
        </>}
      </div>
      <div ref={scroller} className="sp-msgs">
        {feed && post.length > 0 && (
          <div className="sp-post" data-phone-post>
            <div className="sp-post-by">{personId ? <StoryFace career={career} id={personId} size={36} /> : null}<b>{name}</b><span>· now</span><span className="sp-post-likes">♥ 4.8k</span></div>
            {post.map((m) => <p key={m.key}>{m.text}</p>)}
          </div>
        )}
        {rest.map((m) => (
          m.who === "sys" ? <div key={m.key} className="sp-sys">{m.text}</div>
            : <div key={m.key} className={`sp-bub ${m.who}`} data-bubble={m.who}>{m.text}</div>
        ))}
        {sent.length > 0 && <div className="sp-receipt">Delivered</div>}
        {leftOnRead && lastThem && <div className="sp-receipt them" data-left-on-read>Read {clockNow()}</div>}
        {typing && <div className="sp-bub them sp-typing" data-typing><i /><i /><i /></div>}
      </div>
      {replies && (
        <div className="sp-replies" data-phone-replies>
          {replies.spoken.map((c, i) => {
            const quoted = /^["“][\s\S]*["”]$/.test(c.label.trim());
            const look = TONE_LOOK[c.choice.tone ?? "calm"];
            return (
              <button key={c.id} type="button" className={`sp-reply${quoted ? "" : " act"}`} style={{ "--tone": look.color, animationDelay: `${i * 80}ms` } as React.CSSProperties}
                data-choice={c.id} disabled={!!c.locked} onClick={() => replies.onPick(c.id)}>
                <span>{quoted ? c.label.trim().slice(1, -1) : c.label}{(c.costText.length > 0 || c.locked) && <small>{[...c.costText, ...(c.locked ? [c.locked] : [])].join(" · ")}</small>}</span>
                <em>{look.word}</em>
              </button>
            );
          })}
          {replies.silent && (
            <button type="button" className="sp-reply quiet" data-choice={replies.silent.id} data-silent onClick={() => replies.onPick(replies.silent!.id)}>
              <span>{scene === "feed" ? "Scroll on" : "Leave it on read"}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── On screen: the call's transcript ────────────────────────────────────────

function Transcript({ name, msgs, typing, sent, said, replies, chosen, video }: { name: string; msgs: PhoneMsg[]; typing: boolean; sent: PhoneMsg[]; said: boolean; replies: Replies | null; chosen: string | null; video: boolean }) {
  const all = [...msgs, ...sent];
  // the last few lines; older ones fade (the newest is the brightest)
  const tail = all.slice(-4);
  return (
    <div className={`sp-tx${video ? " video" : ""}`} data-phone-transcript>
      <div className="sp-tx-lines">
        {tail.map((m, i) => (
          <div key={m.key} className={`sp-tx-line ${m.who}`} style={{ opacity: i === tail.length - 1 ? 1 : 0.62 }}>
            {m.who !== "sys" && <b>{m.who === "you" ? "You" : name}</b>}
            <span>{m.who === "sys" ? m.text : `“${m.text}”`}</span>
          </div>
        ))}
        {typing && <div className="sp-tx-line them" data-typing><b>{name}</b><span className="sp-tx-dots"><i /><i /><i /></span></div>}
        {said && <div className="sp-tx-line sys"><span>You say nothing.</span></div>}
      </div>
      {replies && (
        <div className="sp-tx-replies" data-phone-replies>
          {replies.spoken.map((c, i) => {
            const look = TONE_LOOK[c.choice.tone ?? "calm"];
            const chips = [...c.costText, ...(c.locked ? [c.locked] : [])];
            return (
              <button key={c.id} type="button" className="dd-line dd-rise" style={{ "--tone": look.color, animationDelay: `${i * 90}ms` } as React.CSSProperties}
                data-state={chosen ? (chosen === c.id ? "picked" : "other") : undefined} data-choice={c.id} disabled={!!c.locked} onClick={() => replies.onPick(c.id)}>
                <span>{c.label}{chips.length > 0 && <span className="c">{chips.join(" · ")}</span>}</span>
                <span className="t">{look.word}</span>
              </button>
            );
          })}
          {replies.silent && (
            <button type="button" className="dd-silence dd-rise" data-choice={replies.silent.id} data-silent onClick={() => replies.onPick(replies.silent!.id)}>
              <span className="dots">…</span><small>Say nothing</small>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
