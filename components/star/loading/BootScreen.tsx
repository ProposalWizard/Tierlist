/**
 * THE FIRST LOAD (Harry, 27 Nov 2026): the game's opening while its code
 * downloads. Measured before: 3.4 s of a blank page on a fresh visit, then
 * "Loading career…". This is drawn on the server, so it is on the phone with
 * the first bytes; it needs no JavaScript to show or to move (CSS only).
 *
 * The opening is the TROPHY LIFT (28 Nov 2026, Harry: "match the vibe of the
 * app icon"): two ways in (lib/star/loading/pick.ts "first-load"). (The
 * floodlights, golden ball and sunset keepie-uppies openings it replaced keep
 * their styles in curtain.css.) A tiny script in the page picks one before it is drawn, never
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

/** The two ways in: the cup going up then the roar, or the roar then the cup (public/star/loading/intro-trophy-*.webp). */
const TROPHY = [
  { id: "boot-trophy-lift", a: "/star/loading/intro-trophy-1.webp", b: "/star/loading/intro-trophy-2.webp" },
  { id: "boot-trophy-roar", a: "/star/loading/intro-trophy-2.webp", b: "/star/loading/intro-trophy-1.webp" },
];
/** Camera flashes in the stands: [x %, y %, delay s]. */
const FLASHES: [number, number, number][] = [[12, 47, 0.5], [83, 44, 0.9], [30, 50, 1.3], [66, 49, 1.7], [8, 52, 2.2], [90, 51, 2.6], [47, 46, 3.0], [22, 45, 3.5]];
/** Confetti: [x %, delay s, fall s, colour, spin deg] (gold, white and a touch of red, as in the icon). */
const CONFETTI: [number, number, number, string, number][] = Array.from({ length: 26 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  const cols = ["#f5c542", "#ffd86b", "#fff4cf", "#e8b130", "#ffffff", "#c8102e"];
  return [Math.round(r(1) * 100), +(r(2) * 2.2).toFixed(2), +(2.4 + r(3) * 1.8).toFixed(2), cols[i % cols.length], Math.round(r(4) * 720 - 360)];
});

function Word() {
  return (
    <div className="lc-bt-word">
      <div className="lc-caps">Knowitball</div>
      <h1 className="lc-display">Road to the<span>Golden Ball<i className="lc-intro-sweep" aria-hidden /></span></h1>
    </div>
  );
}

/** The opening's pictures, asked for first (the stills are the first thing it draws). */
export const BOOT_IMAGES = ["/star/loading/intro-trophy-1.webp", "/star/loading/intro-trophy-2.webp"];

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
      {BOOT_IMAGES.map((src) => <link key={src} rel="preload" as="image" href={src} />)}
      {/* THE TROPHY LIFT (Harry, 28 Nov 2026, 12:47: "match the vibe of the app icon … the lifting of the trophy,
          celebrations and a cheer"): our own 3D lift (stills from lib/star/cutscene/testScenes.ts "intro-trophy",
          scripts/loading-stills/intro-trophy.mjs), graded to golden hour, confetti, camera flashes in the crowd.
          Two ways in (the cup going up, or the roar first), never the same twice running. CSS only. */}
      {TROPHY.map((v) => keep(v.id) && (
        <div key={v.id} className="lc-boot-v lc-tr" data-v={v.id} style={on(v.id)}>
          <div className="lc-tr-bg a" style={{ backgroundImage: `url(${v.a})` }} />
          <div className="lc-tr-bg b" style={{ backgroundImage: `url(${v.b})` }} />
          <div className="lc-tr-grade" />
          <div className="lc-tr-sun" />
          {FLASHES.map(([x, y, d], k) => <i key={`f${k}`} className="lc-tr-flash" style={{ left: `${x}%`, top: `${y}%`, "--d": `${d}s` } as CSSProperties} />)}
          {CONFETTI.map(([x, d, dur, c, r], k) => <i key={`c${k}`} className="lc-tr-conf" style={{ left: `${x}%`, "--d": `${d}s`, "--dur": `${dur}s`, "--r": `${r}deg`, background: c } as CSSProperties} />)}
          <div className="lc-tr-vig" />
          <Word />
        </div>
      ))}
      {/* the intro over every opening: the crest and its ball, the last beat's flash, the skip hint, the open from black */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="lc-intro-crest" aria-hidden><img src="/star/loading/ball.webp" alt="" /></div>
      <div className="lc-intro-flash" aria-hidden />
      <div className="lc-intro-skip" data-intro-skip>Tap to skip</div>
      <div className="lc-where"><span>Getting the game ready</span><span className="lc-dots" aria-hidden><i style={{ "--d": "0s" } as CSSProperties} /><i style={{ "--d": ".2s" } as CSSProperties} /><i style={{ "--d": ".4s" } as CSSProperties} /></span></div>
      <div className="lc-bt-slow">Taking a while? <a href="">Reload</a></div>
    </div>
  );
}
