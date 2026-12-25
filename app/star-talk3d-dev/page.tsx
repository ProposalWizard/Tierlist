"use client";

/**
 * STORY TALKS IN 3D — the test page (job H, Harry 28 Nov 2026: "every convo (or a lot of them) should
 * be in 3D with a real person, or at least 50/50; maybe some can happen while scrolling your phone or
 * on a call then leading to stuff; maybe some can be screens").
 *
 * A few retagged beats, played the new ways on a sample career inside a phone-sized box:
 *  - 3d: you and him face to face in the story's place (lib/star/life/talk3d.ts on the cut-scene
 *    director, imported not edited; components/star/life/TalkWorld3D.tsx behind Telltale);
 *  - phone, then meet: a call first, then the next beat of the same story in person, in 3D;
 *  - the tactics board: the gaffer asks you to play left back (components/star/life/GameScreens.tsx).
 * Stories stay off in the real career (lib/star/life/flag.ts). Nothing is saved.
 *
 * The box is a phone, a phone on its side or a computer screen (three buttons): the talk looks different on each.
 * URL: ?play=<n> plays the n-th button at once · ?shot=1 fills the whole window, as in the game (stills, the
 * checker) · ?arc=<id>&beat=<id> opens any beat · window.__talkTest.open(arc, beat) does the same later.
 */
import { useEffect, useRef, useState } from "react";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage, Panel, Btn, Note } from "@/components/admin/broadcast/BroadcastPage";
import { pitchFont } from "@/components/star/ui/pitchFont";
import "@/components/star/ui/pitchLook.css";
import "@/components/star/ui/flat.css";
import "@/components/star/ui/glassLook.css";
import { StoryScreen, useStory } from "@/components/star/life/StoryPlayer";
import { makeInitialCareer } from "@/lib/star/careerFlow";
import { NATIONAL_LEAGUE_CLUBS } from "@/lib/star/clubs";
import { mulberry32 } from "@/lib/star/season";
import { autoPlay } from "@/lib/star/life/sim";
import { arcById, beatOf } from "@/lib/star/life/arcBook";
import type { CareerState, StarPlayer } from "@/lib/star/types";
import type { FactOverride } from "@/lib/star/life/facts";

/** What the page plays: a beat, or a beat and then the next one (the phone leading to a meeting). */
const PLAYS: { label: string; arc: string; beat: string; then?: string; note: string; cut?: boolean; /** where you are when the phone goes (job P) */ at?: string }[] = [
  { label: "Den walks up (training ground)", arc: "arc-hundred-balls", beat: "b1-the-offer", note: "The kit man's first beat: he walks over the training ground to you, then talks." },
  { label: "The canteen", arc: "arc-bar-for-breakfast", beat: "brk-1d-deep", note: "The compound's own 3D canteen; you walk up to him." },
  { label: "At home", arc: "arc-dads-last-note", beat: "dln-1-book", note: "Your real 3D house; your dad is round." },
  { label: "Video call while driving", arc: "arc-unsettled", beat: "agl-1-call", note: "Him in 3D in his office; you small in the corner, in your 3D car." },
  { label: "The gaffer's office", arc: "arc-brothers-trial", beat: "bro-2-gaffer", note: "The manager's office stage, inside a story." },
  { label: "The tunnel", arc: "arc-the-tunnel", beat: "tun-1-tunnel", note: "Their centre half walks up to you in the tunnel." },
  { label: "Phone, then meet", arc: "arc-brothers-trial", beat: "bro-1-ask", then: "bro-2-gaffer", note: "Your brother video-calls you at home; then you go and see the gaffer." },
  { label: "Talk → cut scene (hand-over)", arc: "arc-the-tunnel", beat: "tun-1-tunnel", cut: true, note: "Answer him and the same scene becomes a cut scene: the camera takes over, nobody moves, no black. (A stand-in handshake until job I's cut scenes are in.)" },
  { label: "Left back: the tactics board", arc: "arc-left-back", beat: "oop-1-ask", note: "Say yes and you really play left back next match." },
  { label: "A text, at home", arc: "arc-hundred-balls", beat: "b6b-letter", note: "You in your 3D house with your phone." },
  // job P: the phone beats on the 3D phone in your hand
  { label: "📱 Texts, in the car", arc: "arc-pe-teacher", beat: "pet-1-text", at: "driving", note: "The messages app on the 3D phone, pushed in; his texts arrive one by one; tap a reply bubble. (Played in the car for the test: the story's own place is home.)" },
  { label: "📱 Texts, on the sofa", arc: "arc-dont-post-me", beat: "sis-1-ask", note: "Your sister's texts on the 3D phone, in your 3D house. \"Leave it on read\" is saying nothing." },
  { label: "📞 A call", arc: "arc-the-reality-show", beat: "tvs-1-offer", note: "It rings in your hand; answer and it goes to your ear; the talk is a transcript on screen." },
  { label: "🎥 FaceTime", arc: "arc-the-kit-mans-goodbye", beat: "kg-1-call", note: "His live 3D picture on the phone's glass." },
  { label: "📰 A post on the feed", arc: "arc-the-nemesis", beat: "nem-4", note: "The feed app: the post, then his message under it." },
  { label: "📞 A call, in the car", arc: "arc-unsettled", beat: "agl-3-summer", at: "driving", note: "It rings in your hand in the car; answer and you are on speaker, the talk as a transcript." },
];

