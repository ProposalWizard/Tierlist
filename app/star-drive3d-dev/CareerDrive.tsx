"use client";

/**
 * THE CAREER'S DRIVE, ON THE TEST PAGE (?career=1; free driving, 3 Dec 2026). The real career screen
 * (components/star/DriveToTraining.tsx) with a made-up Arsenal career, so the whole trip can be checked without
 * a save: your house → the training compound → "‹ Drive home" → the map → the high street. Where the career
 * would open another screen (the garden, the casino, the gym) this page says so; the high street opens the real
 * 3D shopping street and the gym door opens the real 3D gym. ?leg=in|compound|back. Nothing is saved.
 *
 * PLACES A STORY ADDS (3 Dec 2026; lib/star/life/mapMissions.ts). With ?career=1:
 *   ?open=kart-track|cage-pitch|park-pitch|town-mural|statue-plinth (commas for several): a story has just opened
 *     that place for good; the map opens and it rises ("New: Your kart track").
 *   ?mission=studio: the screen-test story is under way and you said yes: its studio is on the map with a deadline
 *     (the real story; getting out there plays its scene). ?mission=<a place id> (hotel, restaurant, hospital,
 *     office-block, park, tv-studio): a plain temporary place with no story, two weeks.
 *   ?seen=1: the map has already shown them (no rising). ?expire=1: their time is up; the map shows them leaving.
 *   ?at=<place key>: you start in your car at that place's bay (kart-track, m-po-2-studio, m-hotel …).
 *   ?map=1: the full map opens as the drive starts.
 */
import type { Quality3d } from "@/lib/star/three3d/quality";
import { useEffect, useMemo, useRef, useState } from "react";
import DriveToTraining, { type StoryBeatAt } from "@/components/star/DriveToTraining";
import Street3D from "@/components/star/Street3D";
import { StoryScreen, useStory } from "@/components/star/life/StoryPlayer";
import Gym3D from "@/components/star/Gym3D";
import { makeInitialCareer } from "@/lib/star/careerFlow";
import { PREMIER_LEAGUE_CLUBS } from "@/lib/star/clubs";
import type { CareerState, StarPlayer } from "@/lib/star/types";
import { arcById } from "@/lib/star/life/arcBook";
import { placeFor } from "@/lib/star/life/places";
import { forceBeat } from "@/lib/star/life/arcs";
import { autoBeat } from "@/lib/star/life/talk";
import { jumpTo, storyCareer } from "@/lib/star/life/storyPlay";
import { cloneLife, lifeOf } from "@/lib/star/life/director";
import { lifeWeek } from "@/lib/star/life/people";
import { grantUnlocks } from "@/lib/star/life/unlocks";
import { dropMission, mapInputs, markShown, syncMap } from "@/lib/star/life/mapMissions";
import { PLACE_DEF_BY_ID } from "@/lib/star/drive3d/placeDefs";
import { drove, transferNow, withTowns } from "@/lib/star/towns/devCareer";
import { syncTowns } from "@/lib/star/towns/towns";
import { mulberry32 } from "@/lib/star/season";

const PUNDIT = "arc-the-pundit-offer";

export interface CareerDriveFlags {
  open?: string | null; mission?: string | null; seen?: boolean; expire?: boolean; at?: string | null; map?: boolean;
  /** TOWNS (3 Dec 2026): ?move=1 you have just signed for Aston Villa (moving day plays) · ?towns=3 a career that has
   *  lived in three towns · ?fog=0 no fog of war. */
  move?: boolean; towns?: number; fog?: boolean;
  /** ?q=low|medium|high: the drive's 3D quality (else the device's own setting, which is Low on a machine with no graphics card). */
  q?: Quality3d;
  /** ?upkeep=0..4: how well kept the streets are (towns v2: lib/star/drive3d/upkeep.ts), in place of the career's own. */
  upkeep?: number;
  /** ?club=: the made-up career plays for this club (its own town: towns v2). */
  club?: string;
}

