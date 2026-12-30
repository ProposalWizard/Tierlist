"use client";

/**
 * THE DRIVE TO TRAINING, IN THE CAREER (driving phase 2, 28 Nov 2026; behind the setting in
 * lib/star/drive3d/careerFlag.ts, OFF by default). Phase "drive-3d" in app/star-dev/page.tsx.
 *
 *   start "in":       the drive (components/star/Drive3D.tsx) → the real compound with the arrival
 *                     (components/star/World3D.tsx, options.arrive): you at your car; the gym door opens the gym
 *   start "compound": back at the compound from the gym (you at your car, no arrival)
 *   start "back":     the drive home, ending at the fork: Home / Casino / Shop
 *
 * At the compound, reception's and the canteen's doors open their rooms here (28 Nov 2026, lib/star/world3d/roomsPlace.ts):
 * the fade, the room, its "‹ Compound" back out of that same door. The canteen's lunch card changes the career (onCareer).
 *
 * PLACES A STORY ADDS (3 Dec 2026; lib/star/life/mapMissions.ts, docs/plans/FREE_DRIVE_AND_MAP.md): the map gets this
 * town's built places (the kart track …) and its temporary ones (a story's studio, with a deadline). Getting out at
 * one opens what it is for: the kart race, the place in 3D, or the story's scene (`storyBeat`); leaving it puts you
 * back in your car at that same bay.
 *
 * Dressed from the career: your best car (the shop's order; the Hatchback when you own none), your club's kit and
 * number, your team-mates' names, your wage (a speed camera's fine). Saved: only an event's small effect
 * (lib/star/drive3d/events.ts, through dilemmas.ts applyEffects). The calls change nothing yet.
 */
import type { Quality3d } from "@/lib/star/three3d/quality";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import type { CareerState } from "@/lib/star/types";
import Drive3D from "./Drive3D";
import World3D from "./World3D";
import TransitionClip from "./TransitionClip";
import { transitionsOn } from "@/lib/star/transitions/flag";
import { kitsOf } from "@/lib/star/kits";
import { baseIdOf } from "@/lib/star/shopData";
import { applyEffects } from "@/lib/star/dilemmas";
import { carFromShop, DRIVE_CARS } from "@/lib/star/drive3d/cars";
import { driveSeed, freeDriveOn } from "@/lib/star/drive3d/careerFlag";
import { unlocksOf } from "@/lib/star/life/unlocks";
import { mapPlaceForWord, type MapPlaceId } from "@/lib/star/drive3d/mapPlaces";
import { PLACE_DEF_BY_ID, type PlaceOpens } from "@/lib/star/drive3d/placeDefs";
import { arriveAt, mapInputs, markShown, placesInTown, syncMap } from "@/lib/star/life/mapMissions";
import { currentTown, moveShown, movingDay, syncTowns, townById, townList, withFog, type TownRec } from "@/lib/star/towns/towns";
import type { FogRec } from "@/lib/star/towns/fog";
import { TownTrip, type TownCard } from "./TownMove";
import { kartDrivers } from "@/lib/star/karting/drivers";
import { placeOptions } from "@/lib/star/world3d/storyPlaces/cast";
import type { StoryPlaceId } from "@/lib/star/world3d/storyPlaces/plan";
import { arcsOf } from "@/lib/star/life/arcs";
import { arcById } from "@/lib/star/life/arcBook";
import { PACKED_APP } from "@/lib/app/packed";
import { clockOf } from "@/lib/star/life/clock";
import type { DriveSceneOptions } from "@/lib/star/drive3d/scene";
import { mapForCareer } from "@/lib/star/neighbourhood/forCareer";
import type { ForkChoice } from "@/lib/star/drive3d/drive";
import type { SteerMode } from "@/lib/star/drive3d/car";
import type { WorldOptions } from "@/lib/star/world3d/testScene";
import { roomInfo, roomBack, type RoomId } from "@/lib/star/world3d/roomsPlan";

// the places you can get out at load only when you do
const KartRace = dynamic(() => import("./life/KartRace"), { ssr: false });
const StoryPlace3D = dynamic(() => import("./life/StoryPlace3D"), { ssr: false });

/** A story's scene at a place on the map: what the caller draws (the story player), and how it hands back. */
export interface StoryBeatAt { arc: string; beat: string; career: CareerState; onCareer: (c: CareerState) => void; onDone: () => void }

