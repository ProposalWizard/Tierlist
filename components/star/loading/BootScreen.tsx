/**
 * THE FIRST LOAD (Harry, 27 Nov 2026): the game's opening while its code
 * downloads. Measured before: 3.4 s of a blank page on a fresh visit, then
 * "Loading career…". This is drawn on the server, so it is on the phone with
 * the first bytes; it needs no JavaScript to show or to move (CSS only).
 *
 * Three openings for the whole game (lib/star/loading/pick.ts "first-load"):
 * the floodlights coming on over the stadium, the golden ball, keepie-uppies
 * at sunset. A tiny script in the page picks one before it is drawn, never
 * the one shown last time.
 *
 * THE INTRO (Harry, 28 Nov 2026, 11:55: "the opening intro needs to be
 * better and have a set time past the loading time, I don't want a 0.3
 * second opening intro"): every opening plays a short intro over it (the
 * picture opens from black, the crest drops in and the ball rolls into it,
 * the title rises with a gold sweep), holds at least 2.8 s
 * (lib/star/loading/intro.ts), keeps moving while the game still loads,
 * then its last beat (a gold flash, the title steps up) and one clean fade.
 * A tap skips it after 1 s. app/star-dev/page.tsx's Boot runs the clock and
 * passes the stage.
 */
import type { CSSProperties } from "react";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { LOAD_MEMORY_KEY, LOAD_VARIANTS } from "@/lib/star/loading/pick";
import "./curtain.css";

const IDS = LOAD_VARIANTS["first-load"].map((v) => v.id);

// Runs as the page is read, before it is drawn: picks this visit's opening
// (never last time's), remembers it, and shows it by a style rule.
const PICK = `(function(){try{var k=${JSON.stringify(LOAD_MEMORY_KEY)},ids=${JSON.stringify(IDS)},m={};try{m=JSON.parse(localStorage.getItem(k)||"{}")||{}}catch(e){}
var last=m["first-load"],pool=ids.filter(function(i){return i!==last});var id=pool[Math.floor(Math.random()*pool.length)]||ids[0];
m["first-load"]=id;try{localStorage.setItem(k,JSON.stringify(m))}catch(e){}
var s=document.createElement("style");s.id="kib-boot-pick";s.textContent='.lc-boot-v{display:none!important}.lc-boot-v[data-v="'+id+'"]{display:block!important}';document.head.appendChild(s);}catch(e){}})();`;

const FLOODS: [number, number][] = [[14, 0], [38, .35], [62, .7], [86, 1.05]];

function Word() {
  return (
    <div className="lc-bt-word">
      <div className="lc-caps">Knowitball</div>
      <h1 className="lc-display">Road to the<span>Golden Ball<i className="lc-intro-sweep" aria-hidden /></span></h1>
    </div>
  );
}

export default function BootScreen({ show, stage = "intro", onTap }: {
  /** The test page: only this opening, no pick. */
  show?: string;
  /** The intro's stage (lib/star/loading/intro.ts): "finale" plays the last beat, "fading" the fade into the game. */
  stage?: "intro" | "finale" | "fading" | "gone";
  /** A tap on it (skip, once allowed). */
  onTap?: () => void;
}) {
  const keep = (id: string) => !show || show === id;
  const on = (id: string): CSSProperties | undefined => (show === id ? { display: "block" } : undefined);
  return (
    <div className={`lc-root ${pitchFont.variable} ${stage === "finale" ? "lc-intro-finale" : stage === "fading" || stage === "gone" ? "lc-intro-fade" : ""}`} data-kib-curtain="first-load" data-loading-section="first-load" data-intro={stage} role="status" aria-busy suppressHydrationWarning onClick={onTap}>
      {!show && <script dangerouslySetInnerHTML={{ __html: PICK }} />}
      {keep("boot-floodlights") && <div className="lc-boot-v" data-v="boot-floodlights" style={on("boot-floodlights")}>
        <div className="lc-bt-bg" style={{ backgroundImage: "url(/home/tall-night.webp)" }} />
        <div className="lc-bt-shade" />
        {FLOODS.map(([x, d]) => <div key={x} className="lc-bt-fl" style={{ left: `${x}%`, "--d": `${d}s` } as CSSProperties} />)}
        <Word />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="lc-bt-ball"><img src="/star/loading/ball.webp" alt="" /></div>
      </div>}
      {keep("boot-golden") && <div className="lc-boot-v" data-v="boot-golden" style={on("boot-golden")}>
        <div className="lc-ga-room" />
        <div className="lc-ga-spot l" />
        <div className="lc-ga-spot r" />
        <div className="lc-ga-ball" style={{ top: "56%" }}>
          <div className="glow" />
          <div className="plinth" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/star/loading/ball-gold.webp" alt="" />
          <div className="shine" />
          <div className="rim" />
        </div>
        <Word />
      </div>}
      {keep("boot-sunset") && <div className="lc-boot-v" data-v="boot-sunset" style={on("boot-sunset")}>
        <div className="lc-kp-bg" style={{ backgroundImage: "url(/home/tall-sunset.webp)" }} />
        <div className="lc-kp-shade" />
        <Word />
        <div className="lc-kp-x">
          <div className="lc-kp-sh" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="lc-kp-boot" src="/star/loading/boot.webp" alt="" />
          <div className="lc-kp-ring" />
          <div className="lc-kp-y">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <div className="lc-kp-ball"><img src="/star/loading/ball.webp" alt="" /></div>
          </div>
        </div>
      </div>}
      {/* the intro over every opening: the crest and its ball, the last beat's flash, the skip hint, the open from black */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="lc-intro-crest" aria-hidden><img src="/star/loading/ball.webp" alt="" /></div>
      <div className="lc-intro-flash" aria-hidden />
      <div className="lc-intro-skip" data-intro-skip>Tap to skip</div>
      <div className="lc-intro-black" aria-hidden />
      <div className="lc-where"><span>Getting the game ready</span><span className="lc-dots" aria-hidden><i style={{ "--d": "0s" } as CSSProperties} /><i style={{ "--d": ".2s" } as CSSProperties} /><i style={{ "--d": ".4s" } as CSSProperties} /></span></div>
      <div className="lc-bt-slow">Taking a while? <a href="">Reload</a></div>
    </div>
  );
}
