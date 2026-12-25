"use client";
/**
 * A VIDEO CALL, IN 3D (job H, Harry 28 Nov 2026: "sometimes it might be a FaceTime when you're driving or
 * at home … the video call must be 3D"). It rings first over YOU in the real 3D place you are in (your
 * car: Drive3D, or your house: Home3D); you pick up and HE fills the phone as the real 3D person in his
 * own 3D place (talk3d.ts "solo": the cut-scene director's set), your camera's tile in the corner.
 * One 3D picture at a time: the game shares one renderer (three3d/perf.ts acquireRenderer), so a second
 * live 3D view in the corner stole his picture (seen 28 Nov: him in the corner, black behind the words).
 * Used for a call from someone close when you are in the car or at home (places.ts isVideoCall).
 */
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import type { Area3D } from "@/lib/star/life/places";
import { roleOf } from "@/lib/star/life/people";
import { talk3dFor } from "@/lib/star/life/talk3d";
import LivePlace3D from "./LivePlace3D";
import type { TalkStage } from "../talk/talkStage";

const TalkWorld3D = dynamic(() => import("./TalkWorld3D"), { ssr: false });

/** Where the caller is: family and friends at home (the garden set), the agent in an office, the club's people at the training ground. */
export function hisPlace(role: string): string {
  if (role === "agent" || role === "sponsor" || role === "chairman") return "club:office";
  // (job P: "training:corridor" is the world kit's reception, which has no director set, so talk3dFor gave
  // no picture at all for these four; the dressing room is a director set)
  if (role === "teammate" || role === "kitman" || role === "coach" || role === "legend") return "club:dressing-room";
  return "home:garden";
}

/** How long it rings over you in your place before you pick up. */
export const RING_MS = 3200;

export default function VideoCall({ career, personId, name, youAt, youPlace, stage }: { career: CareerState; personId: string; name: string; youAt: Area3D; youPlace: string; /** The words over it: they wait until you have picked up and he is there. */ stage?: TalkStage }) {
  const [secs, setSecs] = useState(0);
  const [up, setUp] = useState(false);
  useEffect(() => {
    // stills (scripts/life/talk3d-shots.mjs): window.__videoRingHold keeps it ringing until cleared
    const w = window as unknown as { __videoRingHold?: boolean };
    let r = 0;
    const go = () => { r = window.setTimeout(() => (w.__videoRingHold ? go() : setUp(true)), RING_MS); };
    go();
    return () => window.clearTimeout(r);
  }, []);
  useEffect(() => { if (!up) return; const t = window.setInterval(() => setSecs((s) => s + 1), 1000); return () => window.clearInterval(t); }, [up]);
  const him = useMemo(() => talk3dFor(career, personId, hisPlace(roleOf(personId)), "solo"), [career, personId]);
  // (nothing readable while it rings; nobody to show: the words need not wait)
  useEffect(() => { if (!up) stage?.setReady(false); else if (!him) stage?.setReady(true); }, [up, him, stage]);
  const where = youAt.kind === "drive" ? "in the car" : youAt.kind === "home" ? "at home" : "";
  if (!up) return (
    <div className="absolute inset-0 overflow-hidden bg-black" data-video-call="ringing">
      <LivePlace3D career={career} area={youAt} place={youPlace} personId={null} speaker="them" />
      <div className="absolute inset-x-0 top-[70px] flex justify-center">
        <div className="rounded-2xl bg-black/70 px-4 py-2 text-center text-white shadow-xl ring-1 ring-white/20" data-video-ring>
          <div className="text-[11px] font-black uppercase tracking-widest text-emerald-300">Video call</div>
          <div className="text-[17px] font-black">{name}</div>
        </div>
      </div>
    </div>
  );
  return (
    <div className="absolute inset-0 overflow-hidden bg-black" data-video-call="on">
      {him && <div className="absolute inset-0"><TalkWorld3D talk={him} speaker="them" stage={stage} /></div>}
      {/* your camera's tile: where you are (one 3D picture at a time, see above) */}
      <div className="absolute right-3 top-[66px] grid h-[110px] w-[74px] place-items-center rounded-xl bg-slate-800/90 text-center ring-2 ring-white/70 shadow-xl" data-video-you={youAt.kind}>
        <div className="text-[22px]" aria-hidden>{youAt.kind === "drive" ? "🚗" : "🏠"}</div>
        <div className="text-[10px] font-black leading-tight text-white">You{where ? <><br />{where}</> : null}</div>
      </div>
      <div className="absolute right-3 top-[182px] rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-black text-white" data-video-name>
        <span className="text-red-400">●</span> {name} · {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
      </div>
    </div>
  );
}
