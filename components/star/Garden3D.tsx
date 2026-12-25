"use client";

/**
 * THE GARDEN, IN 3D (Mikey, 3 Oct 2026, from his recording: "make this
 * garden area also a 3D area … you will actually be able to walk around …
 * it's the same person, you will be the same person in the garden as you are
 * in the store").
 *
 * The 3D is lib/star/garden3d/scene.ts; this is the screen around it: the
 * stick (or tap where to go: tap to move), Back, and a small card when you walk up to something (no
 * sentences: pictures, faces and numbers, the garden's standing rule).
 * The shop stands where the house was: walk through its doors and the 3D
 * shop opens (`onShop`); the shop's own doors bring you back here.
 *
 * If this phone can't run 3D, the old drawn garden (GardenScreen) shows
 * instead, so nothing is lost.
 */
import { softwareDrawing } from "@/lib/star/three3d/webglProbe";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import type { GardenCallbacks, GardenController, GardenData, GardenSpot } from "@/lib/star/garden3d/scene";
import { kitsOf } from "@/lib/star/kits";
import { gardenData } from "@/lib/star/gardenLevel";
import { homeSkyFor } from "@/lib/star/kickoff";
import { nextFixtureFor } from "@/lib/star/competitions";
import { baseIdOf } from "@/lib/star/shopData";
import { shuffle } from "@/lib/star/cups";
import { shop3dPlayerLook } from "@/lib/star/signing3d";
import { skinToneHex, resolveHairStyle, hairColourHex } from "@/lib/star/playerIdentity";
import { garden3dLook } from "@/lib/star/garden3d/look";
import { quality3dTier, parseQuality3d } from "@/lib/star/three3d/quality";
import { people3dLook, fallBackToOldPeople } from "@/lib/star/look3d";
import { wornAt } from "@/lib/star/home3d/outfits";
import { useApprovedEdit } from "@/lib/star/sceneEdits/useApproved";
import type { WalkSceneEdit } from "@/lib/star/sceneEdits/walkEdit";
import GardenScreen from "./GardenScreen";
import Reload3dPill from "./Reload3d";
import { afterLoss, healReset, newHealState } from "@/lib/star/three3d/autoHeal";
import { Stick, pill } from "./Shop3D";
import LoadingCurtain from "./loading/LoadingCurtain";
import ClockPill, { useLiveClock } from "./ClockPill";
import { clockOf, dateOf, leaveAt } from "@/lib/star/life/clock";
import { recDay } from "@/lib/star/garden3d/recLook";
import ViewToggle3D from "./ViewToggle3D";
import type { GardenLevelsOpt, RideReport } from "@/lib/star/garden3d/levelZones";
import { gardenLevelsOn } from "@/lib/star/garden3d/levelsFlag";
import { gardenChip, gardenLevelOf, gardenLevelsOptFor } from "@/lib/star/gardenLevels";
import FacePic from "./FacePic";

const INK = "#f7f1e8";
/** A query parameter, on the client only. */
const q0 = (k: string) => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get(k));
const GOLD = "#facc15";
/** The car families the shop has a 3D model of (lib/star/shop3d/catalogue.ts). */
/** Best first: there are three parking spaces, so your best three stand there. */
const CAR_MODELS = ["car-4", "car-3", "classic", "suv", "car-1", "car-2"];

