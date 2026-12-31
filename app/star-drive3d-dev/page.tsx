"use client";

/**
 * THE DRIVE — the test page (driving phase 1, 28 Nov 2026; docs/plans/DRIVING_PLAN.md). Garden gate →
 * your car → your street, a roundabout, a country lane → the compound gate: the barrier lifts, you
 * park, two team-mates turn to look. The way back ends at a fork: Home / Casino / Shop. Not in the
 * career yet (RUL-UI-002).
 *
 * ?car=hatch|family|suv|sports|classic|super · ?leg=in|back · ?steer=lanes|stick|tilt ·
 * ?call=borrow-car|borrow-watch|agent-interest|agent-photo|mate-casino|none · ?q=low|medium|high ·
 * ?film=1 (full screen; with ?demo=1 a scripted thumb: holds, an overtake, answers the call) ·
 * ?clean=1 (no buttons) · ?nopeople=1. Nothing is saved.
 *
 * FREE DRIVING (3 Dec 2026): ?free=home|compound|highstreet|casino (you steer, the mini-map; "Free driving" below) ·
 * ?career=1 (the career's own drive screen with a made-up career: house, compound, "Drive home", high street) ·
 * ?unlocks=all (every story place on the map) · ?wanted=<place id> (a story is waiting there) · ?dest=<place id>.
 * SIDE MISSION (31 Dec 2026, lib/star/drive3d/job.ts): ?job=boots (you are at training, your boots are at home).
 * ON FOOT AND BY BIKE (3 Dec 2026, lib/star/drive3d/footScene.ts): ?foot=1 (start out of the car) · ?bike=1 (start on
 * the bike) · ?moment=photo|kickabout|sign-shirt|lost-ball|bike-race|parcel (that street moment, just ahead) ·
 * ?nofoot=1 (the drive as it was: no walking, bike or moments) · ?deadline=1 (a story with a deadline: no moments).
 *
 * PLACES A STORY ADDS (3 Dec 2026; with ?career=1, see ./CareerDrive.tsx): ?open=kart-track (a place opens for good and
 * rises on the map) · ?mission=studio (the screen-test story's studio, with its deadline) or ?mission=hotel (a plain
 * temporary place) · ?seen=1 · ?expire=1 (its time is up: it leaves the map) · ?at=<place key> (start at its bay) · ?map=1.
 *
 * TOWNS (3 Dec 2026; with ?career=1, lib/star/towns): ?move=1 (you have just signed for Aston Villa: moving day, then a
 * new town in fog) · ?towns=3 (a career that has lived in three towns: the map's "Towns" list, a visit to an old one
 * and its kart track) · ?fog=0 (no fog of war).
 */
import { AREA_TYPE_IDS, type AreaTypeId } from "@/lib/star/neighbourhood/areaTypes";
import { Suspense, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage, Btn, Pill } from "@/components/admin/broadcast/BroadcastPage";
import Drive3D from "@/components/star/Drive3D";
import World3D from "@/components/star/World3D";
import { parseQuality3d } from "@/lib/star/three3d/quality";
import { kitsOf } from "@/lib/star/kits";
import { DRIVE_CARS, DRIVE_CAR_IDS, type DriveCarId } from "@/lib/star/drive3d/cars";
import { DRIVE_CALLS } from "@/lib/star/drive3d/calls";
import { DRIVE_EVENT_IDS, type DriveEffect } from "@/lib/star/drive3d/events";
import { driveToTrainingOn, setDriveToTrainingOn, freeDriveOn, setFreeDriveOn } from "@/lib/star/drive3d/careerFlag";
import { MAP_UNLOCKS, type MapPlaceId } from "@/lib/star/drive3d/mapPlaces";
import type { DriveSceneOptions } from "@/lib/star/drive3d/scene";
import type { SteerMode } from "@/lib/star/drive3d/car";
import type { CallMemory } from "@/lib/star/drive3d/calls";
import "../star-3d-area-dev/stage3d.css";

const STEER_KEY = "star-drive-steer";
const readSteer = (): SteerMode => { try { const v = localStorage.getItem(STEER_KEY); return v === "stick" || v === "tilt" ? v : "lanes"; } catch { return "lanes"; } };

