"use client";

/**
 * YOUR HOUSE, IN 3D (Harry, 9 Oct 2026: "imagine you actually had your
 * current house with all your stuff and that's where you change clothes").
 *
 * The 3D is lib/star/home3d/scene.ts; this is the screen round it, built like
 * the 3D shop's (components/star/Shop3D.tsx): the stick (or tap where to go),
 * drag to look round, a "‹ Back" pill, and a card when you stop at something:
 *   - the wardrobe: pick a casual set, a club kit or your boots; you change
 *     into it and see it in the mirror. The choice is saved on the career
 *     (`onOutfit`), and the garden and the 3D shop show the casual set.
 *   - the trophy cabinet: what you have won, and how many times.
 *   - the drive window: the cars you own.
 * Which home you are in comes from the home you own in the shop
 * (lib/star/home3d/homes.ts); before you buy one, a starter flat.
 *
 * Used twice: in a career (app/star-dev/page.tsx, phase "home-3d": from the
 * garden's house door, or Home's "Your house") and on /star-home3d-dev.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import type { HomeController, HomeData, HomeSpot } from "@/lib/star/home3d/scene";
import type { InteractCard } from "@/lib/star/world3d/interact";
import { homeTierOf, homeNameOf, roomPreset, cabinetSize, roomsFor, livingOn, type HomeTier, type RoomId } from "@/lib/star/home3d/homes";
import { homeStuffOf, carsIn, ROOM_LABEL, BIKE_LOD } from "@/lib/star/home3d/rooms";
import { badgeSvg } from "@/lib/star/clubBadge";
import { houseLook, type HouseLook } from "@/lib/star/home3d/look";
import { cabinetSlots } from "@/lib/star/home3d/trophies";
import { casualSetsFor, outfitOf, wornAt, bootChoices, carsOnDrive, type OutfitChoice } from "@/lib/star/home3d/outfits";
import { ownedWearables, accessoryLook, BODY_SLOTS, type BodySlot } from "@/lib/star/wearables";
import { kitsOf } from "@/lib/star/kits";
import { trophyArt } from "@/lib/star/trophyArt";
import { levelName } from "@/lib/star/lifestyleLevels";
import { baseIdOf, isOneOfEach, isPassGift } from "@/lib/star/shopData";
import { skinToneHex, resolveHairStyle, hairColourHex } from "@/lib/star/playerIdentity";
import { quality3dTier, parseQuality3d } from "@/lib/star/three3d/quality";
import { people3dLook, fallBackToOldPeople } from "@/lib/star/look3d";
import { useApprovedEdit } from "@/lib/star/sceneEdits/useApproved";
import type { WalkSceneEdit } from "@/lib/star/sceneEdits/walkEdit";
import { Stick, pill, round } from "./Shop3D";
import { sleepText } from "@/lib/star/home3d/sleep";
import { setGymReturnRoom, takeGymReturnRoom } from "@/lib/star/home3d/houseBack";
import { afterLoss, healReset, newHealState } from "@/lib/star/three3d/autoHeal";
import LoadingCurtain from "./loading/LoadingCurtain";
import ClockPill, { useLiveClock } from "./ClockPill";
import { leaveAt, clockOf, dayNumber, nextMatchInfo, hhmm, passTime } from "@/lib/star/life/clock";
import { applyThing } from "@/lib/star/life/houseActs";
import { mirrorOptions, applyMirror as mirrorAct, type MirrorAct } from "@/lib/star/barber";
import { yourToonHead } from "@/lib/star/style3d/toon/bodies";
import { dayPlanFor, forcedDay, houseMates, visitsToday, inviteAnswer } from "@/lib/star/life/dayPlan";
import ViewToggle3D from "./ViewToggle3D";

const INK = "#f7f1e8";
const MUTED = "#c9bba8";
const GOLD = "#facc15";

export interface Home3DProps {
  career: CareerState;
  onBack: () => void;
  backLabel?: string;
  /** Walked out of the front door: into the 3D garden. Absent: the door is shut. */
  onDoor?: () => void;
  /** The wardrobe's choice, to save on the career. */
  onOutfit?: (choice: OutfitChoice) => void;
  /** Test page: force the home (else the one the career owns). */
  tier?: HomeTier;
  /** Test page: force Look H on or off (?look=h|old). */
  lookH?: boolean;
  /** Test page: force the house look (?house=new|old); else Settings → Look → "House". */
  house?: HouseLook;
  /** Which screen this is, for approved 3D Scene Editor edits (lib/star/sceneEdits): the career (default) or the test page. */
  where?: "career" | "test";
  /** Test page: fill its box on the admin frame instead of the whole screen. */
  embedded?: boolean;
  /** The 3D phone test page (/star-phone3d-dev): open in his eyes (HomeController.setPov eases out). Absent: as before. */
  pov?: boolean;
  /** False: the 3D only, no buttons, stick or cards, and taps go through (the phone is up). Default true. */
  chrome?: boolean;
  /** The house is ready: its controller (the 3D phone test page drives the camera with it). */
  onReady?: (c: HomeController) => void;
  /** Test page only: the walking camera to try (lib/star/home3d/scene.ts HOUSE_CAMS). Absent or "D": the game's camera (D, with its zoom). */
  houseCam?: "A" | "B" | "C" | "D";
  /** Test page: force the living house on or off (things you use, team-mates round; homes.ts LIVING_TIERS). Absent: the game's own choice per tier. */
  living?: boolean;
  /** A night in your bed (lib/star/home3d/sleep.ts): the clock goes to the next morning (rest days give energy back by themselves). Absent: the night passes in the house only. */
  onSleep?: () => void;
  /** The career clock (lib/star/life/clock.ts): game minutes that passed here, to add to the career. Absent (a test page): the clock ticks on screen only. */
  onTime?: (mins: number) => void;
  /** "Go to the match" (the clock stopped at time to leave). */
  onMatch?: () => void;
  /** Test page: the clock runs this many times faster (?clock=). */
  clockRate?: number;
  /** Menus are up (the phone in your hand): the clock stops. */
  clockPaused?: boolean;
  /** "Come round?" texted to a team-mate (lib/star/life/dayPlan.ts withInvite): save it on the career. */
  onInvite?: (mateId: string, day: number, minute: number) => void;
  /** You used a thing in the house (lib/star/life/houseActs.ts useThing): its time and capped effect, to save on the career. */
  onUse?: (thing: string, effect: { energy?: number; mood?: number; text?: string }) => void;
  /** "Start a workout" at the home gym (lib/star/gym/homeGym.ts): open the gym of this house's level. Absent: the gym's kit is only used as before. */
  onGym?: (tier: HomeTier) => void;
  /** The bathroom mirror's Shave / Trim beard / Tidy hair (lib/star/barber.ts applyMirror): save it on the career. Absent: no such buttons. */
  onHair?: (act: MirrorAct) => void;
}