export interface Garden3DProps {
  career: CareerState;
  onBack: () => void;
  /** What Back says: where it really goes (the phone, Home, Training…). */
  backLabel?: string;
  /** Walked through the shop's doors. */
  onShop: () => void;
  /** Walked through the casino's doors (8 Oct 2026). Absent: the casino's
   *  doors stay shut. */
  onCasino?: () => void;
  /** Why the casino is shut, on its door (card K7: "Open to you at 18"). */
  casinoNote?: string | null;
  /** Walked through the training pitch's gate (8 Oct 2026). */
  onTraining?: () => void;
  /** Walked through your house's back door (9 Oct 2026): your 3D home. Absent: the door stays shut. */
  onHouse?: () => void;
  /** Walked out of the garden gate: the shopping street (28 Nov 2026). Absent: the gate stays shut. */
  onStreet?: () => void;
  /** "📱 Phone" in the top bar: the 3D phone in your hand (components/star/HousePhone.tsx). Absent: no button. */
  onPhone?: () => void;
  /** Where you appear: at the shop's doors (coming out of it), the casino's,
   *  the training pitch's gate, or the garden gate. */
  arrive?: GardenData["arrive"];
  /** Test page only: force the time of day. */
  sky?: GardenData["sky"];
  /** Which screen this is, for approved 3D Scene Editor edits (lib/star/sceneEdits): the career (default) or the test page. */
  where?: "career" | "test";
  /** Test page: fill its box on the admin frame instead of the whole screen. */
  embedded?: boolean;
  /** The career clock (lib/star/life/clock.ts): game minutes that passed here. Absent: it ticks on screen only. */
  onTime?: (mins: number) => void;
  /** "Go to the match" (the clock stopped at time to leave). */
  onMatch?: () => void;
  /** Garden levels (lib/star/gardenLevels.ts): the test page passes its own; absent = the career's, only while the
   *  setting is on (lib/star/garden3d/levelsFlag.ts); null = off. */
  levels?: GardenLevelsOpt | null;
  /** A ride ended: the horse's energy and the laps, to put on the career (gardenLevels.ts applyRide). */
  onRide?: (r: RideReport) => void;
  /** Test page only: the month and weather to show (absent: the career's own day, lib/star/garden3d/recLook.ts recDay). */
  rec?: { month: number; weather?: "sun" | "rain" };
}

