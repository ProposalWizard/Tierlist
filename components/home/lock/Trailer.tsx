"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Join, Title, TopLine } from "./LockParts";
import type { LockProps } from "./words";

/**
 * 3. THE TRAILER. The game as a film: a poster, then the moments of a career played
 * like the stories people have just come from (bars along the top, tap to skip), and
 * the poster again, which stays. Every moment is filmed in the real game: chance, strike
 * and goal are one shot in the match seen from above, bend is a free kick there, and walk,
 * trophy, award and the end of goal are the 3D scenes. Silent. With less motion asked for,
 * it shows the pictures and you tap through them yourself.
 */
export const SCENES = [
  { id: "poster", when: "Start at 16", line: "Chase one ball", film: false },
  { id: "walk", when: "Match day", line: "Walk out", film: true },
  { id: "chance", when: "Your chance", line: "Drag to aim", film: true },
  { id: "strike", when: "Your kick", line: "Tap the ball", film: true },
  { id: "goal", when: "In the corner", line: "Goal", film: true },
  { id: "bend", when: "Free kick", line: "Bend it round the wall", film: true },
  { id: "trophy", when: "The final", line: "Lift it", film: true },
  { id: "award", when: "The big night", line: "Win it", film: true },
  { id: "poster", when: "Your career", line: "Starts here", film: false },
];
const LAST = SCENES.length - 1;

export default function Trailer(p: LockProps) {
  const [at, setAt] = useState(0);
  const [wide, setWide] = useState<boolean | null>(null);
  const [still, setStill] = useState(false);
  const [done, setDone] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    setWide(window.matchMedia("(min-width: 900px)").matches);
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  const go = useCallback((d: number) => { setDone(0); setAt((n) => (n === LAST && d > 0 ? 0 : Math.max(0, n + d))); }, []);
  // A phone that will not autoplay (low power mode) still gets every picture, turning by themselves.
  const [stuck, setStuck] = useState(false);
  useEffect(() => { video.current?.play().catch((e: Error) => { if (e.name === "NotAllowedError") setStuck(true); }); }, [at, wide, still]);
  const s = SCENES[at], size = wide ? "l" : "p", rolling = s.film && !stuck && !still;
  return (
    <section className="lk-hero tr" aria-labelledby="lk-title">
      <div className="tr-screen">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <picture key={`p${at}`}><source media="(min-width: 900px)" srcSet={`/home/lock/${s.id}-l.webp`} /><img src={`/home/lock/${s.id}-p.webp`} alt="" className={s.film ? "tr-pic" : "tr-pic tr-push"} /></picture>
        {wide !== null && rolling && (
          <video key={`${s.id}-${size}`} ref={video} className="tr-pic" muted playsInline autoPlay preload="auto" aria-label={`From the game: ${s.when}, ${s.line}`}
            onTimeUpdate={(e) => setDone(e.currentTarget.currentTime / (e.currentTarget.duration || 1))} onEnded={() => go(1)}>
            <source src={`/home/lock/${s.id}-${size}.mp4`} type="video/mp4" />
          </video>
        )}
        <button type="button" className="tr-tap" aria-label="Previous scene" onClick={() => go(-1)} />
        <button type="button" className="tr-tap" aria-label="Next scene" onClick={() => go(1)} />
      </div>
      <div className="tr-shade" aria-hidden />
      <div className="tr-bars" aria-hidden>
        {SCENES.map((x, i) => (
          <i key={i}>{i === at && i < LAST && !rolling && !still
            ? <b className="tr-timed" onAnimationEnd={() => go(1)} />
            : <b style={{ transform: `scaleX(${i < at ? 1 : i > at ? 0 : still || i === LAST ? 1 : done})` }} />}</i>
        ))}
      </div>
      <TopLine />
      <div className="lk-act tr-act">
        <p className="tr-say" key={at}><span>{s.when}</span><b>{s.line}</b></p>
        <Title mode={p.mode} />
        <Join {...p} />
      </div>
    </section>
  );
}
