/**
 * THE TWO OPENINGS YOU WIN (card B2; Harry, 28 Dec 2026: they need "massive improvements to match the quality of the
 * first"). Built like the app icon's opening (BootScreen.tsx IconMotion): painted pictures cut into layers, 2D, CSS
 * only, on the same clock (lib/star/loading/intro.ts) and with the same title. Nobody in them can be recognised: a
 * back to us, and a man against the sun. The shirt (and the cup's ribbons) take your club's colour (--kit).
 *
 *   Trophy lift  a captain from behind. The cup comes up over his head into the low sun; when it gets there the sun
 *                bursts off its rim, the front row jumps and the title lands.
 *   Trophy roar  dusk. The floodlights slam on, the sun comes up behind him, he swings the Golden Ball up through it,
 *                it catches fire and the whole ground flashes as he roars.
 *
 * Pictures: public/star/loading/intro-{lift,roar}*.webp and intro-fans.webp, cut by scripts/loading-stills/intro-openings.py.
 * They carry `data-src`, not `src`: only the opening on show is ever downloaded (wakeScript, or wake() below). Styles
 * and the timings: trophies.css.
 */
import type { CSSProperties, ReactNode } from "react";
import { introPictureUp } from "@/lib/star/loading/introSound";
import "./trophies.css";

