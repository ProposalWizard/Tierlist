"use client";
/**
 * A STORY BEAT IN ITS REAL 3D PLACE (job H, Harry 28 Nov 2026: "just needs everything to be in FULL
 * 3D"). No flat drawn scenes: the place word (lib/star/life/places.ts) picks the 3D area that IS that
 * place, every one an existing 3D system used read-only:
 *  - director → TalkWorld3D (the cut-scene director's sets: he walks up to you, the talk camera, the
 *    hand-over to a cut scene);
 *  - office → Office3D, the manager's live talk stage (for anyone else in an office: the director's);
 *  - home → Home3D, your real house, the person round as its guest (its living house: lib/star/world3d/houseLife.ts);
 *  - world → the world kit's compound, canteen, reception or gym, the person in it; you walk up to him;
 *  - drive → Drive3D, you in your car on the road.
 * `personId` null: you alone in the place (your phone goes; or she has no 3D body yet).
 */
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CareerState, SquadPlayer } from "@/lib/star/types";
import type { Area3D } from "@/lib/star/life/places";
import { roleOf, personInfo } from "@/lib/star/life/people";
import { NO_3D_BODY, talk3dFor, demoHandshake, withCutScene } from "@/lib/star/life/talk3d";
import { isWomanPerson } from "@/lib/star/life/women";
import { kitsOf } from "@/lib/star/kits";
import { storyTalkOptions } from "@/lib/star/world3d/storyPlaces/cast";
import type { WorldController } from "@/lib/star/world3d/testScene";
import type { HomeController } from "@/lib/star/home3d/scene";
import type { TalkStage } from "../talk/talkStage";

const TalkWorld3D = dynamic(() => import("./TalkWorld3D"), { ssr: false });
const Office3DCareer = dynamic(() => import("../Office3D").then((m) => m.Office3DCareer), { ssr: false });
const Home3D = dynamic(() => import("../Home3D"), { ssr: false });
const Drive3D = dynamic(() => import("../Drive3D"), { ssr: false });
const StoryPlace3D = dynamic(() => import("./StoryPlace3D"), { ssr: false });

const ready = (k: string) => { (window as unknown as Record<string, boolean>)[k] = true; (window as unknown as { __place3dReady?: string }).__place3dReady = k; };

/** The world kit's place, with him in it; you walk up to him once it is built. */
function WorldTalk3D({ career, place, personId, onFail, stage }: { career: CareerState; place: "compound" | "canteen" | "reception" | "gym"; personId: string | null; onFail?: () => void; stage?: TalkStage }) {
  useEffect(() => { stage?.setReady(false); return () => stage?.setReady(null); }, [stage]);
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready">("loading");
  const failRef = useRef(onFail); failRef.current = onFail;
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let gone = false, ctrl: WorldController | null = null;
    const club = career.player.club;
    const kit = kitsOf(club, career.clubKits?.[club]).home;
    const role = personId ? roleOf(personId) : "";
    const info = personId ? personInfo(career, personId) : null;
    // who to walk up to: a team-mate (or a friend) is cast as the place's team-mate; the compound's own staff
    // and the canteen's chef are already there
    const staffId = place === "compound" && (role === "kitman" || role === "coach") ? `staff-${role}` : place === "reception" ? "staff-reception" : null;
    const mate = personId && !staffId ? { id: personId, name: info?.short ?? "Mate", number: 8 } : null;
    const others = (career.squad ?? []).filter((p) => p.id !== personId && p.position !== "GK").slice(0, 3).map((p, i) => ({ id: p.id, name: p.shortName || p.name, number: [14, 21, 6][i] }));
    const go = window.setTimeout(() => import("@/lib/star/world3d/testScene").then(({ startWorld3d }) => startWorld3d(el, {
      onCard: () => {}, onContextLost: () => { if (!gone) failRef.current?.(); },
    }, { place, kit, number: career.squadNumber ?? 9, club, mates: mate ? [mate, ...others] : others, chat: () => null, sky: "day" }))
      .then((c) => {
        if (gone) { c.dispose(); return; }
        ctrl = c; setState("ready"); ready("__world3dTalkReady"); stage?.setReady(true);
        // you walk up to him (the kit's own walk-up and talk camera)
        const target = staffId ?? mate?.id;
        if (target) window.setTimeout(() => { if (!gone) ctrl?.tapId(target); }, 600);
      })
      .catch((e) => { console.warn("[story 3D place] world kit:", e); if (!gone) failRef.current?.(); }), 0);
    return () => { gone = true; window.clearTimeout(go); ctrl?.dispose(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, personId]);
  return (
    <div className="absolute inset-0" style={{ background: "#0b0d12" }} data-world-talk={state}>
      <div ref={host} className="absolute inset-0" />
      {state === "loading" && <div className="absolute inset-0 grid place-items-center text-[12px] font-bold text-white/70">Walking in…</div>}
    </div>
  );
}