type Tab = "casual" | "kit" | "boots" | "extras";
/** The Extras rail's row names (lib/star/wearables.ts BODY_SLOTS). */
const SLOT_LABEL: Record<BodySlot, string> = { wrist: "Wrist", neck: "Neck", eyes: "Face", head: "Head" };

/**
 * What the 3D house is built from, off a career (the screen below, and the
 * 3D Scene Editor's house on /star-scene-editor-dev).
 */
export function homeSceneData(career: CareerState, tier: HomeTier, house: HouseLook | undefined, choice: OutfitChoice, living?: boolean): HomeData {
  const room = roomPreset(tier);
  const stuff = homeStuffOf(career);
  const rooms = roomsFor(tier, house ?? houseLook(), livingOn(tier, living), stuff);
  return {
    tier,
    kits: kitsOf(career.player.club),
    number: career.squadNumber ?? 10,
    worn: wornAt({ outfit: choice, currentBoot: career.currentBoot, ownedItems: career.ownedItems }, "home"),
    skin: skinToneHex(career.player.skinTone),
    hair: hairColourHex(career.player.hairColour),
    hairStyle: resolveHairStyle(career.player.hairStyle),
    slots: cabinetSlots(career, cabinetSize(tier)),
    cars: carsOnDrive(career, Math.max(room.cars, rooms.includes("garage") ? carsIn("garage", tier) : 0)),
    boots: bootChoices(career),
    casual: casualSetsFor(career),
    rooms,
    stuff,
    bikeModel: stuff.bike ? BIKE_LOD : null,
    club: career.player.club,
    badge: badgeSvg(career.player.club, "home-cinema"),
  };
}

/** Who drops round (the first outfield team-mates of your squad) and the living world's chat with them. */
function livingFor(career: CareerState) {
  const mates = (career.squad ?? []).filter((p) => p.position !== "GK").slice(0, 4).map((p, i) => ({ id: p.id, name: p.shortName || p.name, number: [8, 14, 21, 6][i] }));
  return { mates, club: career.player.club };
}

