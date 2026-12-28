import { Below, Join, TopLine } from "./LockParts";
import { modeWord, type LockProps } from "./words";
import { cleanWaveSize } from "@/lib/beta/launchMode";

/**
 * 2. THE TRIAL LETTER. Every career in the game starts with a trial, so getting
 * in does too: the post has come, it is on the kitchen table, and it is for you.
 * Sign it and your place in the queue is stamped on it (BetaQueue's own number).
 * Pictures (table, paper): Higgsfield, 28 Dec 2026.
 */
export default function Letter(p: LockProps) {
  const n = cleanWaveSize(p.waveSize), soon = p.mode === "coming_soon";
  return (
    <>
      <section className="lk-hero lt" aria-labelledby="lk-title">
        <picture aria-hidden>
          <source media="(min-width: 900px)" srcSet="/home/lock/table-l.webp" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/home/lock/table-p.webp" alt="" className="lt-table" decoding="async" fetchPriority="high" />
        </picture>
        <TopLine />
        <div className="lt-post">
          <div className="lt-envelope" aria-hidden><i /></div>
          <article className="lt-paper">
            <span className="lt-stamp">{modeWord(p.mode)}</span>
            <p className="lt-kicker">Trial invitation</p>
            <h1 id="lk-title">Road to the Golden Ball</h1>
            <p className="lt-dear">Dear player,</p>
            <p className="lt-body">
              Every career in this football game starts with a trial. So does this one.{" "}
              There are <span className="lt-ring" data-places={n}><b>{n} {n === 1 ? "place" : "places"}</b><Ring /></span> in the {soon ? "first" : "next"} wave,{" "}
              {soon ? "and the first in the queue play first." : "given out in queue order."}{" "}
              <span className="lt-put">Put your name down.</span>
            </p>
            <Join {...p} places={false} />
          </article>
        </div>
      </section>
      <Below {...p} look="2" title="How you get in" />
    </>
  );
}

/** A quick pen ring round the number, drawn as the letter opens. */
function Ring() {
  return (
    <svg viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden>
      <path d="M12 25C6 12 30 4 62 4s54 7 53 18-30 16-60 15S4 30 8 18 34 4 70 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" pathLength={1} />
    </svg>
  );
}
