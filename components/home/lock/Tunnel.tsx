"use client";
import { useState } from "react";
import { Join, Title, TopLine } from "./LockParts";
import type { LockProps } from "./words";

/**
 * 1. THE TUNNEL. You stand at the end of the players' tunnel, right up against
 * the gate, edge to edge. The ground is lit and full behind it. The gate is your place in the queue: locked for a
 * visitor, unlocked and ajar once you have joined, wide open once you are in
 * (lock.css reads BetaQueue's own state, nothing new is asked or kept).
 * Pictures: the gate is made in Blender for this page, the ground is Higgsfield, 28 Dec 2026.
 */
const FLASHES = [[13, 56], [24, 45], [33, 53.5], [42, 57], [58, 54], [67, 45.5], [76, 56.5], [88, 53], [6, 47], [94, 57]];

export default function Tunnel(p: LockProps) {
  const [knock, setKnock] = useState(0);
  return (
    <section className="lk-hero tn" aria-labelledby="lk-title">
      <div className="tn-stage" aria-hidden>
        <Pic name="main" className="tn-bg" />
        <div className="tn-crowd">{FLASHES.map(([x, y], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i * 0.83) % 5}s` }} />)}</div>
        <div className="tn-glow" />
        <div key={knock} className={knock ? "tn-gate tn-knock" : "tn-gate"}>
          <Pic name="left" className="tn-leaf tn-left" />
          <Pic name="right" className="tn-leaf tn-right" />
          <Pic name="lock" className="tn-leaf tn-lock" />
        </div>
        <div className="tn-dust">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 96}%`, top: `${30 + ((i * 23) % 40)}%`, animationDelay: `${-(i * 1.7) % 11}s`, animationDuration: `${9 + (i % 5) * 2}s` }} />)}</div>
      </div>
      <div className="tn-shade" aria-hidden />
      <TopLine />
      <Title mode={p.mode} />
      <button type="button" className="tn-touch" aria-label="Rattle the gate" onClick={() => setKnock((n) => n + 1)} />
      <div className="lk-act"><Join {...p} /></div>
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