const STEER_KEY = "star-drive-steer";
const readSteer = (): SteerMode => { try { const v = localStorage.getItem(STEER_KEY); return v === "stick" || v === "tilt" ? v : "lanes"; } catch { return "lanes"; } };

export interface DriveToTrainingProps {
  career: CareerState;
  start: "in" | "compound" | "back";
  /** The career after an event's effect. */
  onCareer: (c: CareerState) => void;
  /** The compound's gym door. */
  onGym: () => void;
  /** The compound's "Drills" button: the 3D training pitch's drills. */
  onDrills?: () => void;
  /** The end of the drive home: where the fork took you. */
  onFork: (f: ForkChoice) => void;
  /** Back out of the compound without driving (the corner pill's long way round is "Drive home"). */
  onBack: () => void;
  /** Where that is: "Garden" when you set off from the garden's gate. */
  backLabel?: string;
  /**
   * The transition clip from the garden (Settings → "Transition clips", lib/star/transitions): you walk to your
   * car and get in while the drive loads under it. Called when it has handed over.
   */
  clip?: () => void;
  /** Free driving: you got out at the high street (the 3D shopping street). Absent: the shop, as the fork's "Shop". */
  onHighStreet?: () => void;
  /**
   * You got out at a story's place (a temporary mission): draw its scene. Absent (stories are off in this career):
   * an honest card instead.
   */
  storyBeat?: (p: StoryBeatAt) => ReactNode;
  /** Test page: open the full map as the drive starts. */
  openMap?: boolean;
  /** Test page (with start "back"): your car starts at this place's bay. */
  startAt?: MapPlaceId;
  /** Test page: no fog of war on the map (?fog=0). */
  noFog?: boolean;
  /** The test page only: open the drive at this 3D quality (?q=), not the device's own setting. */
  quality?: Quality3d;
  /** The test page only (?upkeep=0..4): how well kept the streets are, in place of the career's own (lib/star/drive3d/upkeep.ts). */
  upkeep?: number;
}

/**
 * The place a story wants you at now (free driving's map shows a star on it): the next beat of a story in
 * progress that is due (an open offer, or a beat scheduled for this week or earlier), by its place word.
 */
export function storyWantsAt(career: CareerState): MapPlaceId | null {
  try {
    for (const [id, run] of Object.entries(arcsOf(career))) {
      const arc = arcById(id);
      if (!arc) continue;
      const due = run.o?.[0] ?? Object.entries(run.s).sort((a, b) => a[1] - b[1])[0]?.[0];
      const beat = due ? arc.beats.find((b) => b.id === due) : undefined;
      const at = beat ? mapPlaceForWord(beat.event.place ?? "") : null;
      if (at) return at;
    }
  } catch { /* an old save with no stories */ }
  return null;
}