export default function Home3D({ career, onBack, backLabel = "Home", onDoor, onOutfit, tier: tierProp, lookH, house, where = "career", embedded = false, pov, chrome = true, onReady, houseCam, living, onSleep, onTime, onMatch, clockRate, clockPaused, onInvite, onUse, onGym, onHair }: Home3DProps) {
  const [hairNote, setHairNote] = useState<string | null>(null);
  const onUseRef = useRef(onUse);
  const onGymRef = useRef(onGym);
  onGymRef.current = onGym;
  onUseRef.current = onUse;
  const onTimeRef = useRef(onTime);
  onTimeRef.current = onTime;
  // the career clock, ticking while you are in the house (stopped while the phone is up); the house's people read it
  // (the living house ticks it from its own frames: world3d/houseLife.ts, so people and the clock keep step)
  const live = useLiveClock(career, onTime, { paused: clockPaused || !chrome, rate: clockRate, external: livingOn(tierProp ?? homeTierOf(career.ownedItems), living) && (house ?? houseLook()) === "new" });
  const liveRef = useRef(live.clock);
  liveRef.current = live.clock;
  /** The house's day plan, by day of the gap (read off the career as it is then); `forced` a test page's day. */
  const visitsFn = (forced: string | null, openAbs: number, rms: RoomId[], t: HomeTier) => (d: number) => {
    const c = careerRef.current;
    if (forced && d === Math.floor(openAbs / 1440)) { const f = forcedDay(forced, Math.floor(openAbs % 1440) + 4, rms, t, houseMates(c)); if (f) return f; }
    return dayPlanFor(c, d, rms, t, houseMates(c));
  };
  // the night's words come from the career as it is when you fall asleep (sleep.ts is pure: the page's setCareer gets the same result)
  const careerRef = useRef(career);
  careerRef.current = career;
  const sleepRef = useRef(onSleep);
  sleepRef.current = onSleep;
  const readyRef = useRef(onReady);
  readyRef.current = onReady;
  const holder = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<HomeController | null>(null);
  const doorRef = useRef(onDoor);
  doorRef.current = onDoor;
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  // the clock waits while the house loads (a loading screen is a menu: no time passes)
  live.clock.paused = !!clockPaused || !chrome || status !== "ready";
  const [errText, setErrText] = useState("");
  const [near, setNear] = useState<HomeSpot | null>(null);
  const [dismissed, setDismissed] = useState<HomeSpot | null>(null);
  const [choice, setChoice] = useState<OutfitChoice>(() => outfitOf(career));
  const [tab, setTab] = useState<Tab>(() => (outfitOf(career).wear === "casual" ? "casual" : "kit"));
  const [changing, setChanging] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [roomNow, setRoomNow] = useState<RoomId | null>(null);
  const roomRef = useRef<RoomId | null>(null);
  roomRef.current = roomNow;

  const tier: HomeTier = tierProp ?? homeTierOf(career.ownedItems);
  const room = roomPreset(tier);
  const kits = kitsOf(career.player.club);
  const slots = useMemo(() => cabinetSlots(career, cabinetSize(tier)), [career, tier]);
  const alive = livingOn(tier, living) && (house ?? houseLook()) === "new";
  const jet = useMemo(() => homeStuffOf(career).jet, [career]);
  const rooms = useMemo(() => roomsFor(tier, house ?? houseLook(), alive, { jet }), [tier, house, alive, jet]);
  // who is coming round today, for the clock's Today list
  const liveDay = Math.floor(live.abs / 1440);
  const todayVisits = useMemo(() => (alive ? visitsToday(career, liveDay) : []), [alive, career, liveDay]);
  // "Text Kyle: come round?" (once a day, not on match day, someone not already coming)
  const inviteOffer = useMemo(() => {
    if (!alive || !onInvite) return null;
    const s = clockOf(career);
    if (s.inv && s.inv[0] === dayNumber(career, liveDay)) return null;
    if (nextMatchInfo(career)?.day === liveDay) return null;
    const coming = new Set(dayPlanFor(career, liveDay, rooms, tier, houseMates(career)).map((v) => v.mateId));
    const m = houseMates(career).find((x) => !coming.has(x.id));
    if (!m) return null;
    return {
      label: `Text ${m.name}: come round?`,
      send: () => {
        const minute = Math.floor(liveRef.current.now() % 1440);
        const a = inviteAnswer(careerRef.current, liveDay, m.id, minute);
        onInvite(m.id, liveDay, minute);
        return a.yes ? `${m.name}: "Yeah, go on. See you at ${hhmm(a.at)}."` : `${m.name}: "Can't today, sorry. Another time."`;
      },
    };
  }, [alive, onInvite, career, liveDay, rooms, tier]);
  const [lifeCard, setLifeCard] = useState<InteractCard | null>(null);
  const cars = useMemo(() => carsOnDrive(career, Math.max(room.cars, rooms.includes("garage") ? carsIn("garage", tier) : 0)), [career, room.cars, rooms, tier]);
  const boots = useMemo(() => bootChoices(career), [career]);
  // the watches, chains and the rest you own (lib/star/wearables.ts), and the Designer Suit on the Clothes rail
  const wearables = useMemo(() => ownedWearables(career).filter((w) => w.slot !== "outfit"), [career]);
  const casualSets = useMemo(() => casualSetsFor(career), [career]);
  const homeName = tierProp ? room.label : homeNameOf(career.ownedItems);

  const data: HomeData = useMemo(() => homeSceneData(career, tier, house, choice, alive),
    // built once per visit
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tier, rooms]);
  // an approved 3D Scene Editor edit for the house here and for this home (none = as built)
  const approved = useApprovedEdit<WalkSceneEdit>("house", where, [tier]);
  const approvedRef = useRef(approved);
  approvedRef.current = approved;
  useEffect(() => { if (approved) ctrlRef.current?.setEdit(approved); }, [approved, status]);

  useEffect(() => {
    document.body.classList.add("knowitball-immersive");
    return () => document.body.classList.remove("knowitball-immersive");
  }, []);

  // (counted by three3d/autoHeal.ts afterLoss: two a minute, so one loss an hour ago is forgotten)
  const heal = useRef(newHealState());
  const [restarts, setRestarts] = useState(0);
  /** "Tap to reload 3D": a fresh start (restarts back to 0 may not change it, so this does). */
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let dead = false;
    const el = holder.current;
    if (!el) return;
    // the phone took the 3D away: rebuilt silently AUTO_REBUILDS times a minute (Low after the first), then the card
    (async () => {
      try {
        const { startHome } = await import("@/lib/star/home3d/scene");
        // closed while its code was still downloading (the 3D phone's house, left for a match): build nothing
        if (dead) return;
        const q = new URLSearchParams(window.location.search);
        const start = () => startHome(el, {
          onNear: (s) => setNear(s),
          onRoom: (id) => setRoomNow(id),
          onCard: (c) => setLifeCard(c),
          onFps: (f) => { (window as unknown as { __home3dFps?: number }).__home3dFps = f; },
          ...(onDoor ? { onDoor: () => { if (dead) return; setLeaving(true); doorRef.current?.(); } } : {}),
          onContextLost: () => {
            if (dead) return;
            console.error("3D home: the phone took the 3D away");
            ctrlRef.current?.dispose();
            ctrlRef.current = null;
            if (afterLoss(heal.current, Date.now()) === "give-up") { setErrText("The phone stopped the 3D (out of memory?)"); setStatus("error"); return; }
            setStatus("loading");
            setRestarts((n) => n + 1);
          },
        }, data, {
          quality: restarts > 0 ? "low" : parseQuality3d(q.get("q")) ?? quality3dTier(),
          lookH,
          fixedStep: q.get("film") === "1" ? 1 / 30 : undefined,
          edit: approvedRef.current,
          isDead: () => dead,
          ...(pov ? { pov: true } : {}),
          ...(houseCam && houseCam !== "D" ? { houseCam } : {}),
          ...(alive ? { living: { ...livingFor(career), onSleep: () => { const text = sleepText(careerRef.current); sleepRef.current?.(); return sleepRef.current ? text : "A good night."; }, clock: () => liveRef.current.now(), tick: (dt: number) => liveRef.current.tick(dt),
            // who is in the house each day (lib/star/life/dayPlan.ts); a test page can force one (?visit=mate|chef|quiet)
            visits: visitsFn(q.get("visit"), liveRef.current.now(), rooms, tier),
            // the home gym's kit: "Start a workout" leaves for the gym of this level (the live clock's minutes sent first)
            onGym: () => { if (dead) return; const pend = liveRef.current.flush(1); if (pend) onTimeRef.current?.(pend); setLeaving(true); setGymReturnRoom(roomRef.current); onGymRef.current?.(tier); },
            // a thing used: its minutes and its energy/mood within the day's caps (the career keeps it); the card says what it really did
            onEffect: (thing: string, e: { energy?: number; mood?: number; text?: string }) => {
              // the live clock's unsent minutes first (sent before the use), so the card's time is the time now
              const pend = liveRef.current.flush(1);
              if (pend) onTimeRef.current?.(pend);
              const r = applyThing(passTime(careerRef.current, pend), thing, e);
              onUseRef.current?.(thing, e);
              return { text: r.text, sub: r.sub };
            } } } : {}),
        });
        let c: HomeController;
        try {
          c = await start();
        } catch (e1) {
          if (dead || people3dLook() !== "new") throw e1;
          console.error("3D home: one body failed, retrying with the old body", e1);
          fallBackToOldPeople();
          el.replaceChildren();
          c = await start();
        }
        if (dead) { c.dispose(); return; }
        ctrlRef.current = c;
        (window as unknown as { __home3d?: HomeController }).__home3d = c;
        setStatus("ready");
        readyRef.current?.(c);
        // back from the house's gym: into the room you left it from (gym/homeGym.ts)
        const back = takeGymReturnRoom();
        if (back && back !== c.room() && rooms.includes(back as RoomId)) void c.goToRoom(back as RoomId);
      } catch (e) {
        if (dead) return; // closed mid-load (three3d/perf.ts isAbandonedScene): nothing to show
        console.error("3D home failed to load", e);
        // tried again by itself on a fresh renderer (three3d/autoHeal.ts) before the card and its tap
        if (afterLoss(heal.current, Date.now()) === "rebuild") { const m = await import("@/lib/star/three3d/perf"); if (dead) return; m.dropSharedRenderer(); el.replaceChildren(); setRestarts((n) => n + 1); return; }
        if (!dead) { setErrText(e instanceof Error ? `${e.name}: ${e.message}` : String(e)); setStatus("error"); }
      }
    })();
    return () => {
      dead = true;
      ctrlRef.current?.dispose();
      ctrlRef.current = null;
      delete (window as unknown as { __home3d?: HomeController }).__home3d;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, restarts, retry]);

  const open: HomeSpot | null = near && dismissed !== near ? near : null;
  useEffect(() => { if (!near) setDismissed(null); }, [near]);
  useEffect(() => { ctrlRef.current?.setCardOpen(open); if (open) ctrlRef.current?.setStick(0, 0); }, [open, status]);

  /** Pick something in the wardrobe: change into it, save it. */
  const pick = (patch: Partial<OutfitChoice>) => {
    const next: OutfitChoice = { ...choice, ...patch };
    setChoice(next);
    onOutfit?.(next);
    const c = ctrlRef.current;
    if (!c) return;
    setChanging(true);
    c.wear(wornAt({ outfit: next, currentBoot: career.currentBoot, ownedItems: career.ownedItems }, "home")).finally(() => setChanging(false));
  };

  const drag = useRef<{ id: number; x: number; y: number; moved: number } | null>(null);
  const onTap = (x: number, y: number) => {
    const c = ctrlRef.current;
    if (!c) return;
    const s = c.pick(x, y);
    if (s && s === near) { setDismissed(null); return; }
    c.tap(x, y);
  };
  const close = () => { if (near) setDismissed(near); ctrlRef.current?.setStick(0, 0); };
  const casualOn = choice.wear === "casual";

  return (
    <div style={{ position: embedded ? "absolute" : "fixed", inset: 0, zIndex: embedded ? 1 : 80, background: "#1a1612", color: INK, overflow: "hidden", touchAction: "none", userSelect: "none" }} data-home3d>
      <div
        ref={holder}
        style={{ position: "absolute", inset: 0, ...(chrome ? null : { pointerEvents: "none" as const }) }}
        onPointerDown={(e) => { drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; (e.target as Element).setPointerCapture?.(e.pointerId); }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          if (holder.current?.dataset.pinching) { d.moved += 99; d.x = e.clientX; d.y = e.clientY; return; } // two fingers: the zoom (three3d/followCam.ts), not a look-round
          d.moved += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y);
          ctrlRef.current?.orbit(e.clientX - d.x, e.clientY - d.y);
          d.x = e.clientX; d.y = e.clientY;
        }}
        onPointerUp={(e) => { const d = drag.current; drag.current = null; if (d && d.id === e.pointerId && d.moved < 10) onTap(e.clientX, e.clientY); }}
        onPointerCancel={() => { drag.current = null; }}
      />

      {/* a living house: the card of a thing or a team-mate (lib/star/world3d/interact.ts) */}
      {chrome && lifeCard && (
        <div data-home3d-card style={{ position: "absolute", left: 12, right: 12, bottom: "max(16px, env(safe-area-inset-bottom))", maxWidth: 460, margin: "0 auto", padding: "12px 14px", borderRadius: 14, background: "rgba(8,10,16,.9)", color: "#f8fafc", borderTop: `3px solid ${GOLD}`, boxShadow: "0 10px 30px rgba(0,0,0,.4)", zIndex: 5 }}>
          {lifeCard.sub && <div style={{ fontSize: 11, fontWeight: 900, color: GOLD, textTransform: "uppercase", letterSpacing: 0.5 }}>{lifeCard.sub}</div>}
          <div style={{ fontSize: 18, fontWeight: 900 }}>{lifeCard.title}</div>
          {lifeCard.lines.map((l, i) => <div key={i} style={{ fontSize: 14, lineHeight: 1.35, marginTop: 4, color: i ? "#cbd5e1" : "#f8fafc" }}>{l}</div>)}
          {lifeCard.change && <div style={{ fontSize: 12, fontWeight: 800, color: "#86efac", marginTop: 6 }}>{lifeCard.change}</div>}
          {/* the bathroom mirror: shave, trim the beard, tidy the hair (free, 10 minutes, never a new style) */}
          {lifeCard.key === "obj:mirror" && onHair && (
            <div style={{ display: "flex", gap: 6, marginTop: 10 }} data-home3d-mirror>
              {mirrorOptions(careerRef.current, yourToonHead(careerRef.current.player)).map((o) => (
                <button key={o.act} data-mirror-act={o.act} disabled={!o.ok} title={o.why}
                  onClick={() => {
                    const pend = liveRef.current.flush(1);
                    if (pend) onTimeRef.current?.(pend);
                    const r = mirrorAct(passTime(careerRef.current, pend), o.act, yourToonHead(careerRef.current.player));
                    setHairNote(r.ok ? `${r.text.trim()} · 10 minutes` : r.text);
                    onHair(o.act);
                  }}
                  style={{ flex: 1, height: 36, borderRadius: 10, border: "1px solid rgba(255,255,255,.25)", background: o.ok ? "rgba(255,255,255,.08)" : "transparent", color: o.ok ? "#f8fafc" : "rgba(248,250,252,.4)", fontWeight: 800, fontSize: 13, cursor: o.ok ? "pointer" : "default" }}>
                  {o.label}
                </button>
              ))}
            </div>
          )}
          {lifeCard.key === "obj:mirror" && hairNote && <div style={{ fontSize: 12, fontWeight: 800, color: "#86efac", marginTop: 6 }} data-mirror-note>{hairNote}</div>}
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            {lifeCard.actions.map((a) => (
              <button key={a.id} onClick={() => ctrlRef.current?.act?.(a.id)} data-act={a.id}
                style={{ flex: a.primary ? 2 : 1, height: 40, borderRadius: 10, border: a.primary ? "none" : "1px solid rgba(255,255,255,.25)", background: a.primary ? GOLD : "transparent", color: a.primary ? "#111" : "#f8fafc", fontWeight: 900, fontSize: 14, cursor: "pointer" }}>
                {a.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* top bar */}
      {chrome && <div style={{ position: "absolute", top: 0, left: 0, right: 0, display: "flex", alignItems: "center", gap: 8, padding: "max(12px, env(safe-area-inset-top)) 12px 0", pointerEvents: "none" }}>
        <button onClick={onBack} aria-label={`Back to ${backLabel}`} style={{ ...pill, pointerEvents: "auto", cursor: "pointer", gap: 4, paddingLeft: 10 }} data-home3d-back>
          <span style={{ fontSize: 20, lineHeight: 1, marginTop: -2 }}>&#8249;</span>{backLabel}
        </button>
        <div style={{ flex: 1 }} />
        <div style={{ ...pill, gap: 6 }} aria-label="Trophies">
          <span aria-hidden style={{ fontSize: 15 }}>🏆</span><b style={{ color: GOLD }}>{slots.filter((s) => s.won).reduce((n, s) => n + s.count, 0)}</b>
        </div>
      </div>}

      {status !== "ready" && (
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", padding: 24, textAlign: "center", background: "#1a1612" /* opaque: the first frames (still building) are drawn under it, not seen (three3d/perf.ts awaitSmoothFrame) */ }}>
          {status === "loading" ? (
            null
          ) : (
            <div style={{ maxWidth: 300 }}>
              <div style={{ fontWeight: 900, fontSize: 17, marginBottom: 6 }}>Your house didn&apos;t load</div>
              <div style={{ fontWeight: 600, color: MUTED, fontSize: 14, lineHeight: 1.5 }}>This phone or browser may not run 3D.</div>
              {errText && <div style={{ fontWeight: 600, color: MUTED, fontSize: 10.5, marginTop: 10, opacity: 0.7, wordBreak: "break-word" }}>{errText.slice(0, 200)}</div>}
              <button onClick={() => { void import("@/lib/star/three3d/perf").then((m) => { m.dropSharedRenderer(); healReset(heal.current); setErrText(""); setStatus("loading"); setRestarts(0); setRetry((n) => n + 1); }); }} style={{ ...ctaStyle, marginTop: 14 }} data-reload-3d>Tap to reload 3D</button>
              <button onClick={onBack} style={{ ...ctaStyle, marginTop: 10, background: "transparent", color: INK, border: "1px solid rgba(255,255,255,.3)" }}>Back to {backLabel}</button>
            </div>
          )}
        </div>
      )}

      {/* the loading screen: keepie-uppies at home (components/star/loading). Not while the
          phone is up over the house (chrome off): the phone is what you are looking at. */}
      <LoadingCurtain section="house" loading={status === "loading" && chrome} box={embedded} />

      {status === "ready" && chrome && !open && <ViewToggle3D onChange={(m) => ctrlRef.current?.setView(m)} />}
      {status === "ready" && chrome && !open && <Stick onMove={(x, y) => ctrlRef.current?.setStick(x, y)} />}
      {status === "ready" && chrome && !open && (
        <div style={{ position: "absolute", bottom: 40, right: 16, maxWidth: 180, textAlign: "right", fontSize: 12.5, fontWeight: 800, lineHeight: 1.4, pointerEvents: "none", textShadow: "0 1px 6px rgba(0,0,0,.8)" }}>
          {ROOM_HINT[roomNow ?? "main"] ?? ""}
        </div>
      )}
      {chrome && <ClockPill career={career} abs={live.abs} held={live.abs >= leaveAt(career)} onMatch={onMatch} title={homeName} visits={todayVisits} invite={inviteOffer} />}
      {status === "ready" && chrome && rooms.length > 1 && roomNow && (
        <div style={{ position: "absolute", top: "calc(max(12px, env(safe-area-inset-top)) + 60px)", left: 0, right: 0, display: "grid", justifyItems: "center", gap: 6, pointerEvents: "none" }} data-home3d-room={roomNow}>
          <div style={{ ...pill, fontWeight: 900, fontSize: 13, height: 30 }}>{ROOM_LABEL[roomNow]}</div>
          <div style={{ display: "flex", gap: 2, pointerEvents: "auto" }} aria-label="Rooms">
            {rooms.map((id) => (
              <button key={id} onClick={() => { void ctrlRef.current?.goToRoom(id); }} aria-label={`Go to the ${ROOM_LABEL[id]}`} title={ROOM_LABEL[id]} data-home3d-dot={id}
                style={{ width: 22, height: 22, border: "none", background: "transparent", padding: 0, cursor: "pointer", display: "grid", placeItems: "center" }}>
                <span style={{ width: id === roomNow ? 10 : 7, height: id === roomNow ? 10 : 7, borderRadius: 999, background: id === roomNow ? GOLD : "rgba(255,255,255,0.55)", boxShadow: "0 1px 4px rgba(0,0,0,.6)" }} />
              </button>
            ))}
          </div>
        </div>
      )}

      {open && chrome && (
        <div style={card} data-home3d-card={open}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: "0.08em", textTransform: "uppercase", color: MUTED }}>
              {open === "wardrobe" ? "Wardrobe" : open === "cabinet" ? "Trophy cabinet" : "Your cars"}
            </div>
            {open === "wardrobe" && changing && <span style={{ fontSize: 11, fontWeight: 900, color: "#111", background: GOLD, borderRadius: 999, padding: "2px 8px" }}>Changing…</span>}
            <div style={{ flex: 1 }} />
            <button onClick={close} aria-label="Close" style={{ ...round, fontSize: 15 }}>&#10005;</button>
          </div>

          {open === "wardrobe" && (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginBottom: 10 }}>
                {(["casual", "kit", "boots", "extras"] as Tab[]).map((t) => (
                  <button key={t} onClick={() => setTab(t)} style={{ ...tabStyle, ...(tab === t ? tabOn : null) }} data-wardrobe-tab={t}>{t === "casual" ? "Clothes" : t === "kit" ? "Kits" : t === "boots" ? "Boots" : "Extras"}</button>
                ))}
              </div>
              {tab === "casual" && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))", gap: 6 }}>
                  {casualSets.map((s) => {
                    const on = casualOn && choice.casual === s.id;
                    const [a, b] = s.swatch(kits.home);
                    return (
                      <button key={s.id} onClick={() => pick({ wear: "casual", casual: s.id })} style={{ ...tile, ...(on ? tileOn : null) }} data-outfit={s.id}>
                        <Swatch top={a} low={b} />
                        <div style={{ fontSize: 12, fontWeight: 900, lineHeight: 1.15 }}>{s.label}</div>
                      </button>
                    );
                  })}
                </div>
              )}
              {tab === "kit" && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  {(["home", "away"] as const).map((k) => {
                    const on = !casualOn && choice.kit === k;
                    return (
                      <button key={k} onClick={() => pick({ wear: "kit", kit: k })} style={{ ...tile, ...(on ? tileOn : null) }} data-outfit={`kit-${k}`}>
                        <Swatch top={kits[k].shirt} low={kits[k].trim} kit />
                        <div style={{ fontSize: 12, fontWeight: 900 }}>{k === "home" ? "Home kit" : "Away kit"}</div>
                      </button>
                    );
                  })}
                </div>
              )}
              {tab === "boots" && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  {boots.map((b) => {
                    const on = (choice.boots ?? "own") === b.id;
                    return (
                      <button key={b.id} onClick={() => pick({ wear: "kit", boots: b.id })} style={{ ...tile, ...(on ? tileOn : null) }} data-boots={b.id}>
                        <span style={{ width: 40, height: 16, borderRadius: 8, background: b.colour, border: "1px solid rgba(255,255,255,0.35)" }} />
                        <div style={{ fontSize: 12, fontWeight: 900, lineHeight: 1.15 }}>{b.label}</div>
                      </button>
                    );
                  })}
                </div>
              )}
              {tab === "extras" && (
                <div style={{ display: "grid", gap: 8, maxHeight: "34vh", overflowY: "auto" }} data-wardrobe-extras>
                  {wearables.length === 0 && <div style={{ fontSize: 14, fontWeight: 800, color: MUTED }}>No watches, chains, caps or sunglasses yet. Buy one in the shop's Style section and it hangs here.</div>}
                  {BODY_SLOTS.filter((slot) => wearables.some((w) => w.slot === slot)).map((slot) => {
                    const mine = wearables.filter((w) => w.slot === slot);
                    const picked = choice.extras?.[slot];
                    const onId = picked === undefined ? mine[0]?.id : picked;
                    const set = (id: string) => pick({ extras: { ...choice.extras, [slot]: id } });
                    return (
                      <div key={slot}>
                        <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: "0.06em", textTransform: "uppercase", color: MUTED, marginBottom: 4 }}>{SLOT_LABEL[slot]}</div>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))", gap: 6 }}>
                          <button onClick={() => set("none")} style={{ ...tile, ...(onId === "none" ? tileOn : null) }} data-extra={`${slot}-none`}>
                            <span style={{ width: 22, height: 22, borderRadius: 999, border: "2px dashed rgba(255,255,255,0.4)" }} />
                            <div style={{ fontSize: 12, fontWeight: 900 }}>None</div>
                          </button>
                          {mine.map((w) => {
                            const l = accessoryLook(w.baseId, w.level, w.id);
                            return (
                              <button key={w.id} onClick={() => set(w.id)} style={{ ...tile, ...(onId === w.id ? tileOn : null) }} data-extra={w.id}>
                                <span style={{ width: 22, height: 22, borderRadius: 999, background: `radial-gradient(circle at 35% 30%, #fff8, transparent 45%), ${l?.main ?? "#888"}`, border: `3px solid ${l?.second ?? "#666"}` }} />
                                <div style={{ fontSize: 12, fontWeight: 900, lineHeight: 1.15 }}>{w.label}</div>
                                {/* (only a thing from when the shop sold five levels of each still has one) */}
                                {!isOneOfEach(w) && !isPassGift(w) && <div style={{ fontSize: 11, fontWeight: 800, color: MUTED }}>Level {w.level}</div>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              <div style={{ fontSize: 12, fontWeight: 700, color: MUTED, marginTop: 8 }}>
                {tab === "extras" ? "You wear these at home, in the garden and the shop. Off for training and matches." : casualOn ? "You wear these clothes in the garden and the shop. Training is always in kit." : "Boots show with a kit."}
              </div>
            </>
          )}

          {open === "cabinet" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, maxHeight: "34vh", overflowY: "auto" }}>
              {slots.map((s) => {
                const art = trophyArt(s.name);
                return (
                  <div key={s.name} title={s.name} style={{ display: "grid", justifyItems: "center", gap: 2, opacity: s.won ? 1 : 0.38, position: "relative" }}>
                    {art ? <img src={art} alt="" style={{ width: 40, height: 40, objectFit: "contain", filter: s.won ? undefined : "grayscale(1)" }} /> : <span style={{ fontSize: 28 }}>🏆</span>}
                    <div style={{ fontSize: 10, fontWeight: 800, textAlign: "center", lineHeight: 1.1 }}>{s.name}</div>
                    {s.count > 1 && <span style={{ position: "absolute", right: 2, top: 0, fontSize: 11, fontWeight: 900, color: "#111", background: GOLD, borderRadius: 999, padding: "1px 5px" }}>×{s.count}</span>}
                  </div>
                );
              })}
            </div>
          )}

          {open === "drive" && (
            cars.length === 0 ? (
              <div style={{ fontSize: 14, fontWeight: 800, color: MUTED }}>No cars yet. Buy one in the shop and it parks here.</div>
            ) : (
              <div style={{ display: "grid", gap: 6 }}>
                {career.ownedItems.filter((it) => cars.some((c) => c.id === baseIdOf(it))).map((it) => (
                  <div key={it.id} style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 900, fontSize: 14 }}>
                    <span aria-hidden>🚗</span>{levelName(it)}
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      )}

      <div style={{ position: "absolute", inset: 0, background: "#120e0b", opacity: leaving ? 1 : 0, pointerEvents: "none" }} />
    </div>
  );
}

/** What to look for in each room (bottom right). */
const ROOM_HINT: Partial<Record<RoomId, string>> = {
  main: "Wardrobe and mirror on the left. Trophies at the back. Your cars out of the window.",
  hallway: "Walk through a doorway to go to that room. The front door goes out to the garden.",
  lounge: "Your cars are out of the window.",
  dressing: "Wardrobe and mirror on the left. Your watches and jewellery on the island.",
  trophy: "Every trophy you have won is in the cabinet.",
};

/** A little outfit drawing: a top over trousers (or shorts for a kit). */
function Swatch({ top, low, kit = false }: { top: string; low: string; kit?: boolean }) {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden>
      <path d="M12 6 L18 4 Q22 8 26 4 L32 6 L38 13 L33 17 L31 14 L31 25 L13 25 L13 14 L11 17 L6 13 Z" fill={top} stroke="rgba(0,0,0,0.45)" strokeWidth="1" />
      {kit ? <path d="M14 26 L30 26 L31 33 L23 33 L22 30 L21 33 L13 33 Z" fill={low} stroke="rgba(0,0,0,0.45)" strokeWidth="1" />
        : <path d="M14 26 L30 26 L29 42 L24 42 L22 31 L20 42 L15 42 Z" fill={low} stroke="rgba(0,0,0,0.45)" strokeWidth="1" />}
    </svg>
  );
}

const card: React.CSSProperties = {
  position: "absolute", left: 10, right: 10, bottom: "max(10px, env(safe-area-inset-bottom))", background: "rgba(20,15,11,0.94)",
  border: "1px solid rgba(250,204,21,0.25)", borderRadius: 20, padding: 14, backdropFilter: "blur(8px)", boxShadow: "0 18px 40px -12px rgba(0,0,0,.8)",
};
const tabStyle: React.CSSProperties = {
  height: 34, borderRadius: 10, border: "1px solid rgba(255,255,255,0.14)", background: "rgba(255,255,255,0.05)", color: INK,
  fontWeight: 900, fontSize: 13, cursor: "pointer",
};
const tabOn: React.CSSProperties = { background: "rgba(250,204,21,0.16)", border: `2px solid ${GOLD}` };
const tile: React.CSSProperties = {
  display: "grid", justifyItems: "center", alignContent: "start", gap: 4, padding: "8px 4px", borderRadius: 12, cursor: "pointer",
  border: "1px solid rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.04)", color: INK, textAlign: "center",
};
const tileOn: React.CSSProperties = { border: `2px solid ${GOLD}`, background: "rgba(250,204,21,0.12)" };
const ctaStyle: React.CSSProperties = {
  width: "100%", height: 48, borderRadius: 14, border: "none", background: GOLD, color: "#111", cursor: "pointer",
  fontSize: 16, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center",
};