/** The made-up career for the flags above. */
function careerFor(f: CareerDriveFlags): CareerState {
  const arc = arcById(PUNDIT);
  let c: CareerState;
  if (f.mission === "studio" && arc) {
    // the real story: the agent rings, you say yes ("Sunday, seven. I'll be there in a suit.")
    c = { ...storyCareer(arc).career, player: { ...storyCareer(arc).career.player, club: "Arsenal" } };
    const o = forceBeat(c, PUNDIT, "po-1-offer");
    const yes = o && autoBeat(o.career, PUNDIT, "po-1-offer", { rng: mulberry32(7), pick: () => 0 });
    if (yes) c = yes.career;
  } else {
    const player = { firstName: "Test", lastName: "Driver", age: 18, skinTone: "light", club: f.club || "Arsenal", clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
    c = { ...makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS]), unlocks: undefined } as CareerState;
  }
  // towns: a career that has lived in several, and / or one that has just signed for a new club
  if (f.towns && f.towns > 1) c = withTowns(c, f.towns);
  if (f.move) { c = drove(syncTowns(c), 700); c = transferNow(c, "Aston Villa"); }
  if (f.open) { const life = cloneLife(lifeOf(c)); grantUnlocks(life, f.open.split(",")); c = { ...c, life }; }
  if (f.mission && f.mission !== "studio" && PLACE_DEF_BY_ID.has(f.mission)) c = dropMission(c, { place: f.mission, weeks: 2, by: "Be there by Thursday" }) ?? c;
  c = syncMap(c);
  if (f.seen || f.expire || f.at) { const m = mapInputs(c); c = markShown(c, { fresh: [...m.fresh, ...m.places.filter((p) => p.fresh).map((p) => p.key ?? "")], gone: [] }); }
  if (f.expire) {
    // time passes: the promise breaks, the weeks run out
    c = f.mission === "studio" ? jumpTo(c, lifeWeek(c) + 4, PUNDIT, mulberry32(5)).career : { ...c, week: c.week + 4 };
    c = syncMap(c);
  }
  return c;
}

/** A story's scene at its place on the map: the game's own story screens, then back to the car. */
function MissionScene({ arc, beat, career, onCareer, onDone }: StoryBeatAt) {
  const [c, setC] = useState(career);
  const set = (n: CareerState) => { setC(n); onCareer(n); };
  const rng = useRef(mulberry32(20261203));
  const facts = useMemo(() => ({ lastRating: 6.4, lastLost: false, lastWon: false, lastGoals: 0 }), []);
  const story = useStory({ career: c, setCareer: set, rng: () => rng.current(), facts, toast: () => {} });
  const opened = useRef(false), seen = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    if (!story.act.openAt(arc, beat, career)) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (story.view) seen.current = true;
    else if (seen.current) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story.view]);
  // the beat's place has no 3D set yet (a studio, a ward: lib/star/life/places.ts area null): the plain story card,
  // not the 3D living room the story player falls back to (you have just driven to the studio)
  const has3d = useMemo(() => { const w = arcById(arc)?.beats.find((b) => b.id === beat)?.event.place ?? ""; return !!placeFor(w).def.area; }, [arc, beat]);
  if (!story.view) return null;
  return <div data-mission-scene={beat} className="star-root" style={{ position: "absolute", inset: 0, overflowY: "auto", background: "#05070d", color: "#fff" }}><StoryScreen story={story} career={c} facts={facts} setCareer={set} stages world3d={has3d} /></div>;
}

export default function CareerDrive({ start: start0, flags = {} }: { start: "in" | "compound" | "back"; flags?: CareerDriveFlags }) {
  const first = useMemo<CareerState>(() => careerFor(flags), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [career, setCareer] = useState(first);
  const [at, setAt] = useState<string | null>(null);
  // The gym is the real 3D gym, as the career wires it ("‹ Outside" brings you back to the compound), so the
  // tap-to-move check (scripts/star-sandbox/tap-to-move.mjs) can walk in and out of it.
  const [start, setStart] = useState(start0);
  if (at === "gym") return <Gym3D career={career} backLabel="Outside" onBack={() => { setStart("compound"); setAt(null); }} onCareer={setCareer} />;
  if (at === "highstreet") return <Street3D career={career} arrive="gate" onBack={() => setAt("the garden (Back from the street)")} onDoor={(id) => setAt(`the ${id} (the career opens it)`)} />;
  if (at) return <div data-career-went style={{ position: "fixed", inset: 0, display: "grid", placeItems: "center", background: "#0b0d12", color: "#fff", fontWeight: 900, fontSize: 20, textAlign: "center", padding: 24 }}>The career opens: {at}</div>;
  return (
    <DriveToTraining key={start} career={career} start={flags.at ? "back" : start} startAt={flags.at ?? undefined} openMap={flags.map} onCareer={setCareer} noFog={flags.fog === false} quality={flags.q} upkeep={flags.upkeep}
      onGym={() => setAt("gym")} onDrills={() => setAt("the training pitch's drills")} onBack={() => setAt("the training page")}
      onFork={(f) => setAt(f === "home" ? "the garden" : f === "casino" ? "the casino" : "the shop")}
      onHighStreet={() => setAt("highstreet")}
      storyBeat={(p) => <MissionScene key={`${p.arc}|${p.beat}`} {...p} />} />
  );
}