function sample(): CareerState {
  const player = { firstName: "Sam", lastName: "Carter", age: 22, skinTone: "light", club: NATIONAL_LEAGUE_CLUBS[2], clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
  const c = makeInitialCareer(player, [...NATIONAL_LEAGUE_CLUBS], "national_league");
  const squad = c.squad.map((p, i) => ({ ...p, age: p.age ?? [17, 29, 24, 31, 21, 26, 18, 33, 23, 27, 20, 25, 19, 30, 22, 28, 32, 24, 26, 21][i % 20], overall: p.overall ?? 58 + ((i * 7) % 20) }));
  const base = { ...c, squad, season: 3, week: 12, fame: 42, energy: 70, clubAppearances: 48, relationships: { ...c.relationships, boss: 58, team: 61, fans: 55 } };
  return autoPlay(base, 30, mulberry32(20261128));
}

export default function Talk3dDevPage() {
  const [career, setCareer] = useState<CareerState | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [then, setThen] = useState<[string, string] | null>(null);
  const [shot, setShot] = useState(false);
  const [cut, setCut] = useState(false);
  const [at, setAt] = useState<string | undefined>(undefined);
  const [shape, setShape] = useState<"phone" | "side" | "wide">("phone");
  const rng = useRef(mulberry32(20261128));
  const facts: FactOverride = { lastWon: true, lastLost: false, lastRating: 7.1, lastGoals: 1 };
  const story = useStory({ career, setCareer: (c) => setCareer(c), rng: () => rng.current(), facts, toast: (t) => setToast(t) });

  const play = (i: number, base?: CareerState) => {
    const p = PLAYS[i];
    const c = base ?? career;
    if (!p || !c) return;
    setThen(p.then ? [p.arc, p.then] : null);
    setCut(!!p.cut);
    setAt(p.at);
    story.act.openAt(p.arc, p.beat, c);
  };

  const openRef = useRef(story.act.openAt); openRef.current = story.act.openAt;
  useEffect(() => {
    const c = sample();
    setCareer(c);
    const q = new URLSearchParams(window.location.search);
    setShot(q.get("shot") === "1");
    const n = q.get("play"), arc = q.get("arc"), beat = q.get("beat");
    if (n !== null) setTimeout(() => play(Number(n), c), 0);
    else if (arc && beat) setTimeout(() => story.act.openAt(arc, beat, c), 0);
    (window as unknown as { __talkTest?: unknown }).__talkTest = { open: (a: string, b: string) => openRef.current(a, b, c) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The phone beat is done: the meeting it led to.
  useEffect(() => {
    if (story.view || !then || !career) return;
    const [a, b] = then;
    setThen(null);
    story.act.openAt(a, b, career);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story.view, then]);

  const phone = (
    <div className={`select-none star-root ${pitchFont.variable} star-look-pitch star-skin-glass`} data-talk3d-phone
      style={shot ? { position: "fixed", inset: 0, zIndex: 90, overflow: "hidden", background: "#05070d" }
        : { position: "relative", transform: "translateZ(0)", overflow: "hidden", width: "100%", margin: "0 auto", borderRadius: 18,
          ...(shape === "phone" ? { maxWidth: 390, height: "min(844px, calc(100dvh - 190px))" } : shape === "side" ? { maxWidth: 844, aspectRatio: "844 / 390" } : { aspectRatio: "16 / 10" }) }}>
      <div className="relative h-full overflow-hidden bg-[#05070d] text-white">
        {career && story.view ? <StoryScreen story={story} career={career} facts={facts} setCareer={setCareer} stages world3d demoCut={cut} phoneAt={at} />
          : <div className="grid h-full place-items-center px-8 text-center text-[13px] font-bold text-white/60">Pick a beat on the right.</div>}
      </div>
      {toast && <button type="button" onClick={() => setToast(null)} className="absolute bottom-6 left-1/2 z-[60] w-[86%] -translate-x-1/2 rounded-xl bg-black/85 px-3 py-2 text-[12px] font-bold text-white ring-1 ring-white/20">{toast}</button>}
    </div>
  );

  return (
    <BroadcastPage title="Story talks in 3D" sub="Face to face, on the phone, on the gaffer's board. A test: nothing here reaches a career." width={1100}>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 360px), 1fr))", alignItems: "start" }}>
        <div style={shape === "phone" ? undefined : { gridColumn: "1 / -1" }}>
          {!shot && (
            <div style={{ display: "flex", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
              {([["phone", "Phone"], ["side", "Phone on its side"], ["wide", "Computer"]] as const).map(([k, l]) => <Btn key={k} main={shape === k} onClick={() => setShape(k)}>{l}</Btn>)}
            </div>
          )}
          {phone}
        </div>
        {!shot && (
          <Panel title="Play a beat" note="Retagged beats, the new ways">
            <div style={{ display: "grid", gap: 8 }}>
              {PLAYS.map((p, i) => {
                const b = beatOf(arcById(p.arc)!, p.beat);
                return (
                  <div key={i}>
                    <Btn main={i === 0} onClick={() => play(i)}>{p.label}</Btn>
                    <Note>{p.note} · stage: {b?.stage}{b?.gameScreen ? ` (${b.gameScreen})` : ""}</Note>
                  </div>
                );
              })}
            </div>
            {career && <Note>You play {career.playAs ?? career.player.position}{career.life?.pa ? ` for ${career.life.pa[1]} more match${career.life.pa[1] === 1 ? "" : "es"}` : ""}.</Note>}
          </Panel>
        )}
      </div>
      {!shot && <PageGuide page="/star-talk3d-dev" corner="bottom-left" />}
    </BroadcastPage>
  );
}