export default function DriveToTraining({ career, start, onCareer, onGym, onDrills, onFork, onBack, backLabel = "Training page", clip, onHighStreet, storyBeat, openMap, startAt, noFog, quality, upkeep }: DriveToTrainingProps) {
  // free driving (you steer, the mini-map) unless this device asked for the guided drive (careerFlag.ts)
  const [free] = useState(() => freeDriveOn());
  const dirty = useRef(false);
  // TOWNS (lib/star/towns/towns.ts): a new club since the last drive is a move; the old town stays
  const [moveWas] = useState(() => (free ? movingDay(syncTowns(career)) : null));
  /** The old town you are visiting (its id), or null: the town you live in. */
  const [visit, setVisit] = useState<string | null>(null);
  const [trip, setTrip] = useState<{ to: TownCard; back?: boolean; then: () => void } | null>(null);
  const freeOf = (from: MapPlaceId, inTown?: string): DriveSceneOptions["free"] => {
    if (!free) return undefined;
    // this town's places: the ones a story built for good, and the temporary ones (lib/star/life/mapMissions.ts)
    const c = syncTowns(syncMap(careerRef.current));
    if (c !== careerRef.current) { careerRef.current = c; dirty.current = true; }
    const m = mapInputs(c, inTown);
    const all = unlocksOf(c.life);
    return {
      start: from, unlocked: m.unlocked.filter((u) => all.has(u)), places: m.places, fresh: m.fresh, wanted: storyWantsAt(c), noCasino: PACKED_APP,
      // a mission with a deadline is offered first; else the usual trip: training from home, home from anywhere else
      dest: m.dest && m.dest !== from ? m.dest : from === "home" ? "compound" : "home",
    };
  };
  /** Free driving: where you got out. */
  const arrived = (at: MapPlaceId) => {
    // visiting an old town: its story places open as at home; its training ground is the old club's, the rest is
    // "just visiting"
    if (visit) {
      if (at === "compound") { setFrom("compound"); setStage("visit-compound"); return; }
      const a = arriveAt(careerRef.current, at, visit);
      const opens: PlaceOpens | null = a?.kind === "opens" ? a.opens : a ? null : PLACE_DEF_BY_ID.get(at)?.opens ?? null;
      if (a?.kind === "beat") { setPlace({ key: at, beat: { arc: a.arc, beat: a.beat } }); setStage("place"); return; }
      if (opens && (opens.kind === "game" || opens.kind === "story-place")) { setPlace({ key: at, opens }); setStage("place"); return; }
      setFrom(at); setStage("visit-out"); return;
    }
    if (at === "compound") { setArrival({ skipped: false }); setStage("compound"); return; }
    if (at === "casino") { onFork("casino"); return; }
    if (at === "highstreet") { if (onHighStreet) onHighStreet(); else onFork("shop"); return; }
    // a place a story added: its scene, or what the place is for
    const a = arriveAt(careerRef.current, at);
    const opens: PlaceOpens | null = a?.kind === "opens" ? a.opens : a ? null : PLACE_DEF_BY_ID.get(at)?.opens ?? null;
    if (a?.kind === "beat") { setPlace({ key: at, beat: { arc: a.arc, beat: a.beat } }); setStage("place"); return; }
    if (opens && (opens.kind === "game" || opens.kind === "story-place")) { setPlace({ key: at, opens }); setStage("place"); return; }
    onFork("home");
  };
  // the place you got out at (a story's): what is open there; leaving it puts you back in the car at its bay
  const [place, setPlace] = useState<{ key: MapPlaceId; opens?: PlaceOpens; beat?: { arc: string; beat: string } } | null>(null);
  const [from, setFrom] = useState<MapPlaceId | null>(startAt ?? null);
  const backToCar = () => { if (place) setFrom(place.key); setPlace(null); setStage(visit ? "visit" : "back"); };
  // getting out at your bay: the clip at the arrival's door moment (only while the setting is on, never after a skip)
  const [bayClip, setBayClip] = useState<"waiting" | "playing" | "done">(() => (transitionsOn() ? "waiting" : "done"));
  const [stage, setStage] = useState<"in" | "compound" | "back" | "place" | "visit" | "visit-compound" | "visit-out">(start);
  const [arrival, setArrival] = useState<{ skipped: boolean } | null>(null);
  // the corner pills only once you are out of the car
  const [out, setOut] = useState(false);
  // the compound's rooms: the one you are in (null: outside), and the door you last came out of
  const [room, setRoom] = useState<RoomId | null>(null);
  const [outOf, setOutOf] = useState<RoomId | null>(null);
  const careerRef = useRef(career);
  if (!dirty.current) careerRef.current = career;
  // the map's records changed while the drive was dressed (a new place, a mission over): saved after the render
  useEffect(() => { if (dirty.current) { dirty.current = false; onCareer(careerRef.current); } });

  useEffect(() => {
    document.body.classList.add("knowitball-immersive");
    return () => document.body.classList.remove("knowitball-immersive");
  }, []);

  // dressed once per visit, from the career on the way in
  const dress = useMemo(() => {
    const c = career;
    const kit = kitsOf(c.player.club).home;
    const mates = (c.squad ?? []).filter((p) => p.position !== "GK").slice(0, 4).map((p, i) => ({ id: p.id, name: p.shortName || p.name, number: [8, 14, 21, 4][i] }));
    const car = carFromShop(c.ownedItems.map((it) => baseIdOf(it)));
    const day = clockOf(c).d;
    return { kit: { shirt: kit.shirt, trim: kit.trim }, mates, car, day, mate: mates[0]?.name ?? "Your team-mate", mate2: mates[1]?.name ?? "the lads" };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const driveOpts = (leg: "in" | "back"): DriveSceneOptions => ({
    car: dress.car, leg, mode: readSteer(),
    seed: driveSeed(career.season, career.week, dress.day, leg),
    names: { mate: dress.mate, mate2: dress.mate2, car: DRIVE_CARS[dress.car].name.toLowerCase(), club: career.player.club },
    kit: dress.kit, wage: career.contract.wage,
    // the world map's area: the club's size and division (lib/star/neighbourhood/areaTypes.ts); the same map every drive
    area: mapForCareer(career).area,
    mapSeed: mapForCareer(career).seed,
    // how well kept your town's streets are (towns v2: lib/star/drive3d/upkeep.ts): up with the club
    upkeep: upkeep ?? mapForCareer(career).upkeep,
    ...(quality ? { quality } : {}),
  });
  const inOpts = useMemo(() => ({ ...driveOpts("in"), free: freeOf("home") }), []); // eslint-disable-line react-hooks/exhaustive-deps
  // free driving home: the same scene (the map is laid along the drive in), your car on the compound road
  // (from a story's place: your car is at that place's bay)
  const backOpts = useMemo(() => (free ? { ...driveOpts("in"), seed: driveSeed(career.season, career.week, dress.day, "back"), free: freeOf(from ?? "compound") } : driveOpts("back")), [from, stage === "back"]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = (r: { fresh: string[]; gone: string[] }) => { const c = markShown(careerRef.current, r, visit ?? undefined); careerRef.current = c; onCareer(c); };

  // ── TOWNS (lib/star/towns): the fog of the town you are driving, your towns for the map, a trip to an old one ──
  const save = (c: CareerState) => { careerRef.current = c; onCareer(c); };
  const homeTown = () => currentTown(careerRef.current);
  const cardOf = (t: TownRec): TownCard => { const k = kitsOf(t.club).home; return { name: t.name, club: t.club, shirt: k.shirt, trim: k.trim }; };
  const fogFor = (id: string) => (noFog || !free ? undefined : townById(careerRef.current, id)?.fog ?? null);
  const fogSaver = (id: string) => (rec: FogRec) => save(withFog(careerRef.current, id, rec));
  const townItems = () => {
    const c = careerRef.current, here = visit ?? homeTown().id;
    return townList(c).map((t) => {
      const recs = placesInTown(c, t.id);
      return { ...t, here: t.id === here, built: recs.filter((r) => r.u === undefined).length, waiting: recs.filter((r) => r.u !== undefined && !r.x).length };
    });
  };
  /** A town picked from the map's list: a trip there (or home), then its drive. */
  const goTown = (id: string) => {
    const home = homeTown();
    if (id === home.id) {
      if (!visit) return;
      setTrip({ to: cardOf(home), back: true, then: () => { setVisit(null); setFrom("home"); setStage("back"); } });
      return;
    }
    const t = townById(careerRef.current, id);
    if (!t) return;
    setTrip({ to: cardOf(t), then: () => { setVisit(id); setFrom("home"); setStage("visit"); } });
  };
  const visitTown = visit ? townById(careerRef.current, visit) : null;
  const visitOpts = useMemo<DriveSceneOptions | null>(() => {
    if (!visit || !visitTown) return null;
    const k = kitsOf(visitTown.club).home;
    return {
      ...driveOpts("in"), seed: driveSeed(career.season, career.week, dress.day, "back"),
      names: { mate: dress.mate, mate2: dress.mate2, car: DRIVE_CARS[dress.car].name.toLowerCase(), club: visitTown.club },
      kit: { shirt: k.shirt, trim: k.trim }, area: visitTown.area, mapSeed: visitTown.seed, upkeep: visitTown.up,
      free: freeOf(from ?? "home", visit),
    };
  }, [visit, from, stage === "visit"]); // eslint-disable-line react-hooks/exhaustive-deps
  const townProps = (id: string) => ({ fog: fogFor(id), onFog: fogSaver(id), towns: townItems(), townName: townById(careerRef.current, id)?.name, onTown: goTown });
  // moving day: the old town's board tips away and the new one rises (the first drive after a transfer)
  const movingProp = moveWas && stage === "in" ? {
    from: cardOf(moveWas.from), to: cardOf(moveWas.to),
    old: { area: moveWas.from.area, seed: moveWas.from.seed, kit: { shirt: cardOf(moveWas.from).shirt, trim: cardOf(moveWas.from).trim }, unlocked: mapInputs(careerRef.current, moveWas.from.id).unlocked, fog: noFog ? undefined : (townById(careerRef.current, moveWas.from.id)?.fog ?? null) },
    onDone: () => save(moveShown(careerRef.current)),
  } : undefined;
  const worldOpts = useMemo<WorldOptions>(() => ({
    place: "compound", number: career.squadNumber ?? 10, club: career.player.club, kit: dress.kit, mates: dress.mates,
    arrive: { car: dress.car, mate: dress.mate, skip: outOf ? true : arrival ? arrival.skipped : true },
    startAt: outOf ? roomBack(outOf).startAt : null, fadeIn: !!outOf,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [arrival, outOf]);
  const roomOpts = useMemo<WorldOptions | null>(() => room ? ({
    place: room, number: career.squadNumber ?? 10, club: career.player.club, kit: dress.kit, mates: dress.mates, fadeIn: true,
    room: roomInfo(careerRef.current),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }) : null, [room]);

  const takeEffects = (effects: Parameters<typeof applyEffects>[1][]) => {
    if (!effects.length) return;
    let c = careerRef.current;
    for (const e of effects) c = applyEffects(c, e);
    careerRef.current = c;
    onCareer(c);
  };

  if (trip) return <TownTrip to={trip.to} back={trip.back} onDone={() => { const t = trip; setTrip(null); t.then(); }} />;
  const here = homeTown().id;
  if (stage === "in") {
    return (
      <div style={{ position: "fixed", inset: 0, zIndex: 40, background: "#0b0d12" }} data-drive-career="in">
        <Drive3D options={inOpts} onBack={onBack} backLabel={backLabel} onPlacesShown={shown} openMap={openMap} {...(free ? townProps(here) : {})} moving={movingProp} onDone={(r) => { takeEffects(r.effects); if (r.arrive && !(r.skipped && r.arrive === "compound")) { arrived(r.arrive); return; } setArrival({ skipped: r.skipped }); setStage("compound"); }} />
        {clip && <TransitionClip career={career} kind="garden-car" onDone={() => clip()} />}
      </div>
    );
  }
  if (stage === "back") {
    return (
      <div style={{ position: "fixed", inset: 0, zIndex: 40, background: "#0b0d12" }} data-drive-career="back">
        <Drive3D key={from ?? "compound"} options={backOpts} onBack={() => onFork("home")} backLabel="Garden" onPlacesShown={shown} openMap={openMap && from === (startAt ?? null)} {...(free ? townProps(here) : {})} onDone={(r) => { takeEffects(r.effects); if (r.arrive) { arrived(r.arrive); return; } onFork(r.fork ?? "home"); }} />
      </div>
    );
  }
  // ── an old town: its drive, its training ground (the old club's), and "just visiting" at the rest ──
  if (stage === "visit" && visit && visitOpts && visitTown) {
    return (
      <div style={{ position: "fixed", inset: 0, zIndex: 40, background: "#0b0d12" }} data-drive-career="visit" data-drive-town={visit}>
        <Drive3D key={`v-${visit}-${from ?? "home"}`} options={visitOpts} onBack={() => onFork("home")} backLabel="Garden" onPlacesShown={shown} {...townProps(visit)}
          visiting={{ back: homeTown().name, onBack: () => goTown(here) }}
          onDone={(r) => { takeEffects(r.effects); if (r.arrive) { arrived(r.arrive); return; } goTown(here); }} />
      </div>
    );
  }
  if (stage === "visit-compound" && visitTown) {
    const k = kitsOf(visitTown.club).home;
    return (
      <div style={{ position: "fixed", inset: 0, zIndex: 40, background: "#0b0d12" }} data-drive-career="visit-compound">
        <World3D key={`vc-${visitTown.id}`} options={{ place: "compound", number: career.squadNumber ?? 10, club: visitTown.club, kit: { shirt: k.shirt, trim: k.trim }, mates: [], arrive: { car: dress.car, mate: "", skip: true } }} noStatus onGo={() => {}} />
        <div style={{ position: "absolute", top: 12, left: 12, display: "flex", gap: 8, zIndex: 2 }}>
          <button data-drive-visit-car onClick={() => setStage("visit")} style={PILL}>‹ Back in the car</button>
          <span style={{ ...PILL, background: "rgba(8,10,16,.5)", cursor: "default" }}>{visitTown.club} · {visitTown.name}</span>
        </div>
      </div>
    );
  }
  if (stage === "visit-out" && visitTown) {
    const p = PLACE_DEF_BY_ID.get(from ?? "");
    return (
      <div data-drive-career="visit-out" style={{ position: "fixed", inset: 0, zIndex: 40, display: "grid", placeItems: "center", background: "#0b0d12", color: "#f8fafc", padding: 24, textAlign: "center" }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: 1.6, textTransform: "uppercase", color: "#94a3b8" }}>Just visiting · {visitTown.name}</div>
          <div style={{ fontWeight: 900, fontSize: 20, marginTop: 4 }}>{p?.name ?? "Here"}</div>
          <div style={{ fontSize: 13, color: "#cbd5e1", marginTop: 6, maxWidth: 300 }}>{from === "home" ? "Your old house. It is all locked up." : "You can go in here back in your own town."}</div>
          <button onClick={() => setStage("visit")} style={{ ...PILL, marginTop: 14 }}>‹ Back in the car</button>
        </div>
      </div>
    );
  }
  if (stage === "place" && place) {
    const o = place.opens;
    return (
      <div style={{ position: "fixed", inset: 0, zIndex: 40, background: "#0b0d12" }} data-drive-career="place" data-drive-place={place.key}>
        {place.beat
          ? (storyBeat
            ? storyBeat({ ...place.beat, career, onCareer: (c) => { careerRef.current = c; onCareer(c); }, onDone: backToCar })
            : <div data-drive-nostory style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", padding: 24, textAlign: "center", color: "#f8fafc" }}>
                <div>
                  <div style={{ fontWeight: 900, fontSize: 18 }}>Stories are not switched on in this career yet</div>
                  <div style={{ fontSize: 13, color: "#cbd5e1", marginTop: 6 }}>The scene here plays once they are.</div>
                  <button onClick={backToCar} style={{ ...PILL, marginTop: 14 }}>‹ Back to the car</button>
                </div>
              </div>)
          : o?.kind === "game"
            ? <KartRace drivers={kartDrivers(career, career.squad?.[0]?.id)} title="Your track" sub="Three laps" banner={`${career.player.lastName.toUpperCase()} RACEWAY`} seed={career.season * 977 + career.week * 31} onDone={() => { /* your own track: race again as often as you like */ }} onClose={backToCar} />
            : o?.kind === "story-place"
              ? <StoryPlace3D opts={placeOptions(career, o.place as StoryPlaceId)} onClose={backToCar} />
              : null}
      </div>
    );
  }
  if (room && roomOpts) {
    return (
      <div style={{ position: "fixed", inset: 0, zIndex: 40, background: "#0b0d12" }} data-drive-career={room}>
        <World3D options={roomOpts} noStatus onBack={() => { setOutOf(room); setRoom(null); }} backLabel={roomBack(room).label}
          career={career} onCareer={(c) => { careerRef.current = c; onCareer(c); }} />
      </div>
    );
  }
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 40, background: "#0b0d12" }} data-drive-career="compound">
      <World3D key={outOf ?? "car"} options={worldOpts} noStatus onFailBack={onBack} failBackLabel={backLabel} onGo={(p) => { if (p === "gym") onGym(); else if (p === "reception" || p === "canteen") { setOut(false); setRoom(p); } }} onArrival={(a) => {
        if (a.phase === "done" || a.phase === "out") setOut(true);
        if (a.phase === "door" && bayClip === "waiting" && arrival && !arrival.skipped) setBayClip("playing");
      }} />
      {bayClip === "playing" && <TransitionClip career={career} kind="bay-out" noPlace onDone={() => setBayClip("done")} />}
      {out && <div style={{ position: "absolute", top: 12, left: 12, display: "flex", gap: 8, zIndex: 2 }}>
        <button data-drive-home onClick={() => setStage("back")} style={PILL}>‹ Drive home</button>
        <button data-drive-leave onClick={onBack} style={{ ...PILL, background: "rgba(8,10,16,.5)" }}>{backLabel}</button>
        {onDrills && <button data-drive-drills onClick={onDrills} style={{ ...PILL, background: "#facc15", color: "#111" }}>Drills ›</button>}
      </div>}
    </div>
  );
}

const PILL: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", height: 34, padding: "0 12px", borderRadius: 999,
  background: "rgba(8,10,16,.78)", color: "#f8fafc", fontWeight: 800, fontSize: 13, border: "1px solid rgba(255,255,255,.14)", cursor: "pointer",
};
