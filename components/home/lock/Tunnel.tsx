"use client";
import { useState } from "react";
import { Chip, Join, TopLine } from "./LockParts";
import type { LockProps } from "./words";

/**
 * 1. THE TUNNEL. You stand in the players' tunnel. The ground is lit and full
 * behind a locked gate. The gate is your place in the queue: locked for a
 * visitor, unlocked and ajar once you have joined, wide open once you are in
 * (lock.css reads BetaQueue's own state, nothing new is asked or kept).
 * Pictures: made in Blender for this page, with the game's own sunset stadium outside.
 */
const FLASHES = [[21, 41], [34, 36.5], [47, 43], [58, 38], [69, 42], [78, 37], [28, 45.5], [64, 46], [40, 46.5], [73, 34.8]];

export default function Tunnel(p: LockProps) {
  const [knock, setKnock] = useState(0);
  return (
    <section className="lk-hero tn" aria-labelledby="lk-title">
      <div className="tn-stage" aria-hidden>
        <Pic name="main" className="tn-bg" />
        <div className="tn-crowd">{FLASHES.map(([x, y], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i * 0.83) % 5}s` }} />)}</div>
        <div className="tn-glow" />
        <div className="tn-mouth">
          <div key={knock} className={knock ? "tn-gate tn-knock" : "tn-gate"}>
            <Pic name="left" className="tn-leaf tn-left" />
            <Pic name="right" className="tn-leaf tn-right" />
            <Pic name="lock" className="tn-leaf tn-lock" />
          </div>
        </div>
        <div className="tn-rays" />
        <div className="tn-dust">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 96}%`, top: `${30 + ((i * 23) % 40)}%`, animationDelay: `${-(i * 1.7) % 11}s`, animationDuration: `${9 + (i % 5) * 2}s` }} />)}</div>
      </div>
      <div className="tn-shade" aria-hidden />
      <TopLine />
      <div className="tn-title">
        <Chip mode={p.mode} />
        <h1 id="lk-title">Road to the <em>Golden Ball</em></h1>
      </div>
      <button type="button" className="tn-touch" aria-label="Rattle the gate" onClick={() => setKnock((n) => n + 1)} />
      <div className="tn-foot"><Join {...p} /></div>
    </section>
  );
}

function Pic({ name, className }: { name: string; className: string }) {
  return (
    <picture>
      <source media="(min-width: 900px)" srcSet={`/home/lock/tunnel-l-${name}.webp`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/home/lock/tunnel-p-${name}.webp`} alt="" className={className} decoding="async" fetchPriority={name === "main" ? "high" : undefined} />
    </picture>
  );
}