export default function Drive3DTestPage() {
  return <Suspense><Drive3DTest /></Suspense>;
}

const CareerDrive = dynamic(() => import("./CareerDrive"), { ssr: false });

function Drive3DTest() {
  const params = useSearchParams();
  // ?career=1: the career's own drive screen with a made-up career (./CareerDrive.tsx), start to finish
  if (params.get("career") === "1") return <CareerDrive start={params.get("leg") === "back" ? "back" : params.get("leg") === "compound" ? "compound" : "in"}
    flags={{ open: params.get("open"), mission: params.get("mission"), seen: params.get("seen") === "1", expire: params.get("expire") === "1", at: params.get("at"), map: params.get("map") === "1",
      move: params.get("move") === "1", towns: Number(params.get("towns")) || undefined, fog: params.get("fog") === "0" ? false : undefined, q: parseQuality3d(params.get("q")) ?? undefined,
      upkeep: params.get("upkeep") ? Number(params.get("upkeep")) : undefined, club: params.get("club") ?? undefined }} />;
  return <Drive3DTestBody />;
}

function Drive3DTestBody() {
  const params = useSearchParams();
  const pc = params.get("car") as DriveCarId | null;
  const [car, setCar] = useState<DriveCarId>(pc && DRIVE_CAR_IDS.includes(pc) ? pc : "hatch");
  const [leg, setLeg] = useState<"in" | "back">(params.get("leg") === "back" ? "back" : "in");
  const ps = params.get("steer");
  const [mode, setModeState] = useState<SteerMode>(ps === "stick" || ps === "tilt" || ps === "lanes" ? ps : typeof window === "undefined" ? "lanes" : readSteer());
  const setMode = (m: SteerMode) => { setModeState(m); try { localStorage.setItem(STEER_KEY, m); } catch { /* fine */ } };
  const [call, setCall] = useState<string | undefined>(params.get("call") ?? undefined);
  const [event, setEvent] = useState<string | undefined>(params.get("event") ?? undefined);
  const [effects, setEffects] = useState<DriveEffect[] | null>(null);
  // the career's setting (lib/star/drive3d/careerFlag.ts): the garden's training gate opens the drive, this device only
  const [inCareer, setInCareer] = useState(() => driveToTrainingOn());
  const [run, setRun] = useState(0);
  const [job, setJob] = useState(params.get("job") === "boots");
  const pf = params.get("free") ?? (params.get("job") === "boots" ? "compound" : null);
  const [free, setFree] = useState<"" | "home" | "compound" | "highstreet" | "casino">(pf === "home" || pf === "compound" || pf === "highstreet" || pf === "casino" ? pf : "");
  const [gotOut, setGotOut] = useState<string | null>(null);
  const [freeCareer, setFreeCareer] = useState(() => freeDriveOn());
  const [memories, setMemories] = useState<CallMemory[]>([]);
  // the drive in hands over to the real compound (its own arrival: lib/star/drive3d/arrival.ts); null = still driving
  const [atCompound, setAtCompound] = useState<{ skipped: boolean } | null>(null);
  const [walked, setWalked] = useState<string | null>(null);
  const quality = parseQuality3d(params.get("q")) ?? undefined;
  const demo = params.get("demo") === "1";
  const options = useMemo<DriveSceneOptions>(() => {
    const kit = kitsOf("Arsenal").home;
    return {
      car, leg: free ? "in" : leg, mode, quality, call, event, seed: 7 + run, wage: 24000,
      free: free ? { start: free, unlocked: params.get("unlocks") === "all" ? MAP_UNLOCKS : [], wanted: (params.get("wanted") as MapPlaceId | null) ?? null, dest: (params.get("dest") as MapPlaceId | null) ?? null, noFoot: params.get("nofoot") === "1", storyDeadline: params.get("deadline") === "1" } : undefined,
      names: { mate: "Kai", mate2: "Marcus", car: DRIVE_CARS[car].name.toLowerCase(), club: "Aston Villa" },
      kit: { shirt: kit.shirt, trim: kit.trim },
      noPeople: params.get("nopeople") === "1",
      // the neighbourhood round the road (lib/star/neighbourhood): ?nb=0 for the old open fields, ?area= an area type, ?mapseed=
      neighbourhood: params.get("nb") !== "0",
      area: (AREA_TYPE_IDS as string[]).includes(params.get("area") ?? "") ? params.get("area") as AreaTypeId : undefined,
      mapSeed: params.get("mapseed") ? Number(params.get("mapseed")) : undefined,
      // TOWNS v2: ?upkeep=0..4 how well kept the streets are (lib/star/drive3d/upkeep.ts; 2 = as before)
      upkeep: params.get("upkeep") ? Number(params.get("upkeep")) : undefined,
      film: params.get("film") === "1",
      // the film: hold down the street, overtake the learner, answer the call, the fork
      script: demo ? { hold: [[3, 9], [17, 24]], answer: [13.2, "yes"], fork: [2, "casino"], event: [1.6, "yes"] } : undefined,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [car, leg, mode, quality, call, event, run, demo, free]);
  // ?foot=1 / ?bike=1 / ?moment=<id>: once the people are in, step out, get on the bike, start that moment
  useEffect(() => {
    const wantFoot = params.get("foot") === "1", wantBike = params.get("bike") === "1", moment = params.get("moment");
    if (!free || (!wantFoot && !wantBike && !moment)) return;
    const t = window.setInterval(() => {
      const f = (window as any).__drive?.foot;
      if (!f?.ready()) return;
      window.clearInterval(t);
      if (wantFoot || wantBike) f.getOut();
      if (wantBike) { f.bike(); window.setTimeout(() => f.bike(), 400); }
      if (moment) f.debug.spawn(moment, 10);
    }, 300);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [free, run]);
  const bare = params.get("bare") === "1" || params.get("film") === "1";
  const kitH = kitsOf("Arsenal").home;
  const stage = atCompound
    ? (
      <div style={{ position: "absolute", inset: 0 }}>
        <World3D key={`c-${run}`} clean={params.get("clean") === "1"} onGo={(p) => setWalked(p)}
          options={{ place: "compound", quality, number: 9, club: "Aston Villa", kit: { shirt: kitH.shirt, trim: kitH.trim },
            mates: [{ id: "m1", name: "Kai", number: 8 }, { id: "m2", name: "Marcus", number: 14 }, { id: "m3", name: "Theo", number: 21 }, { id: "m4", name: "Dion", number: 4 }],
            arrive: { car, mate: "Kai", skip: atCompound.skipped } }} />
        {walked && <div data-drive-walked style={{ position: "absolute", left: 0, right: 0, top: "45%", textAlign: "center", color: "#fff", fontWeight: 900, fontSize: 22 }}>→ The {walked} (the career opens it)</div>}
      </div>
    )
    : <Drive3D key={`${run}${job && free ? "-boots" : ""}`} job={job && free ? "boots" : undefined} options={options} clean={params.get("clean") === "1"} onMemory={(m) => setMemories((x) => [...x, m])}
        onDone={(r) => { setEffects(r.effects); if (r.arrive === "compound") setAtCompound({ skipped: false }); else if (r.arrive) setGotOut(r.arrive); else if (r.handover) setAtCompound({ skipped: r.skipped }); }} />;
  if (bare) {
    return (
      <>
        <div style={{ position: "fixed", inset: 0 }}>{stage}</div>
        {gotOut && <div data-drive-gotout style={{ position: "fixed", left: 0, right: 0, top: "45%", textAlign: "center", color: "#fff", fontWeight: 900, fontSize: 20, pointerEvents: "none" }}>Got out at: {gotOut} (the career opens that place)</div>}
        {params.get("clean") !== "1" && <PageGuide page="/star-drive3d-dev" corner="bottom-left" />}
      </>
    );
  }
  return (
    <>
      <BroadcastPage title="The drive" sub="Garden gate → your car → the lane → the compound. Hold to go faster, tap a side to change lane." width={1440}>
        <div className="s3-bar" data-drive3d-dev>
          {DRIVE_CAR_IDS.map((c) => <Pill key={c} on={car === c} onClick={() => setCar(c)}>{DRIVE_CARS[c].name}</Pill>)}
        </div>
        <div className="s3-bar">
          <Pill on={!!free} onClick={() => { setFree(free ? "" : "home"); setAtCompound(null); setGotOut(null); }}>Free driving</Pill>
          {free && (["home", "compound", "highstreet", "casino"] as const).map((s) => <Pill key={s} on={free === s} onClick={() => { setFree(s); setAtCompound(null); setGotOut(null); }}>from {s}</Pill>)}
          <Pill on={job && !!free} onClick={() => { const on = !(job && free); setJob(on); if (on) setFree("compound"); setRun((k) => k + 1); setAtCompound(null); setGotOut(null); }}>Mission: your boots</Pill>
          <span style={{ width: 12 }} />
          <Pill on={leg === "in"} onClick={() => { setLeg("in"); setAtCompound(null); }}>Drive in</Pill>
          <Pill on={leg === "back"} onClick={() => { setLeg("back"); setAtCompound(null); }}>Drive back</Pill>
          <span style={{ width: 12 }} />
          <Pill on={mode === "lanes"} onClick={() => setMode("lanes")}>Steer: Lanes</Pill>
          <Pill on={mode === "stick"} onClick={() => setMode("stick")}>Thumb stick</Pill>
          <Pill on={mode === "tilt"} onClick={() => setMode("tilt")}>Tilt</Pill>
          <span style={{ width: 12 }} />
          <Pill on={!call} onClick={() => setCall(undefined)}>Call: by chance</Pill>
          <Pill on={call === "none"} onClick={() => setCall("none")}>No call</Pill>
          {DRIVE_CALLS.map((c) => <Pill key={c.id} on={call === c.id} onClick={() => setCall(c.id)}>{c.id}</Pill>)}
          <Btn onClick={() => { setRun((k) => k + 1); setMemories([]); setAtCompound(null); setWalked(null); setEffects(null); setGotOut(null); }}>↻ Restart</Btn>
        </div>
        <div className="s3-bar">
          <Pill on={!event} onClick={() => setEvent(undefined)}>Event: by chance</Pill>
          <Pill on={event === "none"} onClick={() => setEvent("none")}>No event</Pill>
          {DRIVE_EVENT_IDS.map((e) => <Pill key={e} on={event === e} onClick={() => setEvent(e)}>{e}</Pill>)}
          <span style={{ width: 12 }} />
          <Btn onClick={() => { setDriveToTrainingOn(!inCareer); setInCareer(!inCareer); }} title="The garden's training gate opens the drive (this device only)">In my career: {inCareer ? "On" : "Off"}</Btn>
          <Btn onClick={() => { setFreeDriveOn(!freeCareer); setFreeCareer(!freeCareer); }} title="In the career's drive: you steer and have the map (On), or the old guided drive (Off). This device only.">Career drive is free driving: {freeCareer ? "On" : "Off"}</Btn>
        </div>
        <div className="s3-stage">{stage}{gotOut && <div data-drive-gotout style={{ position: "absolute", left: 0, right: 0, top: "45%", textAlign: "center", color: "#fff", fontWeight: 900, fontSize: 20, pointerEvents: "none" }}>Got out at: {gotOut} (the career opens that place)</div>}</div>
        {effects && (
          <div style={{ fontSize: 12, color: "#cbd5e1", marginTop: 8 }} data-drive-effects>
            What the drive would change in the career (not saved here): {effects.length ? effects.map((e) => Object.entries(e).map(([k, v]) => `${k} ${Number(v) > 0 ? "+" : ""}${v}`).join(", ")).join("; ") : "nothing"}
          </div>
        )}
        {memories.length > 0 && (
          <div style={{ fontSize: 12, color: "#cbd5e1", marginTop: 8 }} data-drive-memories>
            Memories for the people plan (not saved): {memories.map((m) => `${m.who} · ${m.about} · ${m.answer}`).join("; ")}
          </div>
        )}
      </BroadcastPage>
      <PageGuide page="/star-drive3d-dev" corner="bottom-left" />
    </>
  );
}