/** Swing the house's follow camera round (over your shoulder at him), lower and wider, until the guest
 *  is near the middle of an upright phone, above the talk's words. The swing's size comes from where you
 *  both are; its direction is measured (four tried, the one leaving him ~12° off the middle kept, over
 *  your shoulder: dead centre is behind your head).
 *  Starter studio, 28 Nov: unswung he was at the frame's edge under the words. */
async function frameGuest(c: HomeController, guestId: string) {
  const who = (c.lifeDebug?.()?.people as { id: string; x: number; z: number }[] | undefined)?.find((p) => p.id === guestId);
  if (!who) return;
  const off = () => {
    const cam = c.cameraPose();
    const a = Math.atan2(cam.look[2] - cam.pos[2], cam.look[0] - cam.pos[0]);
    const b = Math.atan2(who.z - cam.pos[2], who.x - cam.pos[0]);
    let d = ((b - a) * 180) / Math.PI;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  };
  // the camera eases, so each try gets time to settle before it is measured
  const wait = () => new Promise((r) => window.setTimeout(r, 2200));
  const set = (turn: number) => c.setEdit({ views: { follow: { turn, rise: -1.25, lens: 18, dist: 0.85 } } });
  // the swing that puts the camera behind you on the line from him through you (0.8 of it: you stay in the edge)
  const cam = c.cameraPose(), me = c.where();
  let need = ((Math.atan2(me.z - who.z, me.x - who.x) - Math.atan2(cam.pos[2] - cam.look[2], cam.pos[0] - cam.look[0])) * 180) / Math.PI;
  while (need > 180) need -= 360;
  while (need < -180) need += 360;
  const size = Math.min(60, Math.abs(need) * 0.8);
  // aim for him ~12° off the middle: over your shoulder, not hidden behind your head (dead centre is behind you)
  const score = (x: number) => Math.abs(Math.abs(x) - 12);
  let turn = 0, d = off();
  for (const t of [size, -size, size * 0.6, -size * 0.6]) {
    set(t); await wait();
    const nd = off();
    if (score(nd) < score(d)) { turn = t; d = nd; }
  }
  set(turn); await wait();
  (window as unknown as { __home3dFrame?: unknown }).__home3dFrame = { turn, off: d };
}

/** Your house, with him round as its guest (the living house's first team-mate is him). */
function HomeTalk3D({ career, personId, stage }: { career: CareerState; personId: string | null; stage?: TalkStage }) {
  useEffect(() => { stage?.setReady(false); return () => stage?.setReady(null); }, [stage]);
  const guestCareer = useMemo<CareerState>(() => {
    if (!personId) return career;
    const info = personInfo(career, personId);
    const rest = (career.squad ?? []).filter((p) => p.id !== personId);
    const him = (career.squad ?? []).find((p) => p.id === personId)
      ?? ({ id: personId, name: info?.name ?? "Guest", shortName: info?.short, position: "CM", overall: 60, age: 50 } as unknown as SquadPlayer);
    return { ...career, squad: [him, ...rest] };
  }, [career, personId]);
  return (
    // the picture runs 40% above the screen's top, so its middle (where the house's camera puts him) sits a
    // third of the way down, above the talk's words, not behind them (a seated guest is at the middle)
    <div className={personId ? "absolute inset-x-0 bottom-0 top-[-40%]" : "absolute inset-0"} data-home-talk>
      <Home3D career={guestCareer} onBack={() => {}} embedded chrome={false} living house="new"
        onReady={(c) => {
          ready("__home3dTalkReady");
          (window as unknown as { __home3dCtrl?: unknown }).__home3dCtrl = c; // test pages: the stills driver reads it
          // the house's own visitors (lib/star/life/dayPlan.ts): he is round, in the lounge (the test page asks
          // for it with ?visit=crowd1, the house's own switch); you go in and walk up to him (houseLife's talk shot)
          const ids = c.rooms().map((r) => r.id);
          const room = ids.includes("lounge") ? "lounge" : ids[0];
          void (async () => {
            if (room && c.room() !== room) await c.goToRoom(room);
            stage?.setReady(true);
            if (!personId) return;
            for (let i = 0; i < 24; i++) {
              if (c.tapThing?.(`guest-mate:${personId}`)) {
                // the house's follow camera sits high behind you and, on an upright phone, leaves a seated guest
                // at the edge, under the words: once you're by him, swing it round to the far side of you from him,
                // lower and wider, through the house's own view hook (setEdit, the 3D Scene Editor's; Home3D untouched)
                await new Promise((r) => window.setTimeout(r, 2500));
                await frameGuest(c, `guest-mate:${personId}`);
                (window as unknown as { __home3dTalkTo?: boolean }).__home3dTalkTo = true; return;
              }
              await new Promise((r) => window.setTimeout(r, 700));
            }
          })();
        }} />
    </div>
  );
}

