/**
 * THE FIRST LOAD (Harry, 27 Nov 2026): the game's opening while its code
 * downloads. Measured before: 3.4 s of a blank page on a fresh visit, then
 * "Loading career…". This is drawn on the server, so it is on the phone with
 * the first bytes; it needs no JavaScript to show or to move (CSS only).
 *
 * The opening is THE APP ICON as a motion graphic since 28 Nov 2026, 14:05 (pick.ts
 * FIRST_LOAD_LOOK). Before that it was the TROPHY LIFT (28 Nov 2026, Harry: "match the vibe of the
 * app icon"): two ways in (lib/star/loading/pick.ts "first-load"). (The
 * floodlights, golden ball and sunset keepie-uppies openings it replaced keep
 * their styles in curtain.css.) A tiny script in the page shows the player's own choice before it
 * is drawn: the icon, or a trophy lift he has unlocked (card B2, lib/star/loading/openings.ts).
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
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { LOAD_VARIANTS, firstLoadImages, firstLoadPool } from "@/lib/star/loading/pick";
import { OPENINGS, currentOpening, openingScript } from "@/lib/star/loading/openings";
import "./curtain.css";

/** The opening everyone starts with (pick.ts FIRST_LOAD_LOOK); its pictures are the ones asked for first. */
const POOL = firstLoadPool();
/** Every opening a player can have (card B2, lib/star/loading/openings.ts): all are in the page, one is shown. */
const IDS: string[] = OPENINGS.map((o) => o.id);
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The two ways in: the cup going up then the roar, or the roar then the cup (public/star/loading/intro-trophy-*.webp).
 *  Each still has a wide twin for a computer (-wide.webp), framed so his head and the cup clear the title: the CSS
 *  picks (curtain.css .lc-tr-bg), so only the one on show is ever downloaded. */
const TROPHY = [
  { id: "boot-trophy-lift", a: "intro-trophy-1", b: "intro-trophy-2" },
  { id: "boot-trophy-roar", a: "intro-trophy-2", b: "intro-trophy-1" },
];
const trophyStill = (n: string) => ({ "--tall": `url(/star/loading/${n}.webp)`, "--wide": `url(/star/loading/${n}-wide.webp)` }) as CSSProperties;
/** Camera flashes in the stands: [x %, y %, delay s]. */
const FLASHES: [number, number, number][] = [[12, 47, 0.5], [83, 44, 0.9], [30, 50, 1.3], [66, 49, 1.7], [8, 52, 2.2], [90, 51, 2.6], [47, 46, 3.0], [22, 45, 3.5]];
/** Confetti: [x %, delay s, fall s, colour, spin deg] (gold, white and a touch of red, as in the icon). */
const CONFETTI: [number, number, number, string, number][] = Array.from({ length: 26 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  const cols = ["#f5c542", "#ffd86b", "#fff4cf", "#e8b130", "#ffffff", "#c8102e"];
  return [Math.round(r(1) * 100), +(r(2) * 2.2).toFixed(2), +(2.4 + r(3) * 1.8).toFixed(2), cols[i % cols.length], Math.round(r(4) * 720 - 360)];
});

/** "Tap to start" on a phone or a tablet, "Click to start" with a mouse (card B4). Both words are drawn and the
 *  stylesheet shows one (curtain.css .lc-word-*), so it is right from the first frame, before any code has loaded. */
function PressTo({ what }: { what: string }) {
  return <><span className="lc-word-tap">Tap to {what}</span><span className="lc-word-click">Click to {what}</span></>;
}

function Word() {
  return (
    <div className="lc-bt-word">
      <div className="lc-caps">Knowitball</div>
      <h1 className="lc-display">Road to the<span>Golden Ball<i className="lc-intro-sweep" aria-hidden /></span></h1>
    </div>
  );
}

/** The opening's pictures, asked for first (the stills are the first thing it draws): only the chosen look's. */
export const BOOT_IMAGES = POOL.flatMap(firstLoadImages).filter((s, i, a) => a.indexOf(s) === i);