const V = (o: Record<string, string | number>) => o as CSSProperties;
const pic = (n: string) => `/star/loading/intro-${n}.webp`;
/** A steady "random" number for item i. */
const rnd = (i: number, n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
const r1 = (x: number) => Math.round(x * 10) / 10;

/** A layer's picture: fetched only once its opening is the one on show. */
function Pic({ n, className }: { n: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img data-src={pic(n)} alt="" decoding="async" className={className} suppressHydrationWarning />;
}

/** Runs as the page is read: fetches this opening's pictures if it is the one on show, and lifts the dark the moment
 *  they are all decoded (2.5 s at most). The same as wake(), for before any code has loaded. */
const wakeScript = `(function(){try{var r=document.currentScript.parentNode;if(r.parentNode.getAttribute("data-opening")!==r.getAttribute("data-v"))return;var go=function(){if(r.hasAttribute("data-ready"))return;r.setAttribute("data-ready","");window.__kibIntroUp&&window.__kibIntroUp()};setTimeout(go,2500);Promise.all([].slice.call(r.querySelectorAll("img[data-src]")).map(function(i){i.src=i.getAttribute("data-src");return i.decode?i.decode():0})).then(go,go)}catch(e){}})();`;

/** The same, once React draws it (you came from another page of the site, or the test page). */
export function wake(root: Element | null): void {
  if (!root || root.hasAttribute("data-ready")) return;
  const imgs = Array.from(root.querySelectorAll<HTMLImageElement>("img[data-src]"));
  if (!imgs.length) return;
  const go = () => { if (root.hasAttribute("data-ready")) return; root.setAttribute("data-ready", ""); introPictureUp(); };
  for (const i of imgs) if (!i.getAttribute("src")) i.src = i.dataset.src ?? "";
  Promise.all(imgs.map((i) => (i.decode ? i.decode() : Promise.resolve()))).then(go, go);
  window.setTimeout(go, 2500);
}

/** Camera flashes in the stands: [x %, y %, delay s] of the picture. Most go off together, on the peak. */
const FLASHES: [number, number, number][] = Array.from({ length: 14 }, (_, i) => [
  r1(4 + rnd(i, 1) * 92), r1(rnd(i, 2) * 100), +(i < 9 ? 1.34 + rnd(i, 3) * 0.35 : 0.5 + rnd(i, 3) * 3.4).toFixed(2),
]);
const Flashes = ({ top, tall }: { top: number; tall: number }) => (
  <>{FLASHES.map(([x, y, d], k) => <i key={k} className="lc-tr-flash lc-im-flash" style={V({ left: `${x}%`, top: `${r1(top + (y * tall) / 100)}%`, "--d": `${d}s` })} />)}</>
);

/** The cannons on the peak: each piece flies up and out from a bottom corner, then falls. */
const CANNON = Array.from({ length: 26 }, (_, i) => ({
  side: i % 2 ? 1 : -1,
  x: r1(12 + rnd(i, 1) * 52), up: r1(52 + rnd(i, 2) * 46), d: +(1.3 + rnd(i, 3) * 0.16).toFixed(2), dur: +(2.3 + rnd(i, 4) * 1.1).toFixed(2),
  spin: Math.round(rnd(i, 5) * 1400 - 700), big: rnd(i, 6) > 0.8 ? 1.9 : 1,
  c: ["#f7cf5e", "#fff0c0", "var(--kit, #ffffff)", "#e2a72c", "#ffffff"][i % 5],
}));
const Cannons = () => (
  <div className="lc-mo-cannons">
    {CANNON.map((p, k) => (
      <i key={k} className={p.side < 0 ? "l" : "r"} style={V({ "--x": `${p.side < 0 ? p.x : -p.x}vmin`, "--up": `${-p.up}vh`, "--d": `${p.d}s`, "--dur": `${p.dur}s`, "--r": `${p.spin}deg`, "--big": p.big, background: p.c })} />
    ))}
  </div>
);

/** Slow gold flakes from above, once the peak has passed; for the roar, sparks going up instead. */
const Drift = ({ up }: { up?: boolean }) => (
  <div className={`lc-mo-drift ${up ? "up" : ""}`}>
    {Array.from({ length: 16 }, (_, i) => (
      <i key={i} style={V({ left: `${r1(rnd(i, 7) * 100)}%`, "--d": `${(1.5 + rnd(i, 8) * 3).toFixed(2)}s`, "--dur": `${(up ? 2.6 + rnd(i, 9) * 2.4 : 3.6 + rnd(i, 9) * 2.2).toFixed(2)}s`, "--r": `${Math.round(rnd(i, 10) * 720 - 360)}deg`, "--w": `${r1((up ? 2 : 6) + rnd(i, 11) * 3)}px` })} />
    ))}
  </div>
);

/** The title, on all three openings. Its shine is a white copy seen through a sliding window (curtain.css .lc-mo-shine):
 *  it only moves, so the letters are drawn once and can never drop out for a frame. */
export function Title() {
  return (
    <div className="lc-im-word">
      <div className="lc-caps">Knowitball</div>
      <h1 className="lc-display">Road to the<span>Golden Ball<i className="lc-mo-shine" aria-hidden><b>Golden Ball</b></i></span></h1>
    </div>
  );
}

function Moment({ v, className, style, children }: { v: string; className: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <div className={`lc-boot-v lc-im lc-mo ${className}`} data-v={v} style={style} suppressHydrationWarning>
      {children}
      <Title />
      <div className="lc-im-burst" aria-hidden />
      <script dangerouslySetInnerHTML={{ __html: wakeScript }} />
    </div>
  );
}

export function LiftMotion({ style }: { style?: CSSProperties }) {
  return (
    <Moment v="boot-trophy-lift" className="lift" style={style}>
      <div className="lc-im-cam"><div className="lc-mo-shake">
        <div className="lc-mo-stage"><div className="lc-mo-push far"><Pic n="lift" /><Flashes top={50} tall={30} /></div></div>
        <div className="lc-mo-hero">
          <div className="lc-mo-push light"><i className="lc-mo-bloom" /><i className="lc-im-rays" /></div>
          <div className="lc-mo-push near">
            <div className="lc-mo-raise"><div className="lc-mo-bob">
              <Pic n="lift-cup" />
              <i className="lc-mo-kit two" />
              <i className="lc-mo-shade" />
              <div className="lc-mo-sheen"><i /></div>
              <i className="lc-im-star" />
            </div></div>
            <div className="lc-mo-man">
              <Pic n="lift-man" />
              <i className="lc-mo-kit" />
              <i className="lc-mo-shade" />
            </div>
          </div>
        </div>
        <div className="lc-mo-fans"><Pic n="fans" /></div>
        <div className="lc-im-dark" />
      </div></div>
      <div className="lc-im-haze" />
      <Drift />
      <Cannons />
    </Moment>
  );
}

/** The floodlights of the roar's picture, as they slam on: [x %, y %, size, delay s]. */
const LAMPS: [number, number, number, number][] = [[10, 65.3, 1, 0.34], [93.7, 65, 1, 0.34], [24.4, 68.3, 0.8, 0.6], [76.7, 68, 0.8, 0.6], [40, 70, 0.7, 0.86], [59, 70, 0.7, 0.86]];

export function RoarMotion({ style }: { style?: CSSProperties }) {
  return (
    <Moment v="boot-trophy-roar" className="roar" style={style}>
      <div className="lc-im-cam"><div className="lc-mo-shake">
        <div className="lc-mo-stage">
          <div className="lc-mo-push far">
            <Pic n="roar" />
            {LAMPS.map(([x, y, s, d], k) => <i key={k} className="lc-mo-lamp" style={V({ left: `${x}%`, top: `${y}%`, "--s": s, "--d": `${d}s` })} />)}
            <Flashes top={74} tall={23} />
          </div>
        </div>
        <div className="lc-mo-sky"><i className="lc-mo-sun" /></div>
        <div className="lc-mo-hero">
          <div className="lc-mo-push light"><i className="lc-im-rays" /><i className="lc-mo-bloom" /><i className="lc-mo-ring" /></div>
          <div className="lc-mo-push near">
            <div className="lc-mo-man">
              <Pic n="roar-man" />
              <i className="lc-mo-kit" />
            </div>
            <div className="lc-mo-raise"><div className="lc-mo-bob">
              <Pic n="roar-arm" />
              <i className="lc-mo-kit two" />
              <i className="lc-mo-shade" />
              <div className="lc-mo-sheen"><i /></div>
              <i className="lc-im-star" />
            </div></div>
          </div>
        </div>
        <div className="lc-mo-fans"><Pic n="fans" /></div>
        <div className="lc-im-dark" />
      </div></div>
      <div className="lc-im-haze" />
      <Drift up />
      <Cannons />
    </Moment>
  );
}