export default function Garden3D({ career, onBack, backLabel = "Home", onShop, onCasino, casinoNote, onTraining, onHouse, onStreet, onPhone, arrive = "gate", sky, where = "career", embedded = false, onTime, onMatch, levels, onRide, rec }: Garden3DProps) {
  // the career clock, top middle (components/star/ClockPill.tsx)
  const live = useLiveClock(career, onTime);
  const holder = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<GardenController | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [near, setNear] = useState<GardenSpot | null>(null);
  const [tapped, setTapped] = useState<GardenSpot | null>(null);
  const [leaving, setLeaving] = useState(false);
  const shopRef = useRef(onShop);
  shopRef.current = onShop;
  const casinoRef = useRef(onCasino);
  casinoRef.current = onCasino;
  const trainingRef = useRef(onTraining);
  trainingRef.current = onTraining;
  const houseRef = useRef(onHouse);
  houseRef.current = onHouse;
  const streetRef = useRef(onStreet);
  streetRef.current = onStreet;
  const rideRef = useRef(onRide);
  rideRef.current = onRide;
  // garden levels: read once per visit (the garden is built once per visit)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const levelsOpt = useMemo(() => (levels !== undefined ? levels ?? undefined : gardenLevelsOn() ? gardenLevelsOptFor(career) : undefined), [levels]);

  // Three real team-mates, picked at random each visit (as before).
  const [visitors] = useState(() => {
    const squad = career.squad ?? [];
    return squad.length <= 3 ? squad : shuffle(squad, Math.random).slice(0, 3);
  });
  const info = useMemo(() => gardenData(career), [career]);

  const data: GardenData = useMemo(() => {
    return gardenSceneData(career, arrive, sky);
    // the garden is built once per visit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // an approved 3D Scene Editor edit for the garden here and at this time of day (none = as built)
  const approved = useApprovedEdit<WalkSceneEdit>("garden", where, [data.sky]);
  const approvedRef = useRef(approved);
  approvedRef.current = approved;
  useEffect(() => { if (approved) ctrlRef.current?.setEdit?.(approved); }, [approved, status]);

  useEffect(() => {
    document.body.classList.add("knowitball-immersive");
    return () => document.body.classList.remove("knowitball-immersive");
  }, []);

  // The phone took the 3D away (iPhone Safari, short of memory): start the
  // garden again once; a second time, the drawn garden instead.
  // (counted by three3d/autoHeal.ts afterLoss: two a minute, so one loss an hour ago is forgotten)
  const heal = useRef(newHealState());
  const [restarts, setRestarts] = useState(0);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    // The browser is drawing 3D the slow way (about 1 frame a second): the drawn garden.
    if (softwareDrawing()) { setStatus("error"); return; }
    let dead = false;
    const el = holder.current;
    if (!el) return;
    (async () => {
      try {
        const q = new URLSearchParams(window.location.search);
        // Settings → Look → "3D garden": New (the 5 Oct look) or Old, the
        // garden exactly as it was (?look=old|new on the test page)
        const look = q.get("look") === "old" || q.get("look") === "new" ? q.get("look") : garden3dLook();
        const oldMod = look === "old" ? await import("@/lib/star/garden3d/sceneOld") : null;
        const newMod = look === "old" ? null : await import("@/lib/star/garden3d/scene");
        // Settings → Look → "3D quality" (Auto, else the player's pick; ?q=
        // on the test page). After the phone took the 3D away: Low.
        const tier = restarts > 0 ? "low" : parseQuality3d(q.get("q")) ?? quality3dTier();
        const cbs: GardenCallbacks = {
          onNear: (s) => setNear(s),
          onFps: (f) => { (window as unknown as { __garden3dFps?: number }).__garden3dFps = f; },
          onShopDoor: () => {
            if (dead) return;
            setLeaving(true);
            shopRef.current();
          },
          // the casino's doors and the pitch's gate: straight through (no fade, 14 Oct 2026)
          onCasinoDoor: onCasino ? () => {
            if (dead) return;
            setLeaving(true);
            casinoRef.current?.();
          } : undefined,
          onTrainingGate: onTraining ? () => {
            if (dead) return;
            setLeaving(true);
            trainingRef.current?.();
          } : undefined,
          onHouseDoor: onHouse ? () => {
            if (dead) return;
            setLeaving(true);
            houseRef.current?.();
          } : undefined,
          onStreetGate: onStreet ? () => {
            if (dead) return;
            setLeaving(true);
            streetRef.current?.();
          } : undefined,
          onRide: (r) => { if (!dead) rideRef.current?.(r); },
          onContextLost: () => {
            if (dead) return;
            console.error("3D garden: the phone took the 3D away");
            ctrlRef.current?.dispose();
            ctrlRef.current = null;
            if (afterLoss(heal.current, Date.now()) === "give-up") { setStatus("error"); return; }
            setStatus("loading");
            setRestarts((n) => n + 1);
          },
        };
        const fixedStep = q.get("film") === "1" ? 1 / 30 : undefined;
        // the Old garden knows only "high" | "low" (sceneOld.ts is frozen)
        const start = (): Promise<GardenController> => newMod
          ? newMod.startGarden(el, cbs, data, { quality: tier, fixedStep, edit: approvedRef.current, isDead: () => dead, levels: levelsOpt, rec: rec ?? recDay(dateOf(career, clockOf(career).d)) })
          // (the Old garden has no casino or pitch: it starts at the gate)
          : oldMod!.startGarden(el, cbs, { ...data, arrive: data.arrive === "shop" ? "shop" : "gate" }, { quality: tier === "low" ? "low" : "high", fixedStep });
        let c: GardenController;
        try {
          c = await start();
        } catch (e1) {
          // The one body failed on this phone (as in the 3D shop on Harry's
          // iPhone): try once more with the old bodies before the drawn garden.
          if (dead || people3dLook() !== "new") throw e1;
          console.error("3D garden: one body failed, retrying with the old body", e1);
          fallBackToOldPeople();
          el.replaceChildren();
          c = await start();
        }
        if (dead) { c.dispose(); return; }
        ctrlRef.current = c;
        (window as unknown as { __garden3d?: GardenController }).__garden3d = c;
        setStatus("ready");
      } catch (e) {
        if (dead) return; // closed mid-load: nothing to show
        console.error("3D garden failed to load", e);
        // tried again by itself on a fresh renderer (three3d/autoHeal.ts) before the drawn garden and its tap
        if (afterLoss(heal.current, Date.now()) === "rebuild") { const m = await import("@/lib/star/three3d/perf"); if (dead) return; m.dropSharedRenderer(); el.replaceChildren(); setRestarts((n) => n + 1); return; }
        setStatus("error");
      }
    })();
    return () => {
      dead = true;
      ctrlRef.current?.dispose();
      ctrlRef.current = null;
      delete (window as unknown as { __garden3d?: GardenController }).__garden3d;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, restarts, retry]);
  // the phone took the 3D away: rebuilt silently AUTO_REBUILDS times a minute (Low after the first), then the drawn garden

  const drag = useRef<{ id: number; x: number; y: number; moved: number } | null>(null);
  const spot = tapped ?? near;
  /** A tap (not a drag) on the garden: tap to move, where the garden has it. */
  const onTap = (x: number, y: number) => {
    const c = ctrlRef.current;
    if (!c) return;
    if (c.tap) { c.tap(x, y); setTapped(null); return; }
    setTapped(c.pick(x, y)); // the old garden: tap opens the card
  };

  if (status === "error") return (<><GardenScreen career={career} onBack={onBack} /><FlatDoors onShop={onShop} onCasino={onCasino} casinoNote={casinoNote} onTraining={onTraining} onHouse={onHouse} onStreet={onStreet} /><Reload3dPill onReload={() => { healReset(heal.current); setRestarts(0); setStatus("loading"); setRetry((n) => n + 1); }} /></>);

  return (
    <div style={{ position: embedded ? "absolute" : "fixed", inset: 0, zIndex: embedded ? 1 : 80, background: "#0d1420", color: INK, overflow: "hidden", touchAction: "none", userSelect: "none" }} data-garden3d>
      <div
        ref={holder}
        style={{ position: "absolute", inset: 0 }}
        onPointerDown={(e) => { drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; (e.target as Element).setPointerCapture?.(e.pointerId); }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          if (holder.current?.dataset.pinching) { d.moved += 99; d.x = e.clientX; d.y = e.clientY; return; } // two fingers: the zoom (three3d/followCam.ts), not a look-round
          d.moved += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y);
          ctrlRef.current?.orbit(e.clientX - d.x, e.clientY - d.y);
          d.x = e.clientX; d.y = e.clientY;
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          // a tap, not a drag of the view
          if (d && d.id === e.pointerId && d.moved < 10) onTap(e.clientX, e.clientY);
        }}
        onPointerCancel={() => { drag.current = null; }}
      />

      {/* top bar: back, and what your garden holds — pictures and numbers */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, display: "flex", alignItems: "center", gap: 8, padding: "max(12px, env(safe-area-inset-top)) 12px 0", pointerEvents: "none" }}>
        <button onClick={onBack} aria-label="Back" style={{ ...pill, pointerEvents: "auto", cursor: "pointer", gap: 4, paddingLeft: 10 }}>
          <span style={{ fontSize: 20, lineHeight: 1, marginTop: -2 }}>&#8249;</span>{backLabel}
        </button>
        <div style={{ flex: 1 }} />
        <div style={{ ...pill, gap: 6 }} aria-label="Trophies">
          <span aria-hidden style={{ fontSize: 16 }}>🏆</span><b style={{ color: GOLD }}>{info.trophyCount + (career.ballonDorWins ?? 0)}</b>
        </div>
        {career.horse && (
          <div style={{ ...pill, gap: 6 }} aria-label="Horse">
            <span aria-hidden style={{ fontSize: 16 }}>🐎</span><b>{career.horse.racesWon}</b>
          </div>
        )}
      </div>
      {/* the Phone pill under the top bar, on the right (as in the house): the clock has the top middle */}
      {onPhone && (
        <button onClick={onPhone} aria-label="Phone" data-pick-up style={{ ...pill, position: "absolute", right: 12, top: "calc(max(12px, env(safe-area-inset-top)) + 96px)", zIndex: 5, cursor: "pointer", gap: 6, fontWeight: 900 }}>
          <span aria-hidden style={{ fontSize: 15 }}>📱</span>Phone
        </button>
      )}
      <ClockPill career={career} abs={live.abs} held={live.abs >= leaveAt(career)} onMatch={onMatch} title="Garden" />

      {status === "loading" && (
        <div style={{ position: "absolute", inset: 0, background: "#0d1420" /* opaque: the first frames (still building) are drawn under it, not seen (three3d/perf.ts awaitSmoothFrame) */ }} />
      )}
      {/* the loading screen: keepie-uppies in the garden (components/star/loading) */}
      <LoadingCurtain section="garden" loading={status === "loading"} box={embedded} />

      {/* garden level 1 builds nothing new, so its chip is drawn here (from level 2 the scene's own HUD draws it: levelZones.ts) */}
      {status === "ready" && levelsOpt && gardenLevelOf(levelsOpt.xp).level === 1 && (
        <div data-garden-level-chip style={{ position: "absolute", left: 12, top: "calc(max(12px, env(safe-area-inset-top)) + 44px)", background: "rgba(14,12,10,0.82)", border: "1px solid rgba(250,204,21,0.25)", borderRadius: 999, padding: "6px 12px 7px", fontSize: 12, fontWeight: 900, display: "flex", flexDirection: "column", gap: 4, minWidth: 150, pointerEvents: "none" }}>
          <span>🌳 {gardenChip(levelsOpt.xp)}</span>
          <span style={{ display: "block", height: 4, borderRadius: 2, background: "rgba(255,255,255,.14)", overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: `${Math.round(gardenLevelOf(levelsOpt.xp).progress * 100)}%`, background: GOLD }} /></span>
        </div>
      )}
      {status === "ready" && ctrlRef.current?.setView && <ViewToggle3D onChange={(m) => ctrlRef.current?.setView?.(m)} />}
      {status === "ready" && <Stick onMove={(x, y) => ctrlRef.current?.setStick(x, y)} />}

      {status === "ready" && spot && spot !== "fountain" && spot !== "teqball" && (
        <SpotCard spot={spot} career={career} info={info} visitors={visitors} onClose={tapped ? () => setTapped(null) : undefined} onShop={onShop} onCasino={onCasino} casinoNote={casinoNote} onTraining={onTraining} onHouse={onHouse} onStreet={onStreet} />
      )}

      {/* a quick fade as you step into the shop */}
      <div style={{ position: "absolute", inset: 0, background: "#120e0b", opacity: leaving ? 1 : 0, pointerEvents: "none" }} />
    </div>
  );
}

