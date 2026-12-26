"use client";

/**
 * ONE OF THE STORY'S CHANCES AS A CAREER MATCH DRAWS IT: no story clothes, no story card, the career's own ground and
 * men. For looking at the men of a career match (?matchbody=new or old: lib/star/style3d/matchBody.ts), the same kick
 * each way. The real match (EnginePlay), nothing saved.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import EnginePlay from "@/components/star/EnginePlay";
import Match3DLayer from "@/components/star/Match3DLayer";
import { FrameTap, type Picture, type Tap } from "@/components/star/storyMode/match/frameTap";
import { loadPictures, pictureFor } from "@/lib/star/storyMode/match/pictures";

export default function CareerKick({ m, moment }: { m: string; moment: string }) {
  const [ready, setReady] = useState(false), [picture, setPicture] = useState<Picture>("loading"), [phase, setPhase] = useState("");
  const [ended, setEnded] = useState("");
  useEffect(() => { let on = true; void loadPictures().then(() => { if (on) setReady(true); }); return () => { on = false; }; }, []);
  const was = useRef("");
  const tap = useRef<Tap>({ seen: (f) => { if (f.phase !== was.current) { was.current = f.phase; setPhase(f.phase); } }, dress: (f) => f, rate: () => undefined, canvas: null });
  const openOn = useCallback(() => pictureFor(m, moment)!, [m, moment]);
  return (
    <div data-career-kick data-phase={phase} data-picture={picture} data-outcome={ended} style={{ position: "fixed", inset: 0, background: "#0b0f0d", display: "flex", justifyContent: "center", alignItems: "center" }}>
      {ready ? (
        <div style={{ width: "100%", maxWidth: 480 }}>
          <Match3DLayer><FrameTap tap={tap} onPicture={setPicture}><EnginePlay seed={11} openOn={openOn} onChanceResolved={(r) => setEnded(r.outcome)} /></FrameTap></Match3DLayer>
        </div>
      ) : null}
    </div>
  );
}
