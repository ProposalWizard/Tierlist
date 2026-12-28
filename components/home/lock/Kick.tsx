"use client";
import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Chip, Join, TopLine } from "./LockParts";
import type { LockProps } from "./words";

type KickEnd = { onEnd: (goal: boolean, tries: number) => void };
/** A phone that could not load the kick goes straight back to the page. */
function Missed({ onEnd }: KickEnd) {
  useEffect(() => { onEnd(false, 0); }, [onEnd]);
  return null;
}
/** The game itself loads only when somebody taps the ball. */
const KickGame = dynamic<KickEnd>(() => import("./KickGame").catch(() => ({ default: Missed })), { ssr: false, loading: () => <div className="kk-load" role="status">Walking out…</div> });

/**
 * 4. ONE KICK. The floodlights come on, the ball is on the spot, and it is the
 * button: one real penalty in the real match (KickGame), no sign-up. Then the
 * queue. The kick is only a taste: nothing is saved and the game stays locked.
 * Picture: Higgsfield, 28 Dec 2026.
 */
export default function Kick(p: LockProps) {
  const [play, setPlay] = useState(false);
  const [scored, setScored] = useState(false);
  const [tries, setTries] = useState(0);
  const onEnd = useCallback((goal: boolean, n: number) => { setPlay(false); window.scrollTo({ top: 0 }); if (goal) { setScored(true); setTries(n); } }, []);
  useEffect(() => { document.documentElement.style.overflow = play ? "hidden" : ""; return () => { document.documentElement.style.overflow = ""; }; }, [play]);
  return (
    <section className="lk-hero kk" aria-labelledby="lk-title" data-scored={scored ? "" : undefined}>
      <picture aria-hidden>
        <source media="(min-width: 900px)" srcSet="/home/lock/spot-l.webp" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/home/lock/spot-p.webp" alt="" className="kk-ground" decoding="async" fetchPriority="high" />
      </picture>
      <div className="kk-shade" aria-hidden />
      <TopLine />
      <div className="kk-title">
        <Chip mode={p.mode} />
        <h1 id="lk-title">Road to the <em>Golden Ball</em></h1>
      </div>
      <button type="button" className="kk-ball" onClick={() => setPlay(true)} data-one-kick>
        <span>{scored ? "Another kick" : "Take one kick"}</span>
      </button>
      {scored && <div className="kk-confetti" aria-hidden>{Array.from({ length: 46 }, (_, i) => <i key={i} style={{ left: `${(i * 61.8) % 100}%`, animationDelay: `${((i * 17) % 46) * 0.034}s`, animationDuration: `${2.4 + ((i * 29) % 13) * 0.13}s`, scale: String(0.7 + ((i * 7) % 5) * 0.14), background: ["#f6c945", "#fff", "#1fae5b", "#f6c945"][i % 4] }} />)}</div>}
      <div className="kk-foot">
        {scored && <p className="kk-won" role="status"><b>Goal!</b> {tries === 1 ? "First try." : `In ${tries} tries.`} Now join the queue.</p>}
        <Join {...p} />
      </div>
      {play && <KickGame onEnd={onEnd} />}
    </section>
  );
}