/** The drawn garden has no doors to walk to: the same places as plain buttons, open or locked as the 3D doors are (U27, Dec 2026). */
function FlatDoors({ onShop, onCasino, casinoNote, onTraining, onHouse, onStreet }: Pick<Parameters<typeof SpotCard>[0], "onShop" | "onCasino" | "casinoNote" | "onTraining" | "onHouse" | "onStreet">) {
  const b = (label: string, go: (() => void) | undefined, id: string) => (
    <button key={id} type="button" data-flat-door={id} disabled={!go} onClick={go} style={{ height: 38, padding: "0 12px", borderRadius: 12, border: "1px solid rgba(250,204,21,0.35)", background: "rgba(14,12,10,0.86)", color: INK, fontWeight: 900, fontSize: 14, cursor: go ? "pointer" : "default", opacity: go ? 1 : 0.6 }}>{label}</button>
  );
  return (
    <div data-flat-doors style={{ position: "fixed", left: 12, right: 12, bottom: "calc(max(18px, env(safe-area-inset-bottom)) + 52px)", zIndex: 119, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8, pointerEvents: "auto" }}>
      {onHouse && b("🏠 Your house", onHouse, "house")}
      {b("🛍️ Shop", onShop, "shop")}
      {onStreet && b("🛍️ High Street", onStreet, "street")}
      {onTraining && b("⚽ Training", onTraining, "training")}
      {onCasino ? b("🎰 Casino", onCasino, "casino") : b(`🔒 Casino · ${casinoNote ?? "Locked"}`, undefined, "casino")}
    </div>
  );
}