/** THE APP ICON, AS A MOTION GRAPHIC (boot-icon-motion). Camera flashes in its crowd: [x %, y %, delay s] of the picture. */
const ICON_FLASHES: [number, number, number][] = [[29, 53, 0.9], [71, 50, 1.4], [34, 63, 2.0], [67, 62, 2.5], [26, 58, 3.1], [75, 57, 3.6], [37, 47, 4.2], [64, 46, 4.7], [10, 56, 1.7], [90, 59, 3.3]];
/** The icon (public/star/loading/intro-icon.webp) and its cup cut out (-cup.webp, the same picture with the cup, hand
 *  and arm alone: scripts/loading-stills/intro-icon.py). Never the 7 MB master. */
const ICON_SRC = "/star/loading/intro-icon.webp", ICON_CUP_SRC = "/star/loading/intro-icon-cup.webp";
// Runs as the page is read: the moment both pictures are decoded, its lights come up (a dark frame until then,
// never a pop; 2.5 s at most, then it plays with whatever has come).
const ICON_READY = `(function(){try{var r=document.currentScript&&document.currentScript.parentNode;if(!r)return;var go=function(){r.setAttribute("data-ready","")};setTimeout(go,2500);var l=[].slice.call(r.querySelectorAll("img")).map(function(i){return i.decode?i.decode():0});Promise.all(l).then(go,go)}catch(e){}})();`;
/** The same, once React draws it (the test page, or a later draw): set straight on the element, never a re-render. */
function iconReady(el: HTMLImageElement | null) {
  if (!el) return;
  const root = el.closest(".lc-im");
  if (!root || root.hasAttribute("data-ready")) return;
  const imgs = Array.from(root.querySelectorAll("img"));
  const go = () => root.setAttribute("data-ready", "");
  Promise.all(imgs.map((i) => (i.decode ? i.decode() : Promise.resolve()))).then(go, go);
  window.setTimeout(go, 2500);
}

export function IconMotion({ style }: { style?: CSSProperties }) {
  return (
    <div className="lc-boot-v lc-im" data-v="boot-icon-motion" data-default={IDS[0] === "boot-icon-motion" ? "" : undefined} style={style} suppressHydrationWarning>
      <div className="lc-im-cam">
        {/* three depths, pushed in at three speeds: the crowd (far), the light (mid), the cup in its hand (near) */}
        <div className="lc-im-stage">
          <div className="lc-im-l far">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ICON_SRC} alt="" decoding="async" ref={iconReady} />
            {ICON_FLASHES.map(([x, y, d], k) => <i key={k} className="lc-tr-flash lc-im-flash" style={{ left: `${x}%`, top: `${y}%`, "--d": `${d}s` } as CSSProperties} />)}
          </div>
          <div className="lc-im-l mid"><div className="lc-im-rays" /></div>
          <div className="lc-im-l near">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ICON_CUP_SRC} alt="" decoding="async" ref={iconReady} />
            <div className="lc-im-sheen"><i /></div>
            <i className="lc-im-star" />
          </div>
          <div className="lc-im-l far soft">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ICON_SRC} alt="" decoding="async" />
          </div>
        </div>
        <div className="lc-im-dark" />
      </div>
      <div className="lc-im-haze" />
      <div className="lc-im-conf">
        {CONFETTI.map(([x, d, dur, c, r], k) => <i key={k} className="lc-tr-conf" style={{ left: `${x}%`, "--d": `${d}s`, "--dur": `${dur}s`, "--r": `${r}deg`, background: c } as CSSProperties} />)}
      </div>
      <div className="lc-im-word">
        <div className="lc-caps">Knowitball</div>
        <h1 className="lc-display">Road to the<span>Golden Ball</span></h1>
      </div>
      <div className="lc-im-burst" aria-hidden />
      <script dangerouslySetInnerHTML={{ __html: ICON_READY }} />
    </div>
  );
}