/** You in your car on the road (the drive, no call, no event, no sound). */
function DriveTalk3D({ career, stage }: { career: CareerState; stage?: TalkStage }) {
  // (the road has no word for "I am on": its first picture is up well inside this)
  useEffect(() => { stage?.setReady(false); const id = window.setTimeout(() => stage?.setReady(true), 2500); return () => { window.clearTimeout(id); stage?.setReady(null); }; }, [stage]);
  const club = career.player.club;
  const kit = kitsOf(club, career.clubKits?.[club]).home;
  const mate = (career.squad ?? []).find((p) => p.position !== "GK");
  return (
    <div className="absolute inset-0" data-drive-talk>
      <Drive3D clean options={{ car: "hatch", leg: "in", mode: "lanes", call: "none", event: "none", sound: false, seed: 3, kit, names: { mate: mate?.shortName ?? "Mate", mate2: "Mate", car: "hatch", club } }} />
    </div>
  );
}

export interface LivePlace3DProps {
  career: CareerState;
  area: Area3D;
  /** The place word (the director's set and his walk-up read it). */
  place: string;
  /** Who you talk to; null = you alone with your phone. */
  personId: string | null;
  /** Alone, and it is not your phone: you, taking the place in. */
  noPhone?: boolean;
  speaker: "them" | "you";
  onFail?: () => void;
  /** Test page: after the answer, the stand-in cut scene in the same scene (talk3d.ts withCutScene). */
  demoCut?: boolean;
  /** The words over it (talk/talkStage.ts). */
  stage?: TalkStage;
}

/** The 3D area for a beat; null when the area cannot be shown (the caller shows no picture). */
export default function LivePlace3D({ career, area, place, personId, speaker, onFail, demoCut, stage, noPhone }: LivePlace3DProps) {
  const role = personId ? roleOf(personId) : "";
  // a role with no 3D body (none since job U): the place, with you in it
  const who = personId && !personId.startsWith("oneoff:") && !NO_3D_BODY.has(role) ? personId : null;
  // somebody to talk to at your house or in the training ground's rooms: the talk's own picture of that place, where he
  // has a face (talk3d.ts roomSetFor). The areas' own pictures stay for the places it has no set for, and for you alone.
  if (who && (area.kind === "home" || area.kind === "world" || area.kind === "story")) {
    const t = talk3dFor(career, who, place);
    if (t) return <TalkWorld3D talk={t} speaker={speaker} stage={stage} onFail={onFail} />;
  }
  // on your own with words to read: the same picture of the place as when somebody is there
  if (!who && noPhone && stage && (area.kind === "home" || area.kind === "world" || area.kind === "story")) {
    const t = talk3dFor(career, "", place, "here");
    if (t) return <TalkWorld3D talk={t} speaker={speaker} stage={stage} onFail={onFail} />;
  }
  const guest = who && !((area.kind === "home" || area.kind === "world") && isWomanPerson(career, who)) ? who : null;
  // (a talk with words over it is always the director's: its people have faces, and it knows where the heads are)
  if (!stage && !demoCut && role === "manager" && (area.kind === "office" || (area.kind === "director" && area.set.location === "office"))) {
    return <Office3DCareer career={career} speaker={speaker === "you" ? "you" : "boss"} onFail={onFail} style={{ position: "absolute", inset: 0 }} />;
  }
  if (area.kind === "director" || area.kind === "office") {
    const base = who ? talk3dFor(career, who, place) : talk3dFor(career, "", place, noPhone ? "here" : "alone");
    const talk = base && demoCut && who ? withCutScene(base, demoHandshake(base)) ?? base : base;
    if (!talk) return null;
    return <TalkWorld3D talk={talk} speaker={speaker} stage={stage} cutScene={!!demoCut && speaker === "you"} onFail={onFail} />;
  }
  if (area.kind === "home") return <HomeTalk3D career={career} personId={guest} stage={stage} />;
  // job N's story places: the place built for the story, him at his spot, the talk's two-person camera on whoever speaks
  if (area.kind === "story") return <StoryTalk3D career={career} place={area.place} personId={who} speaker={speaker} stage={stage} />;
  if (area.kind === "world") return <WorldTalk3D career={career} place={area.place} personId={guest} onFail={onFail} stage={stage} />;
  return <DriveTalk3D career={career} stage={stage} />;
}

/** A story place (job N, lib/star/world3d/storyPlaces) with him at his spot; the camera holds on whoever speaks. */
function StoryTalk3D({ career, place, personId, speaker, stage }: { career: CareerState; place: import("@/lib/star/world3d/storyPlaces/plan").StoryPlaceId; personId: string | null; speaker: "them" | "you"; stage?: TalkStage }) {
  useEffect(() => { stage?.setReady(false); return () => stage?.setReady(null); }, [stage]);
  const opts = useMemo(() => storyTalkOptions(career, place, personId), [career, place, personId]);
  const lead = opts.people[0]?.id ?? null;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <StoryPlace3D embedded bare opts={opts} hold={lead ? { with: lead, who: speaker === "you" ? "you" : "him" } : null} onReady={() => stage?.setReady(true)} onClose={() => {}} />
    </div>
  );
}
