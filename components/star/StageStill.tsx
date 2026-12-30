"use client";
/**
 * THE BIG NIGHTS WITHOUT 3D (Harry, 30 Dec 2026, card E8): the Golden Ball's stage, the awards room and the farewell walk. Each
 * is a ready-made picture of the 3D place with nobody in it (scripts/still3d/bake.mjs --gala), and everybody stands in it as his
 * 3D self (StillPlayer). The plans, beats and words are the 3D night's own: only the drawing is here.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { headshotLookFor } from "@/lib/star/headshot3d/look";
import { realLooksReady } from "@/lib/star/realLooks";
import { toonYou } from "@/lib/star/style3d/toon/bodies";
import { STILL_VERSION } from "@/lib/star/still3d/format";
import { stillOf, stillStanding, type StillAsk } from "@/lib/star/still3d/still";
import { finalistXAt, podiumHeightAt, podiumX, type NightPlan } from "@/lib/star/ballonDorNight";
import type { AwardCall } from "@/lib/star/awardsNight";
import type { CareerState } from "@/lib/star/types";
import { useHeadshotId } from "./Headshot3D";
import StillPlayer from "./StillPlayer";
import TrophyImage from "./TrophyImage";

interface Kit { shirt: string; trim: string }
export interface StageMan { name: string; club: string; isYou: boolean }

/** The real players' looks have come (nobody changes his face half-way through the night). */
function useLooks(): boolean {
  const [ok, setOk] = useState(false);
  useEffect(() => { let live = true; void realLooksReady().then(() => { if (live) setOk(true); }); return () => { live = false; }; }, []);
  return ok;
}
/** Whose picture to ask for: you as you are in your save, anyone else his own look in this kit. */
export function useStanding(career: CareerState): (w: StageMan, kit: Kit) => StillAsk | null {
  const idOf = useHeadshotId(), known = useLooks();
  return (w, kit) => !known ? null : (w.isYou ? stillOf(career, "home") : null) ?? stillStanding(headshotLookFor({ id: idOf(w.name, w.club, w.isYou), you: w.isYou, kit }, toonYou()));
}

