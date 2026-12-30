/**
 * THE HALL OF FAME BEFORE ANYONE HAS RETIRED (card E5, 28 Dec 2026): one golden display that says what goes here and
 * why, in place of three black boxes. The ball is the awards night's real 3D one, rendered (Harry, 30 Dec 2026: "This dead 2d
 * golden ball has to go"; tools/hall/trophies.py). It goes the moment there is one career in the Hall.
 */
export default function HallEmpty() {
  return (
    <div className="mt-5 text-center" data-hall-empty>
      <div className="relative mx-auto w-[230px]">
        <div aria-hidden className="absolute inset-x-0 bottom-2 h-[150px]" style={{ background: "radial-gradient(closest-side, rgba(251,191,36,.38), transparent)" }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/star/hall/ball.webp" alt="" width={147} height={220} draggable={false} className="relative mx-auto block" style={{ filter: "drop-shadow(0 10px 12px rgba(0,0,0,.6))" }} />
        <div aria-hidden className="relative -mt-1 h-[18px] rounded-[4px]" style={{ background: "linear-gradient(180deg, #ffe39a, #b8791a 32%, #5a380b)", boxShadow: "0 12px 22px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.5)" }} />
      </div>
      <h2 className="sk-display mt-7 text-[34px] uppercase leading-[1.02] text-white" style={{ textShadow: "0 3px 10px rgba(0,0,0,.6)" }}>Your first legend<br />goes here</h2>
      <p className="mx-auto mt-3 max-w-[330px] text-[15px] font-bold leading-snug text-amber-100">Retire a career and it stays here for good: the goals, the trophies and the best moments.</p>
      <div className="mt-6 grid grid-cols-3 gap-2">
        {["Goals", "Trophies", "Clubs"].map((l) => (
          <div key={l} className="py-3" style={{ background: "rgba(251,191,36,.05)", boxShadow: "inset 0 0 0 1px rgba(251,191,36,.4)" }}>
            <div className="sk-num text-[26px] leading-none text-amber-300" aria-hidden>?</div>
            <div className="mt-1.5 text-[11.5px] font-black uppercase tracking-wide text-white">{l}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
