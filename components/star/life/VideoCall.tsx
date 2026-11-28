"use client";
/**
 * A VIDEO CALL (job H, Harry 28 Nov 2026: "sometimes it might be a FaceTime when you're driving or at
 * home"). His face fills the phone; you are small in the corner, with where you are behind you (the
 * car when you're driving, your living room at home). Used for a call from someone close when you are
 * in the car or at home (places.ts isVideoCall); plain voice calls and texts stay for the rest.
 */
import { useEffect, useState } from "react";
import type { PlaceKind } from "@/lib/star/life/places";
import PlaceScene, { type DrawnPersonLook } from "./PlaceScene";

export default function VideoCall({ name, him, you, youAt, hisAt = "living-room" }: { name: string; him: DrawnPersonLook; you: DrawnPersonLook; youAt: PlaceKind; hisAt?: PlaceKind }) {
  const [secs, setSecs] = useState(0);
  useEffect(() => { const t = window.setInterval(() => setSecs((s) => s + 1), 1000); return () => window.clearInterval(t); }, []);
  return (
    <div className="absolute inset-0 overflow-hidden bg-black" data-video-call>
      {/* him, close up, his face in the top of the phone (the talk fills the rest) */}
      <div className="absolute inset-0" style={{ transform: "translateY(-104px) scale(1.55)", transformOrigin: "50% 0" }}>
        <PlaceScene kind={hisAt} look={him} walk={false} />
      </div>
      {/* you, small, where you are */}
      <div className="absolute right-3 top-[66px] h-[120px] w-[78px] overflow-hidden rounded-xl ring-2 ring-white/70 shadow-xl" data-video-you={youAt}>
        <PlaceScene kind={youAt} look={you} walk={false} />
      </div>
      <div className="absolute right-3 top-[192px] rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-black text-white" data-video-name>
        <span className="text-red-400">●</span> {name} · {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
      </div>
    </div>
  );
}