/** The pictures' own units (the 3D was drawn 480 by 1000). */
const W = 480, H = 1000;
/** A place's picture over the whole screen, in its own units; on a wide screen a column of it, the rest soft behind. */
function Place({ src, children, zoom }: { src: string; children: ReactNode; zoom?: { on: boolean; x: number; y: number; k: number } }) {
  const ref = useRef<HTMLDivElement>(null), [k, setK] = useState(0.8);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const fit = () => setK(Math.min(Math.max(el.clientWidth / W, el.clientHeight / H), (el.clientHeight / H) * 1.25));
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, []);
  const url = `${src}?v=${STILL_VERSION}`;
  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden bg-[#0a0705]" data-stage-still>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-xl" />
      <div className="absolute left-1/2 top-1/2 overflow-hidden" style={{ width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2, transform: `scale(${k})` }}>
        <div className="absolute inset-0 motion-reduce:!transition-none" style={{ transformOrigin: zoom ? `${zoom.x}px ${zoom.y}px` : undefined, transform: zoom?.on ? `scale(${zoom.k})` : "none", transition: "transform 1.1s cubic-bezier(.4,.1,.25,1)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" />
          {children}
        </div>
      </div>
    </div>
  );
}

/** One man, his boots at (x, y), `m` units to the metre. The picture is 1.222 m across and 2.115 m high, his boots 0.148 m up it. */
function Man({ ask, x, y, m, z = 2, dim = 1, hop = 0, ...data }: { ask: StillAsk | null; x: number; y: number; m: number; z?: number; dim?: number; hop?: number } & Record<`data-${string}`, unknown>) {
  const w = 1.222 * m, h = 2.115 * m;
  return (
    <div {...data} className="absolute" style={{ left: x - w / 2, top: y - h + 0.148 * m - hop, width: w, height: h, zIndex: z, filter: dim === 1 ? undefined : `brightness(${dim})` }}>
      <StillPlayer ask={ask} />
    </div>
  );
}

// ── The Golden Ball ──
/** The stage at the 3D's own wide framing: 4.18 m across the picture, the stage floor two thirds down. */
const M = W / 4.18, FLOOR = 667, across = (x: number) => W / 2 + x * M * 0.84; // (a touch closer together than in 3D: no podium is cut by the edge of a phone)
export function BallNightStill({ career, plan, t, kitOf }: { career: CareerState; plan: NightPlan; t: number; kitOf: (club: string, you: boolean) => Kit }) {
  const standing = useStanding(career), revealed = t >= plan.revealAt, winner = plan.finalists[0];
  const lift = Math.max(0, Math.min(1, (t - plan.revealAt - 0.2) / 1.6)), e = lift * lift * (3 - 2 * lift);
  const top = FLOOR - (podiumHeightAt(plan, 1, t) + 2.0) * M, ballX = W / 2 + (across(podiumX(winner.slot)) - W / 2) * e, ballY = 762 + (top - 762) * e - Math.sin(e * Math.PI) * 70;
  return (
    <Place src="/star/still3d/gala-ball.webp">
      {plan.finalists.map((f) => {
        const at = finalistXAt(f, t), h = podiumHeightAt(plan, f.rank, t) * M, px = across(podiumX(f.slot)), win = revealed && f.rank === 1, r = 0.55 * M;
        const up = Math.max(0, Math.min(1, (t - (f.walkTo - 0.45)) / 0.45)), man = { name: f.entry.name, club: f.entry.club, isYou: f.entry.isPlayer };
        return (
          <div key={f.rank}>
            <div className="absolute transition-opacity duration-500" style={{ left: px - r, width: r * 2, top: 0, height: FLOOR - h, opacity: at.on ? (revealed ? (win ? 0.5 : 0.08) : 0.22) : 0, background: `linear-gradient(180deg, transparent, ${win ? "rgba(255,211,107,.8)" : "rgba(191,210,255,.7)"})`, clipPath: "polygon(36% 0, 64% 0, 100% 100%, 0 100%)" }} />
            {/* his podium, lit from the front left like the 3D one */}
            <div className="absolute" style={{ left: px - r, width: r * 2, top: FLOOR - h, height: h + 16, zIndex: 1, borderRadius: "0 0 50% 50% / 0 0 32px 32px", background: "linear-gradient(90deg, #0b0c10, #2b2e3a 32%, #1a1c24 62%, #08090c)" }}>
              {revealed && <div className="kib-bd-in text-center text-[40px] font-black leading-none" style={{ color: win ? "#fcd34d" : "#cbd5e1", paddingTop: Math.max(18, h / 2 - 8) }}>{f.rank}</div>}
            </div>
            <div className="absolute rounded-[50%]" style={{ left: px - r, width: r * 2, top: FLOOR - h - 14, height: 28, zIndex: 1, background: "radial-gradient(closest-side, #333744, #14151b)", border: "3px solid #f6c445", boxShadow: "0 0 12px rgba(246,196,69,.6)" }} />
            {at.seen && <Man data-bdor-finalist={f.rank} ask={standing(man, kitOf(f.entry.club, f.entry.isPlayer))} x={across(at.x)} y={FLOOR - (at.on ? h : h * up * up)} m={M} z={at.walking ? 4 : 2} hop={at.walking ? Math.abs(Math.sin(t * 9)) * 5 : 0} dim={revealed && !win ? 0.6 : 1} />}
          </div>
        );
      })}
      <div className="absolute inset-x-0 bottom-0 h-[230px]" style={{ zIndex: 5, background: "linear-gradient(180deg, transparent, rgba(5,5,8,.92) 45%)" }} />
      <div className="absolute" data-bdor-ball style={{ left: ballX, top: ballY, zIndex: 6, transform: "translate(-50%,-100%)", filter: `drop-shadow(0 0 ${8 + 22 * e}px rgba(253,224,71,${0.4 + 0.5 * e}))` }}>
        <TrophyImage name="Golden Ball" height={52 + 22 * e} fallback="🏅" />
      </div>
    </Place>
  );
}

// ── The season's awards ──
/** The room from the back at the 3D's own first shot: the stage floor by the trophy's table, 76 units to the metre there. */
const SPOT = { x: 196, y: 574, m: 76 };
export function AwardsNightStill({ career, award: a, t, title, small, kit, up }: { career: CareerState; award: AwardCall | null; t: number; title: string; small: string; kit: Kit | null; /** He is on his way up, or there. */ up: boolean }) {
  const standing = useStanding(career), k = a ? Math.max(0, Math.min(1, (t - a.walkFrom) / (a.walkTo - a.walkFrom))) : 0, e = k * k * (3 - 2 * k);
  return (
    <Place src="/star/still3d/gala-awards.webp" zoom={{ on: up, x: 215, y: 585, k: 2 }}>
      {/* the words on the room's own screen */}
      <div className={`absolute flex flex-col items-center px-1 text-center ${up ? "justify-start pt-1" : "justify-center"}`} style={{ left: 134, top: 351, width: 216, height: 114, background: "radial-gradient(circle at 50% 45%, #3a1e10, #0d0606)", border: "2px solid #b8862f" }}>
        <div className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">{small}</div>
        <div className={`${up ? "text-[16px]" : "mt-1 text-[21px]"} font-black uppercase leading-[1.05] text-white`}>{title}</div>
      </div>
      {up && a && kit && <>
        <Man data-awards-drawn-winner="" ask={standing(a.winner, kit)} x={-30 + (SPOT.x + 30) * e} y={SPOT.y} m={SPOT.m} hop={k < 1 ? Math.abs(Math.sin(t * 9)) * 3 : 0} />
        {k >= 1 && <div className="absolute" style={{ left: SPOT.x, top: SPOT.y - 1.92 * SPOT.m, zIndex: 3, transform: "translate(-50%,-100%)", filter: "drop-shadow(0 0 10px rgba(253,224,71,.7))" }}><TrophyImage name={a.label} height={36} fallback="🏆" /></div>}
      </>}
    </Place>
  );
}

// ── The farewell ──
export interface Walker { id: string; name: string; club: string; kit: Kit; isYou?: boolean }
/** Both teams in two lines going away from you, and you coming down the middle between them. */
export function FarewellStill({ career, left, right, you, guest }: { career: CareerState; left: Walker[]; right: Walker[]; you: Walker; /** The one who has stopped you just now (the ovation): beside you. */ guest?: Walker | null }) {
  const standing = useStanding(career), known = useLooks(), ask = (w: Walker) => (!known ? null : w.isYou ? standing({ name: w.name, club: w.club, isYou: true }, w.kit) : stillStanding(headshotLookFor({ id: w.id, kit: w.kit })));
  // five steps away, each smaller and nearer the middle; the picture's grass starts at 760
  const line = (men: Walker[], side: -1 | 1) => men.slice(0, 5).map((w, i) => { const d = 1 / (1 + i * 0.42); return <Man key={w.id} ask={ask(w)} x={W / 2 + side * (52 + 140 * d)} y={764 + 118 * d} m={150 * d} z={6 - i} dim={0.72 + 0.28 * d} />; });
  return (
    <Place src="/star/stadium-domestic.webp">
      {line(left, -1)}{line(right, 1)}
      <div className="kib-farewell-you absolute inset-0" style={{ zIndex: 7, animation: guest === undefined ? "kibFarewellYou 5.6s ease-in-out both" : undefined, transformOrigin: "50% 76.4%" }}>
        <Man ask={ask(you)} x={guest ? 158 : W / 2} y={guest === undefined ? 890 : 872} m={guest === undefined ? 168 : 190} />
      </div>
      {guest && <div key={guest.id} className="absolute inset-0" style={{ zIndex: 8, animation: "kibFarewellIn .4s ease-out both" }}><Man ask={ask(guest)} x={326} y={878} m={190} /></div>}
      <style>{`@keyframes kibFarewellYou { from { transform: scale(.45); } to { transform: none; } } @keyframes kibFarewellIn { from { transform: translateX(60px); opacity: 0; } to { transform: none; opacity: 1; } } @media (prefers-reduced-motion: reduce) { .kib-farewell-you { animation: none !important; } }`}</style>
    </Place>
  );
}