/** The small card for wherever you are standing. */
function SpotCard({ spot, career, info, visitors, onClose, onShop, onCasino, casinoNote, onTraining, onHouse, onStreet }: {
  spot: GardenSpot;
  career: CareerState;
  info: ReturnType<typeof gardenData>;
  visitors: CareerState["squad"];
  onClose?: () => void;
  onShop: () => void;
  onCasino?: () => void;
  /** Why the casino is shut, on its door (card K7: "Open to you at 18"). */
  casinoNote?: string | null;
  onTraining?: () => void;
  onHouse?: () => void;
  onStreet?: () => void;
}) {
  const card: React.CSSProperties = {
    position: "absolute", right: 12, bottom: "max(24px, calc(env(safe-area-inset-bottom) + 16px))", maxWidth: "min(62vw, 300px)",
    background: "rgba(14,12,10,0.86)", border: "1px solid rgba(250,204,21,0.25)", borderRadius: 18, padding: 12,
    backdropFilter: "blur(8px)", boxShadow: "0 16px 36px -14px rgba(0,0,0,.85)",
  };
  const close = onClose && (
    <button onClick={onClose} aria-label="Close" style={{ position: "absolute", top: 6, right: 8, background: "none", border: "none", color: INK, fontSize: 16, cursor: "pointer" }}>&#10005;</button>
  );
  if (spot === "shop") {
    return (
      <div style={{ ...card, display: "flex", alignItems: "center", gap: 10 }}>
        <span aria-hidden style={{ fontSize: 24 }}>🛍️</span>
        <button onClick={onShop} style={{ height: 38, padding: "0 16px", borderRadius: 12, border: "none", background: GOLD, color: "#111", fontWeight: 900, fontSize: 15, cursor: "pointer" }}>Shop &#8250;</button>
        {close}
      </div>
    );
  }
  if (spot === "street") {
    if (!onStreet) return null;
    return (
      <div style={{ ...card, display: "flex", alignItems: "center", gap: 10 }} data-garden-street>
        <span aria-hidden style={{ fontSize: 24 }}>🛍️</span>
        <button onClick={onStreet} style={{ height: 38, padding: "0 16px", borderRadius: 12, border: "none", background: GOLD, color: "#111", fontWeight: 900, fontSize: 15, cursor: "pointer" }}>High Street &#8250;</button>
        {close}
      </div>
    );
  }
  if (spot === "house") {
    if (!onHouse) return null;
    return (
      <div style={{ ...card, display: "flex", alignItems: "center", gap: 10 }}>
        <span aria-hidden style={{ fontSize: 24 }}>🏠</span>
        <button onClick={onHouse} style={{ height: 38, padding: "0 16px", borderRadius: 12, border: "none", background: GOLD, color: "#111", fontWeight: 900, fontSize: 15, cursor: "pointer" }}>Your house &#8250;</button>
        {close}
      </div>
    );
  }
  if (spot === "casino" && !onCasino) {
    // The casino is shut in this version (the phone app): say so on the door
    // rather than saying nothing (Mikey's phone test, 17 Nov 2026, 41:30).
    return (
      <div data-casino-locked style={{ ...card, display: "flex", alignItems: "center", gap: 10 }}>
        <span aria-hidden style={{ fontSize: 24 }}>🔒</span>
        <div style={{ fontWeight: 900, fontSize: 15 }}>{casinoNote ? <>Casino<div style={{ fontSize: 13, fontWeight: 800, opacity: 0.9 }}>{casinoNote}</div></> : "Casino · Locked"}</div>
        {close}
      </div>
    );
  }
  if (spot === "casino" || spot === "training") {
    const go = spot === "casino" ? onCasino : onTraining;
    if (!go) return null;
    return (
      <div style={{ ...card, display: "flex", alignItems: "center", gap: 10 }}>
        <span aria-hidden style={{ fontSize: 24 }}>{spot === "casino" ? "🎰" : "⚽"}</span>
        <button onClick={go} style={{ height: 38, padding: "0 16px", borderRadius: 12, border: "none", background: GOLD, color: "#111", fontWeight: 900, fontSize: 15, cursor: "pointer" }}>{spot === "casino" ? "Casino" : "Training"} &#8250;</button>
        {close}
      </div>
    );
  }
  if (spot === "trophies") {
    const shelf = info.shelf;
    return (
      <div style={card}>
        {close}
        {shelf.length === 0 ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 900, fontSize: 18 }}>
            <span aria-hidden style={{ fontSize: 22, opacity: 0.5 }}>🏆</span>0
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
            {shelf.slice(0, 12).map((t) => (
              <div key={t.name} title={t.name} style={{ display: "grid", placeItems: "center", position: "relative" }}>
                {t.art ? <img src={t.art} alt={t.name} style={{ width: 42, height: 42, objectFit: "contain" }} /> : <span style={{ fontSize: 30 }}>🏆</span>}
                {t.count > 1 && <span style={{ position: "absolute", right: -2, top: 26, fontSize: 11, fontWeight: 900, color: "#111", background: GOLD, borderRadius: 999, padding: "1px 5px" }}>×{t.count}</span>}
                {/* Phone fix: the name was only in title= (hover). */}
                <span style={{ marginTop: 2, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 9, fontWeight: 800, opacity: 0.8, lineHeight: 1.1 }}>{t.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
  if (spot === "mates") {
    return (
      <div style={{ ...card, display: "flex", gap: 10 }}>
        {close}
        {visitors.map((p) => (
          <div key={p.id} style={{ display: "grid", justifyItems: "center", gap: 4, width: 64 }}>
            <FacePic id={p.id} src={p.imageUrl} club={career.player.club} style={{ width: 48, height: 48, borderRadius: 999, background: "#2a2622", border: "2px solid rgba(255,255,255,0.25)" }} />
            <div style={{ fontSize: 11, fontWeight: 900, textAlign: "center", lineHeight: 1.1, maxWidth: 64, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name.split(" ").slice(-1)[0]}</div>
          </div>
        ))}
      </div>
    );
  }
  if (spot === "horse") {
    const h = career.horse;
    return (
      <div style={card}>
        {close}
        {h ? (
          <div style={{ display: "grid", gap: 6, minWidth: 170 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 900, fontSize: 16 }}><span aria-hidden>🐎</span>{h.name}</div>
            <Bar icon="⚡" v={h.speed} />
            <Bar icon="🫁" v={h.stamina} />
            <div style={{ display: "flex", gap: 12, fontSize: 13, fontWeight: 900 }}>
              <span>🏁 {h.racesRun}</span><span style={{ color: GOLD }}>🥇 {h.racesWon}</span>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 900, opacity: 0.6 }}><span aria-hidden style={{ fontSize: 22 }}>🐎</span>0</div>
        )}
      </div>
    );
  }
  if (spot === "cars") {
    const n = career.ownedItems.filter((it) => CAR_MODELS.includes(baseIdOf(it))).length;
    return (
      <div style={{ ...card, display: "flex", alignItems: "center", gap: 8, fontWeight: 900, fontSize: 18 }}>
        {close}<span aria-hidden style={{ fontSize: 22 }}>🚗</span>{n}
      </div>
    );
  }
  return null;
}

function Bar({ icon, v }: { icon: string; v: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span aria-hidden style={{ width: 18 }}>{icon}</span>
      <div style={{ flex: 1, height: 8, background: "rgba(255,255,255,0.12)", borderRadius: 2, overflow: "hidden" }}>
        <div style={{ width: `${Math.max(0, Math.min(100, v))}%`, height: "100%", background: GOLD }} />
      </div>
      <b style={{ fontSize: 12, width: 22, textAlign: "right" }}>{v}</b>
    </div>
  );
}

/**
 * What the 3D garden is built from, off a career (the screen above, and the
 * 3D Scene Editor's garden on /star-scene-editor-dev). `sky` unset: the
 * time of day of your next match.
 */
export function gardenSceneData(career: CareerState, arrive: GardenData["arrive"], sky?: GardenData["sky"]): GardenData {
  const info = gardenData(career);
  const yours = career.squadNumber ?? 10;
  const numbers = [7, 4, 9, 11, 6, 8].filter((n) => n !== yours).slice(0, 3);
  const owned = new Set(career.ownedItems.map((it) => baseIdOf(it)));
  return {
    kit: kitsOf(career.player.club).home,
    number: yours,
    tier: info.tier,
    stable: info.stable,
    horse: career.horse ? { name: career.horse.name } : null,
    trophies: info.shelf,
    cars: CAR_MODELS.filter((id) => owned.has(id)).map((id) => `/star/shop3d/items/${id.startsWith("car-") ? id : `car-${id}`}.glb`),
    sky: sky ?? homeSkyFor(career, nextFixtureFor(career)),
    mates: numbers,
    arrive,
    // the 3D shop's own player (Settings → "3D shop player"), so you are
    // the same person in the garden as in the shop (?player=old|new here too)
    player: {
      look: q0("player") === "old" || q0("player") === "new" ? (q0("player") as "old" | "new") : shop3dPlayerLook(),
      skin: skinToneHex(career.player.skinTone),
      hair: hairColourHex(career.player.hairColour),
      hairStyle: resolveHairStyle(career.player.hairStyle),
    },
    // the clothes from your home's wardrobe (lib/star/home3d/outfits.ts); back from training: the kit
    worn: wornAt(career, arrive === "training" ? "training" : "garden"),
  };
}