export default function BootScreen({ show, stage = "intro", onTap }: {
  /** The test page: only this opening, no pick. */
  show?: string;
  /** The intro's stage (lib/star/loading/intro.ts): "finale" plays the last beat, "tap" holds its final frame with
   *  "Tap to start", "fading" the fade into the game. */
  stage?: "intro" | "finale" | "tap" | "fading" | "gone";
  /** A tap on it (skip, once allowed). */
  onTap?: () => void;
}) {
  const keep = (id: string) => (show ? show === id : IDS.includes(id));
  const images = show ? firstLoadImages(LOAD_VARIANTS["first-load"].find((v) => v.id === show) ?? POOL[0]) : BOOT_IMAGES;
  const on = (id: string): CSSProperties | undefined => (show === id ? { display: "block" } : undefined);
  // drawn by the page itself (you came from another page, so no script ran): the same choice, before the first paint
  const root = useRef<HTMLDivElement>(null);
  useIso(() => { root.current?.setAttribute("data-opening", show ?? currentOpening()); }, [show]);
  return (
    <div ref={root} className={`lc-root ${pitchFont.variable} ${stage === "finale" ? "lc-intro-finale" : stage === "tap" ? "lc-intro-tap" : stage === "fading" || stage === "gone" ? "lc-intro-fade" : ""}`} data-kib-curtain="first-load" data-loading-section="first-load" data-intro={stage} role="status" aria-busy={stage !== "tap"} suppressHydrationWarning onClick={onTap}>
      {!show && <script dangerouslySetInnerHTML={{ __html: openingScript }} />}
      {images.map((src) => <link key={src} rel="preload" as="image" href={src} />)}
      {/* THE TROPHY LIFT (Harry, 28 Nov 2026, 12:47: "match the vibe of the app icon … the lifting of the trophy,
          celebrations and a cheer"): our own 3D lift (stills from lib/star/cutscene/testScenes.ts "intro-trophy",
          scripts/loading-stills/intro-trophy.mjs), graded to golden hour, confetti, camera flashes in the crowd.
          Two ways in (the cup going up, or the roar first), never the same twice running. CSS only. */}
      {TROPHY.map((v) => keep(v.id) && (
        <div key={v.id} className="lc-boot-v lc-tr" data-v={v.id} style={on(v.id)}>
          <div className="lc-tr-bg a" style={trophyStill(v.a)} />
          <div className="lc-tr-bg b" style={trophyStill(v.b)} />
          <div className="lc-tr-grade" />
          <div className="lc-tr-sun" />
          {FLASHES.map(([x, y, d], k) => <i key={`f${k}`} className="lc-tr-flash" style={{ left: `${x}%`, top: `${y}%`, "--d": `${d}s` } as CSSProperties} />)}
          {CONFETTI.map(([x, d, dur, c, r], k) => <i key={`c${k}`} className="lc-tr-conf" style={{ left: `${x}%`, "--d": `${d}s`, "--dur": `${dur}s`, "--r": `${r}deg`, background: c } as CSSProperties} />)}
          <div className="lc-tr-vig" />
          <Word />
        </div>
      ))}
      {/* THE APP ICON AS A MOTION GRAPHIC (Harry, 28 Nov 2026, 13:25): 2D only, CSS. From black the icon's stadium
          lights come up (blurred and dark to sharp), a slow push towards the cup with the cup nearer than the crowd,
          god rays and a glint across the cup, confetti and camera flashes, then the title punches in with a gold
          shine; the last beat is a gold flash from the cup. */}
      {keep("boot-icon-motion") && <IconMotion style={on("boot-icon-motion")} />}
      {/* the intro over every opening: the crest and its ball, the last beat's flash, the skip hint, the open from black */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="lc-intro-crest" aria-hidden><img src="/star/loading/ball.webp" alt="" /></div>
      <div className="lc-intro-flash" aria-hidden />
      <div className="lc-intro-skip" data-intro-skip><PressTo what="skip" /></div>
      {/* TAP TO START (28 Nov 2026, 14:05): after the last beat the final frame holds, still moving, until a tap; then
          the fade, onto the main menu (components/star/menu/MainMenu.tsx). */}
      {stage === "tap" && <button type="button" className="lc-intro-start" data-intro-start><PressTo what="start" /></button>}
      <div className="lc-where"><span>Getting the game ready</span><span className="lc-dots" aria-hidden><i style={{ "--d": "0s" } as CSSProperties} /><i style={{ "--d": ".2s" } as CSSProperties} /><i style={{ "--d": ".4s" } as CSSProperties} /></span></div>
      <div className="lc-bt-slow">Taking a while? <a href="">Reload</a></div>
    </div>
  );
}
