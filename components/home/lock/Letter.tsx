import { Join, Title, TopLine } from "./LockParts";
import type { LockProps } from "./words";
import { cleanWaveSize } from "@/lib/beta/launchMode";

/**
 * 2. THE TRIAL LETTER. Every career in the game starts with a trial, so getting
 * in does too: the post has come, it is on the kitchen table, and it is for you.
 * Join and the letter is stamped (lock.css reads BetaQueue's own state).
 * Pictures (table, paper, the made-up crest): Higgsfield, 28 Dec 2026.
 */
export default function Letter(p: LockProps) {
  const n = cleanWaveSize(p.waveSize), soon = p.mode === "coming_soon";
  const today = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" }).format(new Date());
  return (
    <section className="lk-hero lt" aria-labelledby="lk-title">
      <picture aria-hidden>
        <source media="(min-width: 900px)" srcSet="/home/lock/table-l.webp" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/home/lock/table-p.webp" alt="" className="lt-table" decoding="async" fetchPriority="high" />
      </picture>
      <div className="lt-shade" aria-hidden />
      <TopLine />
      <div className="lt-words"><Title mode={p.mode} /></div>
      <div className="lt-post">
        <div className="lt-envelope" aria-hidden><i /></div>
        <article className="lt-paper">
          <header className="lt-head">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/home/lock/crest.webp" width={355} height={360} alt="" />
            <p><b>The Trials Office</b><span suppressHydrationWarning>{today}</span></p>
          </header>
          <p className="lt-re">Your trial</p>
          <p className="lt-body">Dear player,</p>
          <p className="lt-body">
            Every career in this game starts with a trial. So does this one. There {n === 1 ? "is" : "are"}{" "}
            <span className="lt-ring" data-places={n}><b>{n} {n === 1 ? "place" : "places"}</b><Ring /></span> in the {soon ? "first" : "next"} wave.
          </p>
          <div className="lt-sign">
            <p><Scrawl /><span>Head Scout</span></p>
            <p className="lt-you"><i aria-hidden>&times;</i><span>Your name</span></p>
          </div>
          <span className="lt-stamp" aria-hidden><b className="lt-in">In the queue</b><b className="lt-yes">You&apos;re in</b></span>
        </article>
      </div>
      <div className="lk-act"><Join {...p} places={false} /></div>
    </section>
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

/** The scout's signature: a scrawl, nobody's name. */
function Scrawl() {
  return (
    <svg viewBox="0 0 150 52" aria-hidden>
      <path d="M8 38C16 14 27 4 31 9c5 7-14 30-20 33 8-13 24-19 27-13 2 5-6 10-5 13 2 4 11-10 15-9 4 0-3 9 1 9 5 0 9-11 13-10 4 0-3 9 2 9 7 0 16-33 22-32 5 2-13 26-12 31 2 5 12-10 17-9 4 1-2 8 3 8 6 0 9-8 14-8 5 1 1 6 9 5 9-1 17-7 27-11M20 48c36-7 74-10 118-8" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
    </svg>
  );
}
