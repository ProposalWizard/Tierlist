"use client";
/**
 * A VIDEO CALL, IN 3D (job H, Harry 28 Nov 2026: "sometimes it might be a FaceTime when you're driving or
 * at home … the video call must be 3D"). The caller fills the phone as the real 3D person in his own
 * 3D place (talk3d.ts "solo": the cut-scene director's set); you are small in the corner in the real
 * 3D place you are in: your car (Drive3D) or your house (Home3D). Used for a call from someone close
 * when you are in the car or at home (places.ts isVideoCall); voice calls and texts for the rest.
 */
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import type { Area3D } from "@/lib/star/life/places";
import { roleOf } from "@/lib/star/life/people";
import { talk3dFor } from "@/lib/star/life/talk3d";
import LivePlace3D from "./LivePlace3D";

const TalkWorld3D = dynamic(() => import("./TalkWorld3D"), { ssr: false });

/** Where the caller is: family and friends at home (the garden set), the agent in an office, the club's people at the training ground. */
function hisPlace(role: string): string {
  if (role === "agent" || role === "sponsor" || role === "chairman") return "club:office";
  if (role === "teammate" || role === "kitman" || role === "coach" || role === "legend") return "training:corridor";
  return "home:garden";
}

export default function VideoCall({ career, personId, name, youAt, youPlace }: { career: CareerState; personId: string; name: string; youAt: Area3D; youPlace: string }) {
  const [secs, setSecs] = useState(0);
  useEffect(() => { const t = window.setInterval(() => setSecs((s) => s + 1), 1000); return () => window.clearInterval(t); }, []);
  const him = useMemo(() => talk3dFor(career, personId, hisPlace(roleOf(personId)), "solo"), [career, personId]);
  return (
    <div className="absolute inset-0 overflow-hidden bg-black" data-video-call>
      {him && <TalkWorld3D talk={him} speaker="them" />}
      {/* you, small, in the 3D place you are in */}
      <div className="absolute right-3 top-[66px] h-[150px] w-[96px] overflow-hidden rounded-xl ring-2 ring-white/70 shadow-xl" data-video-you={youAt.kind}>
        <LivePlace3D career={career} area={youAt} place={youPlace} personId={null} speaker="them" />
      </div>
      <div className="absolute right-3 top-[222px] rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-black text-white" data-video-name>
        <span className="text-red-400">●</span> {name} · {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
      </div>
    </div>
  );
}
